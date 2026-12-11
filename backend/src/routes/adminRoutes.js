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
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = Router();

// Every route below this line requires a valid JWT AND a live admin account.
router.use(requireAuth, requireAdmin);

router.get("/stats", getStats);

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.post("/change-password", changePassword);

router.get("/products", listProducts);
router.get("/products/:id", getProduct);
router.post("/products", upload.single("image"), createProduct);
router.put("/products/:id", upload.single("image"), updateProduct);
router.patch("/products/:id/availability", updateAvailability);
router.patch("/products/:id/visibility", updateVisibility);
router.delete("/products/:id", deleteProduct);

router.get("/orders", listOrders);
router.get("/orders/:id", getOrder);
router.patch("/orders/:id/status", updateOrderStatus);

router.get("/reports/sales", salesReport);

export default router;
