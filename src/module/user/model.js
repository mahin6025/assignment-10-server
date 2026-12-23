import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function userCollection() {
  return getDB().collection("user");
}

export function getPendingSellersFromDB() {
  return userCollection()
    .find({ role: "sell", approvalStatus: "pending" })
    .project({ name: 1, email: 1, image: 1, role: 1, approvalStatus: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .toArray();
}

export function updateUserApprovalInDB(id, approvalStatus) {
  return userCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: { approvalStatus, updatedAt: new Date() } }
  );
}