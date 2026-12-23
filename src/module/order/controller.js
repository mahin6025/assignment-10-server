import {
  createOrderInDB,
  getOrdersByBuyerFromDB,
  getOrderByIdFromDB,
  markOrderDeliveredInDB,
} from "./model.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export async function getMyOrders(req, res) {
  try {
    const buyerId = req.user.sub || req.user.id;
    const orders = await getOrdersByBuyerFromDB(buyerId);
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load orders", error: error.message });
  }
}

export async function getOrderById(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid order ID" });

    const order = await getOrderByIdFromDB(id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const requesterId = req.user.sub || req.user.id;
    const isOwner = order.buyerId === requesterId || order.sellerId === requesterId;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load order", error: error.message });
  }
}

export async function markDelivered(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid order ID" });

    const order = await getOrderByIdFromDB(id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const requesterId = req.user.sub || req.user.id;
    if (order.buyerId !== requesterId) {
      return res.status(403).json({ message: "Only the buyer can mark this order as delivered" });
    }

    if (order.orderStatus !== "shipped") {
      return res.status(400).json({ message: "Only shipped orders can be marked as delivered" });
    }

    await markOrderDeliveredInDB(id);

    return res.status(200).json({ success: true, message: "Order marked as delivered" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update order", error: error.message });
  }
}