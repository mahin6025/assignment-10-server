import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function categoryCollection() {
  return getDB().collection("categories");
}

export function getAllCategoriesFromDB() {
  return categoryCollection().find().sort({ createdAt: -1 }).toArray();
}

export function getCategoryByIdFromDB(id) {
  return categoryCollection().findOne({ _id: new ObjectId(id) });
}

export function createCategoryInDB(data) {
  return categoryCollection().insertOne(data);
}

export function updateCategoryInDB(id, data) {
  return categoryCollection().updateOne(
    { _id: new ObjectId(id) },
    { $set: { ...data, updatedAt: new Date() } }
  );
}

export function deleteCategoryFromDB(id) {
  return categoryCollection().deleteOne({ _id: new ObjectId(id) });
}

export function countListingsInCategoryFromDB(name) {
  return getDB().collection("products").countDocuments({
    category: { $regex: `^${name}$`, $options: "i" },
  });
}