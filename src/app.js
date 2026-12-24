import express from "express";
import cors from "cors";
import { databaseMiddleware } from "./middleware/databaseMiddleware.js";
import productRoutes from "./module/product/route.js";
import userRoutes from "./module/user/route.js";
import orderRoutes from "./module/order/route.js";
import reviewRoutes from "./module/review/route.js";
import wishlistRoutes from "./module/wishlist/route.js";
import categoryRoutes from "./module/category/route.js";
import statsRoutes from "./module/stats/route.js";
import transactionRoutes from "./module/transaction/route.js";

const app = express();

// ✅ Allowlist: localhost + Vercel Frontend (env + hardcoded fallback)
const normalizeOrigin = (url) => (url ? url.trim().replace(/\/+$/, "") : "");

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://assignment-10-client-psi.vercel.app",
  normalizeOrigin(process.env.CLIENT_URL),
].filter(Boolean);

// ✅ CORS Configuration — সবার আগে, একবারই
app.use(
  cors({
    origin: function (origin, callback) {
      // Postman/curl বা same-origin রিকোয়েস্টে origin থাকে না
      if (!origin) return callback(null, true);

      const cleanOrigin = origin.trim().replace(/\/+$/, "");

      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("Hello World from PH. Modular Server");
});

app.use(databaseMiddleware);

app.use("/products", productRoutes);
app.use("/users", userRoutes);
app.use("/orders", orderRoutes);
app.use("/reviews", reviewRoutes);
app.use("/wishlists", wishlistRoutes);
app.use("/categories", categoryRoutes);
app.use("/stats", statsRoutes);
app.use("/transactions", transactionRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (err.message?.startsWith("Not allowed by CORS")) {
    return res.status(403).json({ message: err.message });
  }

  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

export default app;