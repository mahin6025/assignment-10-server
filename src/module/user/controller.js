import { getPendingSellersFromDB, updateUserApprovalInDB } from "./model.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export async function getPendingSellers(req, res) {
  try {
    const users = await getPendingSellersFromDB();
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load sellers", error: error.message });
  }
}

export async function approveSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });

    const result = await updateUserApprovalInDB(id, "approved");
    if (result.matchedCount === 0) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ success: true, message: "Seller approved" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to approve seller", error: error.message });
  }
}

export async function rejectSeller(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });

    const result = await updateUserApprovalInDB(id, "rejected");
    if (result.matchedCount === 0) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ success: true, message: "Seller rejected" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to reject seller", error: error.message });
  }
}