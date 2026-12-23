import express from "express";
import { getAllTransactionsAdmin } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";

const router = express.Router();

router.get("/admin", verifyToken, verifyAdmin, getAllTransactionsAdmin);

export default router;