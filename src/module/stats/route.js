import express from "express";
import { getAdminStats, getSellerStats } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";
import { verifySeller } from "../../middleware/verifySeller.js";

const router = express.Router();

// Admin Overview stats
router.get("/admin", verifyToken, verifyAdmin, getAdminStats);

// Seller Overview stats
router.get("/seller", verifyToken, verifySeller, getSellerStats);

export default router;