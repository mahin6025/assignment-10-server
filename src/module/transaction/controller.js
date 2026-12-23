import { getAllTransactionsFromDB } from "./model.js";

export async function getAllTransactionsAdmin(req, res) {
  try {
    const transactions = await getAllTransactionsFromDB();
    return res.status(200).json({ success: true, data: transactions });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load transactions",
      error: error.message,
    });
  }
}