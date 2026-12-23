import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function productCollection() {
  return getDB().collection("products");
}

// পাবলিক লিস্টে শুধু approved / active / পুরোনো status-বিহীন দেখাবে
// (pending, rejected, sold, deleted বাদ)
const PUBLIC_ACTIVE_FILTER = {
  $or: [
    { status: { $in: ["approved", "active"] } },
    { status: { $exists: false } },
  ],
};

// 1. Create Product
export function createProductInDB(productData) {
  return productCollection().insertOne(productData);
}

// 2. Public Listing (শুধু approved / active বা পুরোনো status-বিহীন প্রোডাক্ট)
export function getActiveProductsFromDB() {
  return productCollection()
    .find(PUBLIC_ACTIVE_FILTER)
    .sort({ createdAt: -1 })
    .toArray();
}

// আগের কোডের সাথে কম্প্যাটিবিলিটির জন্য alias
export function getAllProductsFromDB() {
  return getActiveProductsFromDB();
}

// 3. Admin Listing (সব প্রোডাক্ট — pending, approved, active, rejected, sold, deleted)
export function getAllProductsAdminFromDB() {
  return productCollection().find().sort({ createdAt: -1 }).toArray();
}

// 4. Seller-এর নিজের সব লিস্টিং (soft-deleted বাদে)
export function getSellerProductsFromDB(sellerId) {
  return productCollection()
    .find({
      sellerId: String(sellerId),
      status: { $ne: "deleted" },
    })
    .sort({ createdAt: -1 })
    .toArray();
}

// 5. Single Product
export function getProductByIdFromDB(id) {
  return productCollection().findOne({ _id: new ObjectId(id) });
}

// 6. Update Product
export function updateProductInDB(id, updateData) {
  return productCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );
}

// 7. Hard Delete Product (দরকার হলে ভবিষ্যতে ব্যবহারের জন্য রাখা হলো)
export function deleteProductFromDB(id) {
  return productCollection().deleteOne({ _id: new ObjectId(id) });
}

// 8. Views Increment
export function incrementProductViewsInDB(id) {
  return productCollection().updateOne(
    { _id: new ObjectId(id) },
    { $inc: { views: 1 } }
  );
}

// 9. Update Status (Admin Approve / Reject / Sold / Deleted)
export function updateProductStatusInDB(id, status) {
  return productCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } }
  );
}

// 10. Toggle Featured
export function toggleProductFeaturedInDB(id, featured) {
  return productCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: { featured: Boolean(featured), updatedAt: new Date() } }
  );
}

// 11. Admin Stats-এর জন্য কাউন্ট হেল্পার (নির্দিষ্ট স্ট্যাটাস)
export function countProductsByStatusFromDB(status) {
  return productCollection().countDocuments({ status });
}

// 12. Admin Stats-এর জন্য Active (approved + active + legacy) কাউন্ট
export function countActiveProductsFromDB() {
  return productCollection().countDocuments(PUBLIC_ACTIVE_FILTER);
}