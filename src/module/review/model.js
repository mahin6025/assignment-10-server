import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function reviewCollection() {
  return getDB().collection("reviews");
}

export function createReviewInDB(data) {
  return reviewCollection().insertOne(data);
}

export function getReviewsByBuyerFromDB(buyerId) {
  return reviewCollection()
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();
}

export function getReviewByOrderIdFromDB(orderId) {
  return reviewCollection().findOne({ orderId });
}