import express from "express";
import {
  createProduct,
  getAllProducts,
  getAllProductsAdmin,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  approveProduct,
  rejectProduct,
  toggleFeatureProduct,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyAdmin.js";
import { verifySeller } from "../../middleware/verifySeller.js";

const router = express.Router();

// ================= PUBLIC ROUTES =================
router.get("/", getAllProducts);

// ================= SELLER / ADMIN STATIC ROUTES =================
// ⚠️ এগুলো অবশ্যই `/:id`-এর আগে বসাতে হবে
router.get("/admin/all", verifyToken, verifyAdmin, getAllProductsAdmin);
router.get("/seller/my", verifyToken, verifySeller, getMyProducts);

// ================= CREATE =================
router.post("/", verifyToken, verifySeller, createProduct);

// ================= SINGLE PRODUCT (PUBLIC) =================
router.get("/:id", getProductById);

// ================= UPDATE / DELETE =================
// Ownership চেক Controller-এ হবে (Seller নিজেরটা, Admin সবগুলো)
router.put("/:id", verifyToken, verifySeller, updateProduct);
router.delete("/:id", verifyToken, verifySeller, deleteProduct);

// ================= ADMIN MODERATION =================
router.patch("/:id/approve", verifyToken, verifyAdmin, approveProduct);
router.patch("/:id/reject", verifyToken, verifyAdmin, rejectProduct);
router.patch("/:id/feature", verifyToken, verifyAdmin, toggleFeatureProduct);

export default router;