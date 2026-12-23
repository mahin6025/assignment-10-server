import express from "express";
import {
  getPendingSellers,
  approveSeller,
  rejectSeller,
  becomeSeller,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

// Buyer: Become a Seller application
router.post("/become-seller", verifyToken, becomeSeller);

// Admin only: Pending sellers ও approve/reject
router.get("/pending-sellers", verifyToken, verifyAdmin, getPendingSellers);
router.patch("/:id/approve", verifyToken, verifyAdmin, approveSeller);
router.patch("/:id/reject", verifyToken, verifyAdmin, rejectSeller);

export default router;