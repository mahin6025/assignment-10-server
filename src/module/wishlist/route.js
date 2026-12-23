import express from "express";
import { getMyWishlist } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";

const router = express.Router();
router.get("/my", verifyToken, getMyWishlist);

export default router;