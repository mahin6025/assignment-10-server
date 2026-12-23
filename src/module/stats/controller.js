import { getDB } from "../../config/db.js";

// ===================== ADMIN STATS =====================
export async function getAdminStats(req, res) {
  try {
    const db = getDB();

    const [
      totalUsers,
      totalSellers,
      pendingSellers,
      totalListings,
      activeListings,
      pendingListings,
      soldListings,
      totalOrders,
      revenueAgg,
      recentOrders,
      monthlyOrders,
      monthlyListings,
    ] = await Promise.all([
      db.collection("user").countDocuments(),
      db.collection("user").countDocuments({ role: "seller" }),
      db.collection("user").countDocuments({
        $or: [
          { role: "seller", approvalStatus: "pending" },
          { sellerApplicationStatus: "pending" },
        ],
      }),
      // Soft-deleted বাদে মোট লিস্টিং
      db.collection("products").countDocuments({ status: { $ne: "deleted" } }),
      // Approved + পুরোনো Active
      db.collection("products").countDocuments({
        status: { $in: ["approved", "active"] },
      }),
      db.collection("products").countDocuments({ status: "pending" }),
      db.collection("products").countDocuments({ status: "sold" }),
      db.collection("orders").countDocuments(),
      db
        .collection("orders")
        .aggregate([
          { $match: { paymentStatus: "paid" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      db.collection("orders").find().sort({ createdAt: -1 }).limit(5).toArray(),
      db
        .collection("orders")
        .aggregate([
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              count: { $sum: 1 },
              revenue: {
                $sum: {
                  $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
                },
              },
            },
          },
          { $sort: { _id: 1 } },
          { $limit: 12 },
        ])
        .toArray(),
      db
        .collection("products")
        .aggregate([
          { $match: { status: { $ne: "deleted" } } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $limit: 12 },
        ])
        .toArray(),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalSellers,
        pendingSellers,
        totalListings,
        activeListings,
        pendingListings,
        soldListings,
        totalOrders,
        totalRevenue,
        recentOrders,
        monthlyOrders,
        monthlyListings,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to compute stats",
      error: error.message,
    });
  }
}

// ===================== SELLER STATS =====================
export async function getSellerStats(req, res) {
  try {
    const db = getDB();
    const sellerId = String(req.user.sub || req.user.id || "");

    const [
      totalListings,
      activeListings,
      pendingListings,
      soldListings,
      totalOrders,
      pendingShipments,
      revenueAgg,
      recentOrders,
    ] = await Promise.all([
      // Soft-deleted বাদে Seller-এর মোট লিস্টিং
      db.collection("products").countDocuments({
        sellerId,
        status: { $ne: "deleted" },
      }),
      // Approved + পুরোনো Active
      db.collection("products").countDocuments({
        sellerId,
        status: { $in: ["approved", "active"] },
      }),
      db.collection("products").countDocuments({ sellerId, status: "pending" }),
      db.collection("products").countDocuments({ sellerId, status: "sold" }),
      db.collection("orders").countDocuments({ sellerId }),
      db
        .collection("orders")
        .countDocuments({ sellerId, orderStatus: "placed" }),
      db
        .collection("orders")
        .aggregate([
          { $match: { sellerId, paymentStatus: "paid" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      db
        .collection("orders")
        .find({ sellerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray(),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    return res.status(200).json({
      success: true,
      data: {
        totalListings,
        activeListings,
        pendingListings,
        soldListings,
        totalOrders,
        pendingShipments,
        totalRevenue,
        recentOrders,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to compute seller stats",
      error: error.message,
    });
  }
}