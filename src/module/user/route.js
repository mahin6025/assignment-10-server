import express from "express";
import {
  getAllUsers,
  getPendingSellers,
  getAllSellers,
  approveSeller,
  rejectSeller,
  banUser,
  unbanUser,
  promoteToSeller,
  becomeSeller,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

// Buyer: Become a Seller application
router.post("/become-seller", verifyToken, becomeSeller);

// Admin: Manage Users & Sellers (static routes আগে বসানো হয়েছে)
router.get("/", verifyToken, verifyAdmin, getAllUsers);
router.get("/pending-sellers", verifyToken, verifyAdmin, getPendingSellers);
router.get("/sellers", verifyToken, verifyAdmin, getAllSellers);

// Admin: Approve / Reject / Ban / Unban / Promote
router.patch("/:id/approve", verifyToken, verifyAdmin, approveSeller);
router.patch("/:id/reject", verifyToken, verifyAdmin, rejectSeller);
router.patch("/:id/ban", verifyToken, verifyAdmin, banUser);
router.patch("/:id/unban", verifyToken, verifyAdmin, unbanUser);
router.patch("/:id/promote", verifyToken, verifyAdmin, promoteToSeller);

export default router;