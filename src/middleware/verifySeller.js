export function verifySeller(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: "Please log in first" });
  }

  // Seller অথবা Admin — দুজনেই প্রোডাক্ট ম্যানেজ করতে পারবে
  const hasSellerRole =
    req.user.role === "seller" || req.user.role === "admin";

  if (!hasSellerRole) {
    return res.status(403).json({
      message: "Seller access is required",
    });
  }

  // Seller হলে অবশ্যই Admin-approved হতে হবে (Admin-এর ক্ষেত্রে চেক লাগবে না)
  if (req.user.role === "sell" && req.user.approvalStatus !== "approved") {
    return res.status(403).json({
      message: "Your seller account is pending admin approval",
    });
  }

  next();
}