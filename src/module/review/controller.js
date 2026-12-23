import { ObjectId } from "mongodb";
import {
  createReviewInDB,
  getReviewsByBuyerFromDB,
  getReviewByOrderIdFromDB,
} from "./model.js";
import { getDB } from "../../config/db.js";

export async function getMyReviews(req, res) {
  try {
    const buyerId = req.user.sub || req.user.id;
    const reviews = await getReviewsByBuyerFromDB(buyerId);
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load reviews", error: error.message });
  }
}

export async function createReview(req, res) {
  try {
    const { orderId, rating, comment } = req.body || {};

    if (!orderId || !rating || !comment?.trim()) {
      return res.status(400).json({ message: "orderId, rating and comment are required" });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const order = await getDB().collection("orders").findOne({
      _id: new ObjectId(orderId),
    });

    if (!order) return res.status(404).json({ message: "Order not found" });

    const requesterId = req.user.sub || req.user.id;
    if (order.buyerId !== requesterId) {
      return res.status(403).json({ message: "Only the buyer can review this order" });
    }

    if (order.orderStatus !== "delivered") {
      return res.status(400).json({ message: "You can only review delivered orders" });
    }

    const existing = await getReviewByOrderIdFromDB(orderId);
    if (existing) {
      return res.status(409).json({ message: "You have already reviewed this order" });
    }

    const reviewData = {
      orderId,
      listingId: order.listingId,
      listingTitle: order.listingSnapshot?.title || "Product",
      buyerId: requesterId,
      buyerName: order.buyerName || req.user.name || "",
      sellerId: order.sellerId,
      rating: Number(rating),
      comment: comment.trim(),
      createdAt: new Date(),
    };

    const result = await createReviewInDB(reviewData);

    await getDB().collection("orders").updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { isReviewed: true, updatedAt: new Date() } }
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted",
      insertedId: result.insertedId,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to submit review", error: error.message });
  }
}