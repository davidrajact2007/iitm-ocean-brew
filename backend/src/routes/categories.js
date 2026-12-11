import { Router } from "express";
import { pool } from "../config/database.js";
import { asyncHandler } from "../utils/helpers.js";

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, slug, description, display_order FROM categories WHERE is_active = 1 ORDER BY display_order, name"
  );
  res.json({ categories: rows });
}));

export default router;
