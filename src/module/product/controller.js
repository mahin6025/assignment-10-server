import {
  createProductInDB,
  getAllProductsFromDB,
  getAllProductsAdminFromDB,
  getSellerProductsFromDB,
  getProductByIdFromDB,
  updateProductInDB,
  incrementProductViewsInDB,
  updateProductStatusInDB,
  toggleProductFeaturedInDB,
} from "./model.js";

function isValidProductId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

// পুরোনো প্রোডাক্টে quantity না থাকলে ডিফল্ট ভ্যালু দেওয়ার হেল্পার
function normalizeQuantity(product) {
  if (!product) return product;
  if (typeof product.quantity === "number") return product;
  return {
    ...product,
    quantity: product.status === "sold" ? 0 : 1,
  };
}

// 1. Create Product (Seller/Admin)
export async function createProduct(req, res) {
  try {
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length === 0
    ) {
      return res.status(400).json({ message: "Product data is required" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    const isAdmin = req.user.role === "admin";

    const { _id, createdAt, updatedAt, ...rest } = req.body;

    // Quantity ভ্যালিডেশন
    const parsedQty = Number(rest.quantity);
    const quantity =
      Number.isFinite(parsedQty) && parsedQty > 0 ? Math.floor(parsedQty) : 1;

    const productData = {
      ...rest,
      quantity,
      sellerId: requesterId,
      sellerName: req.user.name || "",
      sellerEmail: req.user.email || "",
      status: isAdmin ? "approved" : "pending", // Admin বানালে সরাসরি approved
      featured: false,
      views: 0,
      createdAt: new Date(),
    };

    const result = await createProductInDB(productData);

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      insertedId: result.insertedId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to create product",
      error: error.message,
    });
  }
}

// 2. Public Listing (approved / active / পুরোনো status-বিহীন)
export async function getAllProducts(req, res) {
  try {
    const products = await getAllProductsFromDB();
    const normalized = products.map(normalizeQuantity);
    // Frontend compatibility: raw array
    return res.status(200).json(normalized);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
}

// 3. Admin Listing (সব প্রোডাক্ট)
export async function getAllProductsAdmin(req, res) {
  try {
    const products = await getAllProductsAdminFromDB();
    const normalized = products.map(normalizeQuantity);
    return res.status(200).json({ success: true, data: normalized });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
}

// 4. Seller-এর নিজের লিস্টিং
export async function getMyProducts(req, res) {
  try {
    const sellerId = String(req.user.sub || req.user.id || "");
    const products = await getSellerProductsFromDB(sellerId);
    const normalized = products.map(normalizeQuantity);
    return res.status(200).json({ success: true, data: normalized });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch seller products",
      error: error.message,
    });
  }
}

// 5. Single Product (Views increment সহ)
export async function getProductById(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    const product = await getProductByIdFromDB(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await incrementProductViewsInDB(id);

    const normalized = normalizeQuantity(product);

    // Raw product (frontend compatibility)
    return res.status(200).json({
      ...normalized,
      views: (product.views || 0) + 1,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch product",
      error: error.message,
    });
  }
}

// 6. Update Product (Owner Seller অথবা Admin)
export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Valid update data is required" });
    }

    const product = await getProductByIdFromDB(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    const isAdmin = req.user.role === "admin";

    if (!isAdmin && product.sellerId !== requesterId) {
      return res.status(403).json({
        message: "You can only edit your own listings",
      });
    }

    const { _id, createdAt, updatedAt, sellerId, ...updateData } = req.body;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "At least one field is required to update",
      });
    }

    // Quantity আপডেট ও স্ট্যাটাস অটো-অ্যাডজাস্টমেন্ট
    if (updateData.quantity !== undefined) {
      const parsedQty = Number(updateData.quantity);
      if (!Number.isFinite(parsedQty) || parsedQty < 0) {
        return res.status(400).json({
          message: "Quantity must be a non-negative number",
        });
      }
      updateData.quantity = Math.floor(parsedQty);

      const isApprovedOrActive =
        product.status === "approved" || product.status === "active";

      if (updateData.quantity === 0 && isApprovedOrActive) {
        updateData.status = "sold";
      } else if (updateData.quantity > 0 && product.status === "sold") {
        updateData.status = "approved";
      }
    }

    updateData.updatedAt = new Date();

    const result = await updateProductInDB(id, updateData);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update product",
      error: error.message,
    });
  }
}

// 7. Delete Product (Owner Seller অথবা Admin) — Soft Delete
export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    const product = await getProductByIdFromDB(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    const isAdmin = req.user.role === "admin";

    if (!isAdmin && product.sellerId !== requesterId) {
      return res.status(403).json({
        message: "You can only delete your own listings",
      });
    }

    // ✅ Hard delete-এর বদলে Soft Delete
    await updateProductStatusInDB(id, "deleted");

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      status: "deleted",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete product",
      error: error.message,
    });
  }
}

// 8. Admin: Approve Product
export async function approveProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    const product = await getProductByIdFromDB(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const normalized = normalizeQuantity(product);
    const targetStatus = normalized.quantity > 0 ? "approved" : "sold";

    const result = await updateProductStatusInDB(id, targetStatus);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Product approved",
      status: targetStatus,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to approve product",
      error: error.message,
    });
  }
}

// 9. Admin: Reject Product
export async function rejectProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    const result = await updateProductStatusInDB(id, "rejected");
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Product rejected",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to reject product",
      error: error.message,
    });
  }
}

// 10. Admin: Toggle Featured
export async function toggleFeatureProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidProductId(id)) {
      return res.status(400).json({ message: "Invalid Product ID" });
    }

    const product = await getProductByIdFromDB(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const newFeatured = !product.featured;
    await toggleProductFeaturedInDB(id, newFeatured);

    return res.status(200).json({
      success: true,
      message: newFeatured ? "Marked as featured" : "Removed from featured",
      featured: newFeatured,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update featured status",
      error: error.message,
    });
  }
}