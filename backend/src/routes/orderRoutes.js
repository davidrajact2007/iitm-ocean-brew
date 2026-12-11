import { Router } from "express";
import { createOrder, getMyOrder, listMyOrders } from "../controllers/orderController.js";
import { requireAuth, requireCustomer } from "../middleware/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireCustomer);

router.post("/", createOrder);
router.get("/", listMyOrders);
router.get("/:id", getMyOrder);

export default router;
