import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function userCollection() {
  return getDB().collection("user");
}

// Pending seller applications:
// 1) সরাসরি Seller হিসেবে রেজিস্টার করা (role: "sell", approvalStatus: "pending")
// 2) Buyer থেকে Become a Seller সাবমিট করা (sellerApplicationStatus: "pending")
export function getPendingSellersFromDB() {
  return userCollection()
    .find({
      $or: [
        { role: "sell", approvalStatus: "pending" },
        { sellerApplicationStatus: "pending" },
      ],
    })
    .project({
      name: 1,
      email: 1,
      image: 1,
      role: 1,
      approvalStatus: 1,
      sellerApplicationStatus: 1,
      businessName: 1,
      businessDescription: 1,
      contactInfo: 1,
      address: 1,
      phone: 1,
      createdAt: 1,
    })
    .sort({ createdAt: -1 })
    .toArray();
}

// Approve / Reject করলে approvalStatus + sellerApplicationStatus দুটোই আপডেট হবে
// Approve হলে role:"sell" করে দেওয়া হবে, যাতে Buyer থেকে Become Seller করা ইউজার Seller হয়ে যায়
export function updateUserApprovalInDB(id, approvalStatus) {
  const updateFields = {
    approvalStatus,
    sellerApplicationStatus: approvalStatus,
    updatedAt: new Date(),
  };

  if (approvalStatus === "approved") {
    updateFields.role = "sell";
  }

  return userCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: updateFields }
  );
}