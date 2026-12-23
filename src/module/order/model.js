import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function orderCollection() {
  return getDB().collection("orders");
}

export function createOrderInDB(data) {
  return orderCollection().insertOne(data);
}

export function getOrdersByBuyerFromDB(buyerId) {
  return orderCollection().find({ buyerId }).sort({ createdAt: -1 }).toArray();
}

export function getOrderByIdFromDB(id) {
  return orderCollection().findOne({ _id: new ObjectId(id) });
}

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