import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function userCollection() {
  return getDB().collection("user");
}

// 1. Admin: সব ইউজার লোড করা (নাম বা ইমেইল দিয়ে সার্চসহ)
export function getAllUsersFromDB(search = "") {
  const filter = {};
  if (search.trim()) {
    const regex = { $regex: search.trim(), $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  return userCollection()
    .find(filter)
    .project({
      name: 1,
      email: 1,
      image: 1,
      role: 1,
      approvalStatus: 1,
      sellerApplicationStatus: 1,
      businessName: 1,
      isBanned: 1,
      phone: 1,
      address: 1,
      createdAt: 1,
    })
    .sort({ createdAt: -1 })
    .toArray();
}

// 2. Admin: Pending seller applications লোড করা
// - সরাসরি Seller হিসেবে রেজিস্টার করা (role: "seller", approvalStatus: "pending")
// - Buyer থেকে Become a Seller সাবমিট করা (sellerApplicationStatus: "pending")
export function getPendingSellersFromDB() {
  return userCollection()
    .find({
      $or: [
        { role: "seller", approvalStatus: "pending" },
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
      isBanned: 1,
      createdAt: 1,
    })
    .sort({ createdAt: -1 })
    .toArray();
}

// 3. Admin: সব সেলার লোড করা (status ফিল্টারসহ: pending | approved | rejected | all)
export function getAllSellersFromDB(status = "all") {
  const filter = { role: "seller" };
  if (status !== "all") {
    filter.approvalStatus = status;
  }

  return userCollection()
    .find(filter)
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
      isBanned: 1,
      createdAt: 1,
    })
    .sort({ createdAt: -1 })
    .toArray();
}

// 4. Admin: Approve / Reject করলে approvalStatus + sellerApplicationStatus দুটোই আপডেট হবে
// Approve হলে role: "seller" করে দেওয়া হবে
export function updateUserApprovalInDB(id, approvalStatus) {
  const updateFields = {
    approvalStatus,
    sellerApplicationStatus: approvalStatus,
    updatedAt: new Date(),
  };

  if (approvalStatus === "approved") {
    updateFields.role = "seller";
  }

  return userCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: updateFields }
  );
}

// 5. Admin: ইউজারকে Ban / Unban করা
export function setUserBanStatusInDB(id, isBanned) {
  return userCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        isBanned: Boolean(isBanned),
        updatedAt: new Date(),
      },
    }
  );
}

// 6. Admin: Buyer-কে সরাসরি Seller হিসেবে Promote করা
export function promoteUserToSellerInDB(id) {
  return userCollection().updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        role: "seller",
        approvalStatus: "approved",
        sellerApplicationStatus: "approved",
        updatedAt: new Date(),
      },
    }
  );
}

// 7. Seller: নিজের প্রোফাইল / বিজনেস ইনফো আপডেট করা
export function updateSellerProfileInDB(userId, updateFields) {
  return userCollection().updateOne(
    { _id: new ObjectId(userId) },
    { $set: updateFields }
  );
}