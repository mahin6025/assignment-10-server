import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function orderCollection() {
  return getDB().collection("orders");
}

// 1. Create Order
export function createOrderInDB(data) {
  return orderCollection().insertOne(data);
}

// 2. Buyer: নিজের সব অর্ডার
export function getOrdersByBuyerFromDB(buyerId) {
  return orderCollection()
    .find({ buyerId: String(buyerId) })
    .sort({ createdAt: -1 })
    .toArray();
}

// 3. Seller: নিজের প্রোডাক্টের সব সেল (My Sales)
export function getOrdersBySellerFromDB(sellerId) {
  return orderCollection()
    .find({ sellerId: String(sellerId) })
    .sort({ createdAt: -1 })
    .toArray();
}

// 4. Admin: প্ল্যাটফর্মের সব অর্ডার
export function getAllOrdersAdminFromDB() {
  return orderCollection().find().sort({ createdAt: -1 }).toArray();
}

// 5. Single Order
export function getOrderByIdFromDB(id) {
  return orderCollection().findOne({ _id: new ObjectId(id) });
}

// 6. Seller: Order Shipped মার্ক করা
export function markOrderShippedInDB(id) {
  return orderCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        orderStatus: "shipped",
        updatedAt: new Date(),
      },
      $push: {
        timeline: { status: "shipped", at: new Date() },
      },
    }
  );
}

// 7. Buyer: Order Delivered মার্ক করা
export function markOrderDeliveredInDB(id) {
  return orderCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        orderStatus: "delivered",
        updatedAt: new Date(),
      },
      $push: {
        timeline: { status: "delivered", at: new Date() },
      },
    }
  );
}

// 8. Admin: Order Refund করা
export function refundOrderInDB(id) {
  return orderCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        paymentStatus: "refunded",
        orderStatus: "cancelled",
        updatedAt: new Date(),
      },
      $push: {
        timeline: {
          status: "refunded",
          at: new Date(),
          note: "Refunded by admin",
        },
      },
    }
  );
}

// 9. Review দেওয়ার পর Order-এ isReviewed সেট করা
export function markOrderReviewedInDB(id) {
  return orderCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        isReviewed: true,
        updatedAt: new Date(),
      },
    }
  );
}

// 10. Listing Sold মার্ক করার জন্য (Order create হলে)
export function markListingSoldInDB(listingId) {
  return getDB()
    .collection("products")
    .updateOne(
      { _id: new ObjectId(listingId) },
      { $set: { status: "sold", updatedAt: new Date() } }
    );
}