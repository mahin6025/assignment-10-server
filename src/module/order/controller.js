import { ObjectId } from "mongodb";
import {
  createOrderInDB,
  getOrdersByBuyerFromDB,
  getOrdersBySellerFromDB,
  getAllOrdersAdminFromDB,
  getOrderByIdFromDB,
  markOrderShippedInDB,
  markOrderDeliveredInDB,
  refundOrderInDB,
  markListingSoldInDB,
} from "./model.js";
import { getDB } from "../../config/db.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id));
}

// 1. Buyer: Order Create করা (Buy Now / Mock Payment)
export async function createOrder(req, res) {
  try {
    const { listingId } = req.body || {};
    if (!isValidId(listingId)) {
      return res.status(400).json({ message: "Valid listingId is required" });
    }

    const db = getDB();
    const product = await db
      .collection("products")
      .findOne({ _id: new ObjectId(listingId) });

    if (!product) {
      return res.status(404).json({ message: "Listing not found" });
    }

    if (product.status === "sold") {
      return res.status(400).json({ message: "This item is already sold" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    if (String(product.sellerId) === requesterId) {
      return res
        .status(400)
        .json({ message: "You cannot buy your own listing" });
    }

    const now = new Date();
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

    const orderData = {
      orderNumber,
      listingId: String(listingId),
      listingSnapshot: {
        title: product.title || product.name || "Untitled Listing",
        description: product.description || "",
        price: Number(product.price || 0),
        image: product.image || product.imageUrl || "/banner.png",
        category: product.category || "General",
        condition: product.condition || "Used",
        location: product.location || "",
      },
      buyerId: requesterId,
      buyerName: req.user.name || "",
      buyerEmail: req.user.email || "",
      sellerId: String(product.sellerId || ""),
      sellerName: product.sellerName || "",
      sellerEmail: product.sellerEmail || "",
      amount: Number(product.price || 0),
      paymentMethod: "mock",
      paymentStatus: "paid",
      orderStatus: "placed",
      timeline: [{ status: "placed", at: now }],
      isReviewed: false,
      createdAt: now,
      updatedAt: now,
    };

    const result = await createOrderInDB(orderData);

    // Listing-কে sold মার্ক করা
    await markListingSoldInDB(listingId);

    // Mock Transaction তৈরি
    const transactionId = `TXN-${Date.now().toString().slice(-6)}`;
    await db.collection("transactions").insertOne({
      transactionId,
      orderId: String(result.insertedId),
      orderNumber,
      buyerId: requesterId,
      buyerName: orderData.buyerName,
      buyerEmail: orderData.buyerEmail,
      sellerId: orderData.sellerId,
      sellerName: orderData.sellerName,
      sellerEmail: orderData.sellerEmail,
      amount: orderData.amount,
      method: "mock",
      status: "success",
      createdAt: now,
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      insertedId: result.insertedId,
      orderNumber,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to create order",
      error: error.message,
    });
  }
}

// 2. Buyer: নিজের সব অর্ডার
export async function getMyOrders(req, res) {
  try {
    const buyerId = String(req.user.sub || req.user.id || "");
    const orders = await getOrdersByBuyerFromDB(buyerId);
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load orders",
      error: error.message,
    });
  }
}

// 3. Seller: নিজের প্রোডাক্টের সব সেল (My Sales)
export async function getMySales(req, res) {
  try {
    const sellerId = String(req.user.sub || req.user.id || "");
    const orders = await getOrdersBySellerFromDB(sellerId);
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load sales",
      error: error.message,
    });
  }
}

// 4. Admin: প্ল্যাটফর্মের সব অর্ডার
export async function getAllOrdersAdmin(req, res) {
  try {
    const orders = await getAllOrdersAdminFromDB();
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load orders",
      error: error.message,
    });
  }
}

// 5. Single Order Details (Buyer / Seller / Admin)
export async function getOrderById(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await getOrderByIdFromDB(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    const isOwner =
      String(order.buyerId) === requesterId ||
      String(order.sellerId) === requesterId;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load order",
      error: error.message,
    });
  }
}

// 6. Seller / Admin: Order Shipped মার্ক করা
export async function markShipped(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await getOrderByIdFromDB(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    const isSeller = String(order.sellerId) === requesterId;
    const isAdmin = req.user.role === "admin";

    if (!isSeller && !isAdmin) {
      return res.status(403).json({
        message: "Only the seller can mark this order as shipped",
      });
    }

    if (order.orderStatus !== "placed") {
      return res.status(400).json({
        message: "Only placed orders can be marked as shipped",
      });
    }

    await markOrderShippedInDB(id);

    return res.status(200).json({
      success: true,
      message: "Order marked as shipped",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update order",
      error: error.message,
    });
  }
}

// 7. Buyer: Order Delivered মার্ক করা
export async function markDelivered(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await getOrderByIdFromDB(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    if (String(order.buyerId) !== requesterId) {
      return res.status(403).json({
        message: "Only the buyer can mark this order as delivered",
      });
    }

    if (order.orderStatus !== "shipped") {
      return res.status(400).json({
        message: "Only shipped orders can be marked as delivered",
      });
    }

    await markOrderDeliveredInDB(id);

    return res.status(200).json({
      success: true,
      message: "Order marked as delivered",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update order",
      error: error.message,
    });
  }
}

// 8. Admin: Order Refund করা
export async function refundOrder(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await getOrderByIdFromDB(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.paymentStatus !== "paid") {
      return res.status(400).json({
        message: "Only paid orders can be refunded",
      });
    }

    await refundOrderInDB(id);

    // Transaction-এও refunded স্ট্যাটাস সেট করা
    await getDB()
      .collection("transactions")
      .updateMany(
        { orderId: String(id) },
        { $set: { status: "refunded", updatedAt: new Date() } }
      );

    return res.status(200).json({
      success: true,
      message: "Order refunded successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to refund order",
      error: error.message,
    });
  }
}