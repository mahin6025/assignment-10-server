import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";
import { verifySeller } from "../../middleware/verifySeller.js";

const router = express.Router();

router.post("/", verifyToken, verifySeller, createProduct);
router.get("/", getAllProducts);
router.get("/:id", getProductById);
router.put("/:id", verifyToken, verifySeller, updateProduct);
router.delete("/:id", verifyToken, verifyAdmin, deleteProduct);

export default router;
