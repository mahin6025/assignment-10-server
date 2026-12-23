import { getDB } from "../../config/db.js";

function wishlistCollection() {
  return getDB().collection("wishlists");
}

export function getWishlistByUserFromDB(userId) {
  return wishlistCollection().findOne({ userId });
}