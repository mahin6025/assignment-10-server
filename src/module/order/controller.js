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
} from "./model.js";
import { getDB } from "../../config/db.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id));
}

// 1. Buyer: Order Create (Stripe-confirmed বা Mock Payment) — Stock সহ
export async function createOrder(req, res) {
  try {
    // ✅ শুধু Buyer রোলই অর্ডার করতে পারবে
    const userRole = String(req.user.role || "buyer").toLowerCase();
    if (userRole !== "buyer") {
      return res.status(403).json({
        message: "Only buyer accounts can place orders",
      });
    }

    const {
      listingId,
      quantity: rawQty,
      stripeSessionId,
      customer,
    } = req.body || {};

    const buyQty = Math.max(1, Math.floor(Number(rawQty) || 1));

    if (!isValidId(listingId)) {
      return res.status(400).json({ message: "Valid listingId is required" });
    }

    const db = getDB();

    // ✅ Idempotency: একই Stripe session-এ একবারই অর্ডার হবে
    if (stripeSessionId) {
      const existing = await db
        .collection("orders")
        .findOne({ stripeSessionId: String(stripeSessionId) });

      if (existing) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          orderNumber: existing.orderNumber,
          orderId: String(existing._id),
        });
      }
    }

    const product = await db
      .collection("products")
      .findOne({ _id: new ObjectId(listingId) });

    if (!product) {
      return res.status(404).json({ message: "Listing not found" });
    }

    // ✅ শুধু approved / active প্রোডাক্টই কেনা যাবে
    const productStatus = (product.status || "approved").toLowerCase();
    if (!["approved", "active"].includes(productStatus)) {
      return res.status(400).json({
        message: "This listing is not available for purchase",
      });
    }

    // পুরোনো প্রোডাক্টে quantity না থাকলে 1 ধরে নেওয়া
    const currentQty =
      typeof product.quantity === "number"
        ? product.quantity
        : productStatus === "sold"
        ? 0
        : 1;

    if (productStatus === "sold" || currentQty <= 0) {
      return res.status(400).json({ message: "This item is out of stock" });
    }

    if (buyQty > currentQty) {
      return res.status(400).json({
        message: `Only ${currentQty} item(s) left in stock`,
      });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    if (String(product.sellerId) === requesterId) {
      return res
        .status(400)
        .json({ message: "You cannot buy your own listing" });
    }

    const now = new Date();
    const remainingQty = currentQty - buyQty;

    // ✅ Stock কমানো এবং ০ হলে status: "sold"
    await db.collection("products").updateOne(
      { _id: new ObjectId(listingId) },
      {
        $set: {
          quantity: remainingQty,
          status: remainingQty <= 0 ? "sold" : product.status || "approved",
          updatedAt: now,
        },
      }
    );

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const unitPrice = Number(product.price || 0);
    const totalAmount = unitPrice * buyQty;
    const isStripe = Boolean(stripeSessionId);

    const orderData = {
      orderNumber,
      listingId: String(listingId),
      listingSnapshot: {
        title: product.title || product.name || "Untitled Listing",
        description: product.description || "",
        price: unitPrice,
        image: product.image || product.imageUrl || "/banner.png",
        category: product.category || "General",
        condition: product.condition || "Used",
        location: product.location || "",
      },
      quantity: buyQty,
      buyerId: requesterId,
      buyerName: customer?.name || req.user.name || "",
      buyerEmail: customer?.email || req.user.email || "",
      buyerPhone: customer?.phone || "",
      buyerAddress: customer?.address || "",
      sellerId: String(product.sellerId || ""),
      sellerName: product.sellerName || "",
      sellerEmail: product.sellerEmail || "",
      amount: totalAmount,
      paymentMethod: isStripe ? "stripe" : "mock",
      paymentStatus: "paid",
      stripeSessionId: stripeSessionId ? String(stripeSessionId) : null,
      orderStatus: "placed",
      timeline: [{ status: "placed", at: now }],
      isReviewed: false,
      createdAt: now,
      updatedAt: now,
    };

    const result = await createOrderInDB(orderData);

    // Transaction তৈরি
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
      amount: totalAmount,
      method: isStripe ? "stripe" : "mock",
      status: "success",
      stripeSessionId: orderData.stripeSessionId,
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

// 7. Buyer / Seller / Admin: Order Delivered মার্ক করা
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
    const isBuyer = String(order.buyerId) === requesterId;
    const isSeller = String(order.sellerId) === requesterId;
    const isAdmin = req.user.role === "admin";

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        message:
          "Only the buyer, seller, or admin can mark this order as delivered",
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

// 8. Admin: Order Refund (স্টক ফেরতসহ)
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

    // ✅ Refund হলে স্টক ফেরত বাড়ানো
    if (order.listingId && isValidId(order.listingId)) {
      const restoreQty = Math.max(1, Number(order.quantity || 1));
      const db = getDB();
      const product = await db
        .collection("products")
        .findOne({ _id: new ObjectId(order.listingId) });

      if (product) {
        const currentQty =
          typeof product.quantity === "number" ? product.quantity : 0;
        const newQty = currentQty + restoreQty;

        // sold হয়ে থাকলে আবার approved করে বিক্রয়যোগ্য করা
        let newStatus = product.status;
        if (product.status === "sold" && newQty > 0) {
          newStatus = "approved";
        }

        await db.collection("products").updateOne(
          { _id: new ObjectId(order.listingId) },
          {
            $set: {
              quantity: newQty,
              status: newStatus,
              updatedAt: new Date(),
            },
          }
        );
      }
    }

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