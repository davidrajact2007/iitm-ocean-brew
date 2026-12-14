
import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";

function clean(value, field, max, required = false) {
  const text = String(value ?? "").trim();

  if (required && !text) {
    throw httpError(400, `${field} is required`);
  }

  if (text.length > max) {
    throw httpError(400, `${field} must be ${max} characters or fewer`);
  }

  return text;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 100);
}

function getDisplayOrder(value, fallback = 0) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const number = Number(value);

  if (!Number.isInteger(number) || number < 0 || number > 100000) {
    throw httpError(400, "Display order must be a valid positive number");
  }

  return number;
}

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories] = await pool.query(
    `SELECT id, name, slug, description, is_active, display_order, created_at
     FROM categories
     ORDER BY display_order, name`
  );

  res.json({ categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const name = clean(req.body?.name, "Category name", 80, true);
  const description = clean(req.body?.description, "Description", 255);
  const displayOrder = getDisplayOrder(req.body?.display_order);
  const slug = slugify(name);

  if (!slug) {
    throw httpError(400, "Please enter a valid category name");
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO categories
       (name, slug, description, display_order, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [name, slug, description || null, displayOrder]
    );

    const [rows] = await pool.query(
      "SELECT * FROM categories WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json({
      message: "Category created successfully",
      category: rows[0],
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw httpError(409, "A category with this name already exists");
    }
    throw error;
  }
});

export const updateCategory = asyncHandler(async (req, res) => {
  const [existingRows] = await pool.query(
    "SELECT * FROM categories WHERE id = ? LIMIT 1",
    [req.params.id]
  );

  const existing = existingRows[0];

  if (!existing) {
    throw httpError(404, "Category not found");
  }

  const name = req.body?.name !== undefined
    ? clean(req.body.name, "Category name", 80, true)
    : existing.name;

  const description = req.body?.description !== undefined
    ? clean(req.body.description, "Description", 255)
    : existing.description;

  const displayOrder = getDisplayOrder(
    req.body?.display_order,
    Number(existing.display_order)
  );

  const slug = slugify(name);

  if (!slug) {
    throw httpError(400, "Please enter a valid category name");
  }

  try {
    await pool.query(
      `UPDATE categories
       SET name = ?, slug = ?, description = ?, display_order = ?
       WHERE id = ?`,
      [name, slug, description || null, displayOrder, req.params.id]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw httpError(409, "A category with this name already exists");
    }
    throw error;
  }

  const [rows] = await pool.query(
    "SELECT * FROM categories WHERE id = ?",
    [req.params.id]
  );

  res.json({
    message: "Category updated successfully",
    category: rows[0],
  });
});

export const updateCategoryStatus = asyncHandler(async (req, res) => {
  const value = req.body?.is_active;

  if (![true, false, 1, 0, "1", "0"].includes(value)) {
    throw httpError(400, "is_active must be true or false");
  }

  const [existing] = await pool.query(
    "SELECT id FROM categories WHERE id = ? LIMIT 1",
    [req.params.id]
  );

  if (!existing.length) {
    throw httpError(404, "Category not found");
  }

  const isActive = value === true || value === 1 || value === "1" ? 1 : 0;

  await pool.query(
    "UPDATE categories SET is_active = ? WHERE id = ?",
    [isActive, req.params.id]
  );

  res.json({
    message: isActive
      ? "Category activated successfully"
      : "Category deactivated successfully",
    is_active: isActive,
  });
});
