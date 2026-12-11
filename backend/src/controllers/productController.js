import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";

export const listProducts = asyncHandler(async (req, res) => {
  const { category, search, available, sort } = req.query;
  const where = ["p.is_visible = 1"];
  const params = [];

  if (category && category !== "all") {
    where.push("c.slug = ?");
    params.push(String(category));
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    where.push("(p.name LIKE ? OR p.description LIKE ?)");
    params.push(term, term);
  }

  if (available === "true") where.push("p.is_available = 1");
  if (available === "false") where.push("p.is_available = 0");

  let orderBy = "p.created_at DESC";
  if (sort === "price_asc") orderBy = "p.price_paise ASC";
  if (sort === "price_desc") orderBy = "p.price_paise DESC";
  if (sort === "name") orderBy = "p.name ASC";
  if (sort === "oldest") orderBy = "p.created_at ASC";

  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.slug, p.description, p.price_paise, p.image_url,
            p.is_available, p.stock_note, p.created_at,
            c.name AS category_name, c.slug AS category_slug, c.id AS category_id
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE ${where.join(" AND ")}
     ORDER BY ${orderBy}`,
    params
  );

  res.json({ products: rows });
});

export const getProduct = asyncHandler(async (req, res) => {
  const identifier = String(req.params.identifier || "").trim();
  if (!identifier) throw httpError(400, "Product identifier is required");

  const byId = /^\d+$/.test(identifier);
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.id AS category_id
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE ${byId ? "p.id = ?" : "p.slug = ?"} AND p.is_visible = 1
     LIMIT 1`,
    [identifier]
  );

  if (!rows[0]) throw httpError(404, "Product not found");
  res.json({ product: rows[0] });
});
