import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categories.js";
import cartRoutes from "./routes/cart.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/payments.js";
import chatbotRoutes from "./routes/chatbotRoutes.js";
import { pingDb } from "./config/database.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);

app.use(cors({
  origin(origin, callback) {
    // Allow tools/curl with no Origin and the configured frontend origin(s).
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: false,
}));

// Raw body is required for Razorpay webhook signature verification.
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Uploaded product images are served read-only from the backend's own folder.
app.use("/uploads", express.static(path.join(__dirname, "../uploads"), {
  maxAge: "1d",
  fallthrough: false,
}));

app.get("/api/health", async (_req, res) => {
  try {
    const db = await pingDb();
    res.json({ ok: true, db, name: "IITM Ocean Brew API" });
  } catch {
    res.status(503).json({ ok: false, db: false, name: "IITM Ocean Brew API" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/chatbot", chatbotRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  // 4xx responses are normal (validation, 401/403); only log real failures.
  if ((err.status || 500) >= 500) console.error(err);

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "Image is too large. Maximum size is 5 MB." });
  }
  if (err?.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({ message: "Unexpected file field. Upload one image in the 'image' field." });
  }
  if (err?.message === "Only JPG, PNG, WEBP or GIF images are allowed") {
    return res.status(400).json({ message: err.message });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Origin not allowed by CORS" });
  }

  const status = err.status || 500;
  const message = status >= 500 ? "Internal server error" : err.message;
  res.status(status).json({ message });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  console.log(`IITM Ocean Brew API running on http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/api/health`);
});
