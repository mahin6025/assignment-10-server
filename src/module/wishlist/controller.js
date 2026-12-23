import { getWishlistByUserFromDB } from "./model.js";

export async function getMyWishlist(req, res) {
  try {
    const userId = req.user.sub || req.user.id;
    const wishlist = await getWishlistByUserFromDB(userId);
    return res.status(200).json({
      success: true,
      data: wishlist || { userId, listingIds: [] },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load wishlist", error: error.message });
  }
}