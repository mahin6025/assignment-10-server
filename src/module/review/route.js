import express from "express";
import { getMyReviews, createReview } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";

const router = express.Router();

router.get("/my-reviews", verifyToken, getMyReviews);
router.post("/", verifyToken, createReview);

export default router;