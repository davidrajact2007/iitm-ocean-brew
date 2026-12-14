import { Router } from "express";
import {
  changePassword,
  createProduct,
  deleteProduct,
  getOrder,
  getProduct,
  getProfile,
  getStats,
  listOrders,
  listProducts,
  salesReport,
  updateAvailability,
  updateOrderStatus,
  updateProduct,
  updateProfile,
  updateVisibility,
} from "../controllers/adminController.js";

import {
  listCategories,
  createCategory,
  updateCategory,
  updateCategoryStatus,
} from "../controllers/adminCategoryController.js";

import { requireAuth } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = Router();

// Admin authentication and authorization
router.use(requireAuth, requireAdmin);

// Dashboard
router.get("/stats", getStats);

// Admin profile and password
router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.post("/change-password", changePassword);

// Product management
router.get("/products", listProducts);
router.get("/products/:id", getProduct);
router.post("/products", upload.single("image"), createProduct);
router.put("/products/:id", upload.single("image"), updateProduct);
router.patch("/products/:id/availability", updateAvailability);
router.patch("/products/:id/visibility", updateVisibility);
router.delete("/products/:id", deleteProduct);

// Category management
router.get("/categories", listCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.patch("/categories/:id/status", updateCategoryStatus);

// Order management
router.get("/orders", listOrders);
router.get("/orders/:id", getOrder);
router.patch("/orders/:id/status", updateOrderStatus);

// Sales reports
router.get("/reports/sales", salesReport);

export default router;
