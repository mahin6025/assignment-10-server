import express from "express";
import {
  createOrder,
  getMyOrders,
  getMySales,
  getAllOrdersAdmin,
  getOrderById,
  markShipped,
  markDelivered,
  refundOrder,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

// ================= BUYER / SELLER ROUTES =================
// Static routes আগে বসাতে হবে যাতে /:id-এর সাথে কনফ্লিক্ট না হয়
router.post("/", verifyToken, createOrder);
router.get("/my-orders", verifyToken, getMyOrders);
router.get("/my-sales", verifyToken, getMySales);

// ================= ADMIN ROUTES =================
router.get("/admin/all", verifyToken, verifyAdmin, getAllOrdersAdmin);

// ================= SINGLE ORDER =================
router.get("/:id", verifyToken, getOrderById);

// ================= ORDER STATUS UPDATES =================
router.patch("/:id/ship", verifyToken, markShipped);
router.patch("/:id/deliver", verifyToken, markDelivered);
router.patch("/:id/refund", verifyToken, verifyAdmin, refundOrder);

export default router;