import { Router } from "express";
import { adminBootstrapStatus, adminLogin, bootstrapAdmin, login, me, register } from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/admin/bootstrap-status", adminBootstrapStatus);
router.post("/admin/bootstrap", bootstrapAdmin);
router.post("/admin/login", adminLogin);
router.get("/me", requireAuth, me);
router.get("/verify", requireAuth, me);

export default router;
