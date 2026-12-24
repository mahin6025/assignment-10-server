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
  updateSellerProfile,
  updateAdminProfile,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";
import { verifySeller } from "../../middleware/verifySeller.js";

const router = express.Router();

// ================= BUYER / SELLER / ADMIN PROFILE ROUTES =================
// Buyer: Become a Seller application
router.post("/become-seller", verifyToken, becomeSeller);

// Seller: নিজের প্রোফাইল ও বিজনেস ইনফো আপডেট
router.patch("/seller-profile", verifyToken, verifySeller, updateSellerProfile);

// ✅ Admin: নিজের প্রোফাইল আপডেট (নতুন)
router.patch("/admin-profile", verifyToken, verifyAdmin, updateAdminProfile);

// ================= ADMIN ROUTES =================
// Static routes আগে বসাতে হবে যাতে /:id-এর সাথে কনফ্লিক্ট না হয়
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