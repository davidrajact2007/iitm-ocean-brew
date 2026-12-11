import { Router } from "express";
import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";
import { requireAuth, requireCustomer } from "../middleware/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireCustomer);

async function getCart(userId) {
  const [items] = await pool.query(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.name, p.slug, p.price_paise, p.image_url, p.is_available, p.is_visible,
            (p.price_paise * ci.quantity) AS line_total_paise
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = ?
     ORDER BY ci.created_at DESC`,
    [userId]
  );

  const subtotal_paise = items.reduce((sum, item) => sum + Number(item.line_total_paise), 0);
  return {
    items,
    subtotal_paise,
    total_paise: subtotal_paise,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

async function addItem(userId, productId, quantity) {
  const [products] = await pool.query(
    "SELECT id, is_available, is_visible, name FROM products WHERE id = ? LIMIT 1",
    [productId]
  );
  const product = products[0];
  if (!product || !product.is_visible) throw httpError(404, "Product not found");
  if (!product.is_available) throw httpError(400, `${product.name} is currently out of stock`);

  const [existing] = await pool.query(
    "SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? LIMIT 1",
    [userId, productId]
  );

  if (existing[0]) {
    const nextQty = Math.min(20, Number(existing[0].quantity) + quantity);
    await pool.query("UPDATE cart_items SET quantity = ? WHERE id = ?", [nextQty, existing[0].id]);
  } else {
    await pool.query(
      "INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)",
      [userId, productId, quantity]
    );
  }
}

router.get("/", asyncHandler(async (req, res) => {
  res.json(await getCart(req.user.id));
}));

router.post("/", asyncHandler(async (req, res) => {
  const productId = Number(req.body?.product_id);
  const quantity = Math.max(1, Math.min(20, Number(req.body?.quantity) || 1));

  if (!Number.isInteger(productId) || productId < 1) {
    throw httpError(400, "A valid product_id is required");
  }

  await addItem(req.user.id, productId, quantity);
  res.status(201).json(await getCart(req.user.id));
}));

/**
 * Merge a guest (localStorage) cart into the logged-in customer's server cart.
 * Prices still come from MySQL when the cart is read or checked out.
 */
router.post("/merge", asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];

  for (const item of items) {
    const productId = Number(item?.product_id);
    const quantity = Math.max(1, Math.min(20, Number(item?.quantity) || 1));
    if (!Number.isInteger(productId) || productId < 1) continue;
    // Skip unavailable products instead of failing the whole merge.
    await addItem(req.user.id, productId, quantity).catch(() => {});
  }

  res.json(await getCart(req.user.id));
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const quantity = Number(req.body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    throw httpError(400, "Quantity must be between 1 and 20");
  }

  const [rows] = await pool.query(
    "SELECT id FROM cart_items WHERE id = ? AND user_id = ? LIMIT 1",
    [req.params.id, req.user.id]
  );
  if (!rows[0]) throw httpError(404, "Cart item not found");

  await pool.query("UPDATE cart_items SET quantity = ? WHERE id = ?", [quantity, req.params.id]);
  res.json(await getCart(req.user.id));
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await pool.query("DELETE FROM cart_items WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  res.json(await getCart(req.user.id));
}));

router.delete("/", asyncHandler(async (req, res) => {
  await pool.query("DELETE FROM cart_items WHERE user_id = ?", [req.user.id]);
  res.json(await getCart(req.user.id));
}));

export default router;
