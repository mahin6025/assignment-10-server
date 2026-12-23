import { getDB } from "../../config/db.js";

function transactionCollection() {
  return getDB().collection("transactions");
}

export function getAllTransactionsFromDB() {
  return transactionCollection().find().sort({ createdAt: -1 }).toArray();
}

export function createTransactionInDB(data) {
  return transactionCollection().insertOne(data);
}