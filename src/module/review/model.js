import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function reviewCollection() {
  return getDB().collection("reviews");
}

// 1. Create Review
export function createReviewInDB(data) {
  return reviewCollection().insertOne(data);
}

// 2. Buyer-এর নিজের সব রিভিউ
export function getReviewsByBuyerFromDB(buyerId) {
  return reviewCollection()
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();
}

// 3. Order ID দিয়ে ডুপ্লিকেট রিভিউ চেক
export function getReviewByOrderIdFromDB(orderId) {
  return reviewCollection().findOne({ orderId: String(orderId) });
}

// 4. নির্দিষ্ট Listing-এর সব রিভিউ (Public/Product Details পেজের জন্য)
export function getReviewsByListingFromDB(listingId) {
  return reviewCollection()
    .find({ listingId: String(listingId) })
    .sort({ createdAt: -1 })
    .toArray();
}

// 5. Admin: প্ল্যাটফর্মের সব রিভিউ লোড করা
export function getAllReviewsFromDB() {
  return reviewCollection()
    .find()
    .sort({ createdAt: -1 })
    .toArray();
}

// 6. Admin: রিভিউ ডিলিট করা
export function deleteReviewFromDB(id) {
  return reviewCollection().deleteOne({ _id: new ObjectId(id) });
}