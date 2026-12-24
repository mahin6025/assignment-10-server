import { ObjectId } from "mongodb";
import {
  getAllUsersFromDB,
  getPendingSellersFromDB,
  getAllSellersFromDB,
  updateUserApprovalInDB,
  setUserBanStatusInDB,
  promoteUserToSellerInDB,
  updateSellerProfileInDB,
} from "./model.js";
import { getDB } from "../../config/db.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id));
}

// 1. Admin: সব ইউজার লোড করা (search সহ)
export async function getAllUsers(req, res) {
  try {
    const search = req.query.search || "";
    const users = await getAllUsersFromDB(search);
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load users",
      error: error.message,
    });
  }
}

// 2. Admin: Pending Sellers List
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

// 3. Admin: সব সেলার লোড করা (status filter: pending | approved | rejected | all)
export async function getAllSellers(req, res) {
  try {
    const status = req.query.status || "all";
    const sellers = await getAllSellersFromDB(status);
    return res.status(200).json({ success: true, data: sellers });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load sellers",
      error: error.message,
    });
  }
}

// 4. Admin: Approve Seller
export async function approveSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const result = await updateUserApprovalInDB(id, "approved");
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

// 5. Admin: Reject Seller
export async function rejectSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const result = await updateUserApprovalInDB(id, "rejected");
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

// 6. Admin: Ban User
export async function banUser(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const result = await setUserBanStatusInDB(id, true);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User banned successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to ban user",
      error: error.message,
    });
  }
}

// 7. Admin: Unban User
export async function unbanUser(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const result = await setUserBanStatusInDB(id, false);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User unbanned successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to unban user",
      error: error.message,
    });
  }
}

// 8. Admin: Promote Buyer to Seller
export async function promoteToSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const result = await promoteUserToSellerInDB(id);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User promoted to seller",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to promote user",
      error: error.message,
    });
  }
}

// 9. Buyer: Become a Seller Application
export async function becomeSeller(req, res) {
  try {
    const userId = String(req.user.sub || req.user.id || "");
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

    // ✅ legacy "sell" + নতুন "seller" দুটোই চেক
    if (
      user.role === "seller" ||
      user.role === "sell" ||
      user.role === "admin"
    ) {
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

// 10. Seller: নিজের প্রোফাইল ও বিজনেস ইনফো আপডেট
export async function updateSellerProfile(req, res) {
  try {
    const userId = String(req.user.sub || req.user.id || "");
    const {
      name,
      image,
      businessName,
      businessDescription,
      contactInfo,
      phone,
      address,
    } = req.body || {};

    const updateFields = { updatedAt: new Date() };

    if (name !== undefined) updateFields.name = name.trim();
    if (image !== undefined) updateFields.image = image.trim();
    if (businessName !== undefined)
      updateFields.businessName = businessName.trim();
    if (businessDescription !== undefined)
      updateFields.businessDescription = businessDescription.trim();
    if (contactInfo !== undefined)
      updateFields.contactInfo = contactInfo.trim();
    if (phone !== undefined) updateFields.phone = phone.trim();
    if (address !== undefined) updateFields.address = address.trim();

    const result = await updateSellerProfileInDB(userId, updateFields);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Seller profile updated successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update seller profile",
      error: error.message,
    });
  }
}

// 11. Admin: নিজের প্রোফাইল আপডেট (নতুন যোগ করা)
export async function updateAdminProfile(req, res) {
  try {
    const userId = String(req.user.sub || req.user.id || "");
    const { name, image, phone, address } = req.body || {};

    const updateFields = { updatedAt: new Date() };

    if (name !== undefined && typeof name === "string")
      updateFields.name = name.trim();
    if (image !== undefined && typeof image === "string")
      updateFields.image = image.trim();
    if (phone !== undefined && typeof phone === "string")
      updateFields.phone = phone.trim();
    if (address !== undefined && typeof address === "string")
      updateFields.address = address.trim();

    // শুধু updatedAt ছাড়া আর কিছু না থাকলে আটকে দাও
    if (Object.keys(updateFields).length === 1) {
      return res.status(400).json({ message: "No fields to update" });
    }

    const result = await updateSellerProfileInDB(userId, updateFields);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Admin profile updated successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update admin profile",
      error: error.message,
    });
  }
}