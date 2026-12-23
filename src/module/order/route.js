import express from "express";
import {
  getMyOrders,
  getOrderById,
  markDelivered,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";

const router = express.Router();

router.get("/my-orders", verifyToken, getMyOrders);
router.get("/:id", verifyToken, getOrderById);
router.patch("/:id/deliver", verifyToken, markDelivered);

export default router;