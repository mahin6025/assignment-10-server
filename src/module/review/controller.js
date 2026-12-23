import { ObjectId } from "mongodb";
import {
  createReviewInDB,
  getReviewsByBuyerFromDB,
  getReviewByOrderIdFromDB,
  getReviewsByListingFromDB,
  getAllReviewsFromDB,
  deleteReviewFromDB,
} from "./model.js";
import { getDB } from "../../config/db.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id));
}

// 1. Buyer: নিজের দেওয়া রিভিউগুলো
export async function getMyReviews(req, res) {
  try {
    const buyerId = req.user.sub || req.user.id;
    const reviews = await getReviewsByBuyerFromDB(buyerId);
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load reviews",
      error: error.message,
    });
  }
}

// 2. Public: নির্দিষ্ট Listing-এর সব রিভিউ
export async function getReviewsByListing(req, res) {
  try {
    const { listingId } = req.params;
    if (!listingId) {
      return res.status(400).json({ message: "Listing ID is required" });
    }

    const reviews = await getReviewsByListingFromDB(listingId);
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load listing reviews",
      error: error.message,
    });
  }
}

// 3. Buyer: Delivered order-এ রিভিউ দেওয়া
export async function createReview(req, res) {
  try {
    const { orderId, rating, comment } = req.body || {};

    if (!orderId || !rating || !comment?.trim()) {
      return res.status(400).json({
        message: "orderId, rating and comment are required",
      });
    }

    const numericRating = Number(rating);
    if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5",
      });
    }

    if (!isValidId(orderId)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await getDB()
      .collection("orders")
      .findOne({ _id: new ObjectId(orderId) });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const requesterId = String(req.user.sub || req.user.id || "");
    if (String(order.buyerId) !== requesterId) {
      return res.status(403).json({
        message: "Only the buyer can review this order",
      });
    }

    if (order.orderStatus !== "delivered") {
      return res.status(400).json({
        message: "You can only review delivered orders",
      });
    }

    const existing = await getReviewByOrderIdFromDB(orderId);
    if (existing) {
      return res.status(409).json({
        message: "You have already reviewed this order",
      });
    }

    const reviewData = {
      orderId: String(orderId),
      listingId: String(order.listingId || ""),
      listingTitle: order.listingSnapshot?.title || "Product",
      buyerId: requesterId,
      buyerName: order.buyerName || req.user.name || "",
      sellerId: String(order.sellerId || ""),
      rating: numericRating,
      comment: comment.trim(),
      createdAt: new Date(),
    };

    const result = await createReviewInDB(reviewData);

    await getDB()
      .collection("orders")
      .updateOne(
        { _id: new ObjectId(orderId) },
        { $set: { isReviewed: true, updatedAt: new Date() } }
      );

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      insertedId: result.insertedId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to submit review",
      error: error.message,
    });
  }
}

// 4. Admin: প্ল্যাটফর্মের সব রিভিউ
export async function getAllReviewsAdmin(req, res) {
  try {
    const reviews = await getAllReviewsFromDB();
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load reviews",
      error: error.message,
    });
  }
}

// 5. Admin: রিভিউ ডিলিট করা
export async function deleteReviewAdmin(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    const result = await deleteReviewFromDB(id);
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Review not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete review",
      error: error.message,
    });
  }
}