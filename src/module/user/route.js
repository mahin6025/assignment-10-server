import express from "express";
import {
  getPendingSellers,
  approveSeller,
  rejectSeller,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

router.get("/pending-sellers", verifyToken, verifyAdmin, getPendingSellers);
router.patch("/:id/approve", verifyToken, verifyAdmin, approveSeller);
router.patch("/:id/reject", verifyToken, verifyAdmin, rejectSeller);

export default router;