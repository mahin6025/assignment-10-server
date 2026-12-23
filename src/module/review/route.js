import express from "express";
import {
  getMyReviews,
  getReviewsByListing,
  createReview,
  getAllReviewsAdmin,
  deleteReviewAdmin,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

// ================= BUYER ROUTES =================
router.get("/my-reviews", verifyToken, getMyReviews);
router.post("/", verifyToken, createReview);

// ================= PUBLIC ROUTES =================
// নির্দিষ্ট Listing-এর সব রিভিউ দেখতে
router.get("/listing/:listingId", getReviewsByListing);

// ================= ADMIN ROUTES =================
router.get("/admin", verifyToken, verifyAdmin, getAllReviewsAdmin);
router.delete("/:id", verifyToken, verifyAdmin, deleteReviewAdmin);

export default router;