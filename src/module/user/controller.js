import { ObjectId } from "mongodb";
import { getPendingSellersFromDB, updateUserApprovalInDB } from "./model.js";
import { getDB } from "../../config/db.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

// 1. Pending Sellers List (Admin)
export async function getPendingSellers(req, res) {
  try {
    const users = await getPendingSellersFromDB();
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load sellers",
      error: error.message,
    });
  }
}

// 2. Approve Seller (Admin)
export async function approveSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const db = getDB();
    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          role: "sell",
          approvalStatus: "approved",
          sellerApplicationStatus: "approved",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Seller approved successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to approve seller",
      error: error.message,
    });
  }
}

// 3. Reject Seller (Admin)
export async function rejectSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const db = getDB();
    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          approvalStatus: "rejected",
          sellerApplicationStatus: "rejected",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Seller rejected",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to reject seller",
      error: error.message,
    });
  }
}

// 4. Buyer submits Become a Seller application
export async function becomeSeller(req, res) {
  try {
    const userId = req.user.sub || req.user.id;
    const { businessName, businessDescription, contactInfo, address } =
      req.body || {};

    if (!businessName?.trim() || !businessDescription?.trim()) {
      return res.status(400).json({
        message: "Business name and description are required",
      });
    }

    const db = getDB();
    const user = await db.collection("user").findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "sell" || user.role === "admin") {
      return res.status(400).json({ message: "You are already a seller" });
    }

    if (
      user.sellerApplicationStatus === "pending" ||
      user.approvalStatus === "pending"
    ) {
      return res.status(400).json({
        message: "Your seller application is already pending approval",
      });
    }

    await db.collection("user").updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          sellerApplicationStatus: "pending",
          approvalStatus: "pending",
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          contactInfo: contactInfo?.trim() || "",
          address: address?.trim() || "",
          updatedAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Seller application submitted. Waiting for admin approval.",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to submit application",
      error: error.message,
    });
  }
}