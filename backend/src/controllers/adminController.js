import bcrypt from "bcryptjs";
import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";
import { signToken } from "../utils/jwt.js";
import { EMAIL_RE, normalizeEmail, validatePassword } from "../utils/validation.js";
import {
  deleteStoredImage,
  safeUnlinkUpload,
  storeImage,
  validateImageFile,
} from "../middleware/uploadMiddleware.js";

const ORDER_STATUSES = ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"];

function toBooleanInt(value, fallback = 1) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value ? 1 : 0;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "on", "yes", "available"].includes(normalized)) return 1;
  if (["false", "0", "off", "no", "out_of_stock", "out-of-stock", "unavailable"].includes(normalized)) return 0;
  throw httpError(400, "Availability must be AVAILABLE or OUT OF STOCK");
}

function parsePricePaise(body, fallback = null) {
  const { price_paise, price_rupees } = body || {};

  if (price_paise !== undefined && price_paise !== null && price_paise !== "") {
    const raw = String(price_paise).trim();
    if (!/^\d+$/.test(raw)) throw httpError(400, "Price must be a whole number of paise");
    const paise = Number(raw);
    if (!Number.isSafeInteger(paise)) throw httpError(400, "Invalid price");
    if (paise < 1 || paise > 10_000_000) {
      throw httpError(400, "Price must be between ₹0.01 and ₹1,00,000");
    }
    return paise;
  }

  if (price_rupees !== undefined && price_rupees !== null && price_rupees !== "") {
    const raw = String(price_rupees).trim();
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(raw)) {
      throw httpError(400, "Enter a valid price in ₹ with at most 2 decimal places");
    }
    const paise = Math.round(Number(raw) * 100);
    if (paise < 1 || paise > 10_000_000) {
      throw httpError(400, "Price must be between ₹0.01 and ₹1,00,000");
    }
    return paise;
  }

  if (fallback !== null) return fallback;
  throw httpError(400, "Price is required");
}

function cleanText(value, { field, min = 0, max = 255, required = false }) {
  const text = String(value ?? "").trim();
  if (required && !text) throw httpError(400, `${field} is required`);
  if (text && text.length < min) throw httpError(400, `${field} is too short`);
  if (text.length > max) throw httpError(400, `${field} must be ${max} characters or fewer`);
  return text;
}

function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 100);
}

async function categoryExists(id) {
  const [rows] = await pool.query("SELECT id FROM categories WHERE id = ? LIMIT 1", [id]);
  return Boolean(rows[0]);
}

async function logoSafeCleanup(file) {
  safeUnlinkUpload(file);
}

export const getStats = asyncHandler(async (_req, res) => {
  const [[productStats]] = await pool.query(
    `SELECT COUNT(*) AS total_products,
            COALESCE(SUM(is_available = 1 AND is_visible = 1), 0) AS available_products,
            COALESCE(SUM(is_available = 0 AND is_visible = 1), 0) AS out_of_stock_products,
            COALESCE(SUM(is_visible = 0), 0) AS hidden_products
     FROM products`
  );

  const [[orderStats]] = await pool.query(
    `SELECT COUNT(*) AS total_orders,
            COALESCE(SUM(status = 'PLACED'), 0) AS pending_orders,
            COALESCE(SUM(status IN ('ACCEPTED','PREPARING','READY')), 0) AS active_orders,
            COALESCE(SUM(status = 'COMPLETED'), 0) AS completed_orders,
            COALESCE(SUM(status = 'CANCELLED'), 0) AS cancelled_orders
     FROM orders`
  );

  const [[revenueStats]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN status <> 'CANCELLED' AND payment_status = 'PAID'
                         THEN total_paise ELSE 0 END), 0) AS collected_revenue_paise,
       COALESCE(SUM(CASE WHEN status <> 'CANCELLED'
                         THEN total_paise ELSE 0 END), 0) AS order_value_paise,
       COALESCE(SUM(CASE WHEN status = 'PLACED' AND payment_status = 'PENDING'
                         THEN total_paise ELSE 0 END), 0) AS pending_payment_paise
     FROM orders`
  );

  const [[today]] = await pool.query(
    `SELECT COUNT(*) AS total_orders,
            COALESCE(SUM(status = 'PLACED'), 0) AS pending_orders,
            COALESCE(SUM(status = 'COMPLETED'), 0) AS completed_orders,
            COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN total_paise ELSE 0 END), 0) AS revenue_paise
     FROM orders
     WHERE DATE(created_at) = CURDATE()`
  );

  const [recentOrders] = await pool.query(
    `SELECT o.id, o.order_number, o.status, o.payment_method, o.payment_status,
            o.total_paise, o.created_at, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id
     ORDER BY o.created_at DESC
     LIMIT 8`
  );

  const [last7Days] = await pool.query(
    `SELECT DATE(created_at) AS day,
            COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN payment_status = 'PAID' AND status <> 'CANCELLED'
                              THEN total_paise ELSE 0 END), 0) AS revenue_paise
     FROM orders
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(created_at)
     ORDER BY day ASC`
  );

  const [topProducts] = await pool.query(
    `SELECT oi.product_name, SUM(oi.quantity) AS qty_sold,
            SUM(oi.line_total_paise) AS revenue_paise
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.status <> 'CANCELLED'
     GROUP BY oi.product_id, oi.product_name
     ORDER BY qty_sold DESC
     LIMIT 5`
  );

  res.json({
    products: {
      total_products: Number(productStats.total_products || 0),
      available_products: Number(productStats.available_products || 0),
      out_of_stock_products: Number(productStats.out_of_stock_products || 0),
      hidden_products: Number(productStats.hidden_products || 0),
    },
    orders: {
      total_orders: Number(orderStats.total_orders || 0),
      pending_orders: Number(orderStats.pending_orders || 0),
      active_orders: Number(orderStats.active_orders || 0),
      completed_orders: Number(orderStats.completed_orders || 0),
      cancelled_orders: Number(orderStats.cancelled_orders || 0),
    },
    revenue: {
      total_revenue_paise: Number(revenueStats.collected_revenue_paise || 0),
      order_value_paise: Number(revenueStats.order_value_paise || 0),
      pending_payment_paise: Number(revenueStats.pending_payment_paise || 0),
    },
    today: {
      total_orders: Number(today.total_orders || 0),
      pending_orders: Number(today.pending_orders || 0),
      completed_orders: Number(today.completed_orders || 0),
      revenue_paise: Number(today.revenue_paise || 0),
    },
    last_7_days: last7Days,
    recent_orders: recentOrders,
    top_products: topProducts,
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, email, role, created_at, last_login_at, token_version
     FROM admins WHERE id = ? LIMIT 1`,
    [req.admin.id]
  );
  const profile = rows[0];
  if (!profile) throw httpError(404, "Admin account not found");

  res.json({
    profile: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: "admin",
      admin_role: profile.role,
      status: "active",
      created_at: profile.created_at,
      last_login_at: profile.last_login_at,
    },
    session: {
      auth_type: "Bearer JWT",
      issued_at: req.user.iat ? new Date(req.user.iat * 1000).toISOString() : null,
      expires_at: req.user.exp ? new Date(req.user.exp * 1000).toISOString() : null,
      token_version: Number(profile.token_version || 0),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const name = cleanText(req.body?.name, {
    field: "Admin name",
    min: 2,
    max: 100,
    required: true,
  });
  const email = normalizeEmail(req.body?.email);

  if (!EMAIL_RE.test(email)) {
    throw httpError(400, "Please enter a valid admin email address");
  }

  if (email !== req.admin.email) {
    const currentPassword = String(req.body?.current_password || "");
    if (!currentPassword) {
      throw httpError(400, "Enter your current password to change the admin email");
    }

    const [rows] = await pool.query(
      "SELECT password_hash FROM admins WHERE id = ? LIMIT 1",
      [req.admin.id]
    );
    if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      throw httpError(400, "Current password is incorrect");
    }

    const [adminTaken] = await pool.query(
      "SELECT id FROM admins WHERE email = ? AND id <> ? LIMIT 1",
      [email, req.admin.id]
    );
    if (adminTaken.length) throw httpError(409, "Another admin already uses this email");

    const [customerTaken] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (customerTaken.length) {
      throw httpError(409, "This email already belongs to a customer account");
    }
  }

  await pool.query("UPDATE admins SET name = ?, email = ? WHERE id = ?", [
    name,
    email,
    req.admin.id,
  ]);

  const [rows] = await pool.query(
    `SELECT id, name, email, role, created_at, last_login_at
     FROM admins WHERE id = ? LIMIT 1`,
    [req.admin.id]
  );

  res.json({
    message: "Admin profile updated",
    profile: {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      role: "admin",
      admin_role: rows[0].role,
      status: "active",
      created_at: rows[0].created_at,
      last_login_at: rows[0].last_login_at,
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body?.current_password || "");
  const newPassword = req.body?.new_password;

  if (!currentPassword) throw httpError(400, "Current password is required");
  validatePassword(newPassword);

  const [rows] = await pool.query(
    "SELECT password_hash, token_version FROM admins WHERE id = ? LIMIT 1",
    [req.admin.id]
  );
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(currentPassword, admin.password_hash))) {
    throw httpError(400, "Current password is incorrect");
  }
  if (await bcrypt.compare(String(newPassword), admin.password_hash)) {
    throw httpError(400, "New password must be different from the current password");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const nextVersion = Number(admin.token_version || 0) + 1;

  await pool.query(
    "UPDATE admins SET password_hash = ?, token_version = ? WHERE id = ?",
    [passwordHash, nextVersion, req.admin.id]
  );

  // Every older admin token now fails the token_version check in requireAdmin.
  // Return a fresh token so the current tab stays signed in.
  res.json({
    message: "Password changed. Other admin sessions have been signed out.",
    token: signToken({ id: req.admin.id, role: "admin", v: nextVersion }),
  });
});

export const listProducts = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     ORDER BY p.created_at DESC, p.id DESC`
  );
  res.json({ products: rows });
});

export const getProduct = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? LIMIT 1`,
    [req.params.id]
  );
  if (!rows[0]) throw httpError(404, "Product not found");
  res.json({ product: rows[0] });
});

export const createProduct = asyncHandler(async (req, res) => {
  const file = req.file;
  let stored = { image_url: null, image_public_id: null };

  try {
    const name = cleanText(req.body?.name, { field: "Product name", min: 2, max: 120, required: true });
    const description = cleanText(req.body?.description, { field: "Description", min: 10, max: 2000, required: true });
    const categoryId = Number(req.body?.category_id);
    const pricePaise = parsePricePaise(req.body);
    const isAvailable = toBooleanInt(req.body?.is_available, 1);
    const isVisible = toBooleanInt(req.body?.is_visible, 1);
    const stockNote = cleanText(req.body?.stock_note, { field: "Stock note", max: 100 });

    if (!Number.isInteger(categoryId) || categoryId < 1) {
      throw httpError(400, "Please select a valid category");
    }
    if (!(await categoryExists(categoryId))) {
      throw httpError(400, "Selected category does not exist");
    }
    if (!file) throw httpError(400, "Product image is required. Upload a JPG, PNG, WEBP or GIF.");
    await validateImageFile(file);
    stored = await storeImage(file);

    const slug = `${slugify(name)}-${Date.now().toString(36).slice(-5)}`;

    const [result] = await pool.query(
      `INSERT INTO products
         (category_id, name, slug, description, price_paise, image_url, image_public_id,
          is_available, is_visible, stock_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId,
        name,
        slug,
        description,
        pricePaise,
        stored.image_url,
        stored.image_public_id,
        isAvailable,
        isVisible,
        stockNote || null,
      ]
    );

    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [result.insertId]
    );

    res.status(201).json({ message: "Product added successfully", product: rows[0] });
  } catch (error) {
    await logoSafeCleanup(file);
    if (stored.image_public_id) await deleteStoredImage(stored.image_public_id);
    throw error;
  }
});

export const updateProduct = asyncHandler(async (req, res) => {
  const file = req.file;
  let stored = null;

  try {
    const [existingRows] = await pool.query("SELECT * FROM products WHERE id = ? LIMIT 1", [req.params.id]);
    const existing = existingRows[0];
    if (!existing) throw httpError(404, "Product not found");

    const name = req.body?.name !== undefined
      ? cleanText(req.body.name, { field: "Product name", min: 2, max: 120, required: true })
      : existing.name;

    const description = req.body?.description !== undefined
      ? cleanText(req.body.description, { field: "Description", min: 10, max: 2000, required: true })
      : existing.description;

    const categoryId = req.body?.category_id !== undefined && req.body.category_id !== ""
      ? Number(req.body.category_id)
      : existing.category_id;

    if (!Number.isInteger(categoryId) || categoryId < 1 || !(await categoryExists(categoryId))) {
      throw httpError(400, "Please select a valid category");
    }

    const pricePaise = parsePricePaise(req.body, existing.price_paise);
    const isAvailable = toBooleanInt(req.body?.is_available, existing.is_available);
    const isVisible = toBooleanInt(req.body?.is_visible, existing.is_visible);
    const stockNote = req.body?.stock_note !== undefined
      ? cleanText(req.body.stock_note, { field: "Stock note", max: 100 })
      : existing.stock_note;

    let imageUrl = existing.image_url;
    let imagePublicId = existing.image_public_id;

    if (file) {
      await validateImageFile(file);
      stored = await storeImage(file);
      imageUrl = stored.image_url;
      imagePublicId = stored.image_public_id;
    }

    await pool.query(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, price_paise = ?,
           image_url = ?, image_public_id = ?, is_available = ?, is_visible = ?, stock_note = ?
       WHERE id = ?`,
      [
        categoryId,
        name,
        description || null,
        pricePaise,
        imageUrl,
        imagePublicId,
        isAvailable,
        isVisible,
        stockNote || null,
        req.params.id,
      ]
    );

    // Delete the old uploaded image only after the database update succeeds.
    if (file && existing.image_public_id) {
      await deleteStoredImage(existing.image_public_id);
    }

    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [req.params.id]
    );

    res.json({ message: "Product updated successfully", product: rows[0] });
  } catch (error) {
    await logoSafeCleanup(file);
    if (stored?.image_public_id) await deleteStoredImage(stored.image_public_id);
    throw error;
  }
});

export const updateAvailability = asyncHandler(async (req, res) => {
  if (req.body?.is_available === undefined) throw httpError(400, "is_available is required");
  const value = toBooleanInt(req.body.is_available);

  const [result] = await pool.query(
    "UPDATE products SET is_available = ? WHERE id = ?",
    [value, req.params.id]
  );
  if (result.affectedRows === 0) throw httpError(404, "Product not found");

  const [rows] = await pool.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [req.params.id]
  );
  res.json({ message: value ? "Product marked available" : "Product marked out of stock", product: rows[0] });
});

export const updateVisibility = asyncHandler(async (req, res) => {
  if (req.body?.is_visible === undefined) throw httpError(400, "is_visible is required");
  const value = toBooleanInt(req.body.is_visible);

  const [result] = await pool.query(
    "UPDATE products SET is_visible = ? WHERE id = ?",
    [value, req.params.id]
  );
  if (result.affectedRows === 0) throw httpError(404, "Product not found");

  res.json({ message: value ? "Product shown on menu" : "Product hidden from menu" });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM products WHERE id = ? LIMIT 1", [req.params.id]);
  const product = rows[0];
  if (!product) throw httpError(404, "Product not found");

  // Preserve order history. If the product was ever ordered, hide it instead.
  const [refs] = await pool.query(
    "SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?",
    [req.params.id]
  );

  if (Number(refs[0].count) > 0) {
    await pool.query(
      "UPDATE products SET is_visible = 0, is_available = 0 WHERE id = ?",
      [req.params.id]
    );
    return res.json({
      message: "This product has order history, so it was hidden from the menu instead of being deleted.",
      hidden: true,
    });
  }

  await pool.query("DELETE FROM cart_items WHERE product_id = ?", [req.params.id]);
  await pool.query("DELETE FROM products WHERE id = ?", [req.params.id]);
  await deleteStoredImage(product.image_public_id);

  res.json({ message: "Product deleted successfully" });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const where = [];
  const params = [];

  if (status) {
    if (!ORDER_STATUSES.includes(status)) throw httpError(400, "Invalid order status filter");
    where.push("o.status = ?");
    params.push(status);
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    where.push("(o.order_number LIKE ? OR u.name LIKE ? OR u.email LIKE ?)");
    params.push(term, term, term);
  }

  const [orders] = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
     FROM orders o JOIN users u ON u.id = o.user_id
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT 300`,
    params
  );

  res.json({ orders });
});

export const getOrder = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
     FROM orders o JOIN users u ON u.id = o.user_id
     WHERE o.id = ? LIMIT 1`,
    [req.params.id]
  );
  if (!rows[0]) throw httpError(404, "Order not found");

  const [items] = await pool.query(
    `SELECT oi.*, p.image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    [req.params.id]
  );
  const [payments] = await pool.query(
    "SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC",
    [req.params.id]
  );

  res.json({ order: { ...rows[0], items, payments } });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, cancel_reason } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) throw httpError(400, "Invalid order status");

  const [rows] = await pool.query("SELECT * FROM orders WHERE id = ? LIMIT 1", [req.params.id]);
  const order = rows[0];
  if (!order) throw httpError(404, "Order not found");
  if (["COMPLETED", "CANCELLED"].includes(order.status)) {
    throw httpError(400, `A ${order.status.toLowerCase()} order cannot be changed`);
  }

  const reason = cancel_reason
    ? cleanText(cancel_reason, { field: "Cancellation reason", max: 255 })
    : order.cancel_reason;

  await pool.query(
    "UPDATE orders SET status = ?, cancel_reason = ? WHERE id = ?",
    [status, reason || null, order.id]
  );

  if (status === "COMPLETED" && order.payment_method === "CASH" && order.payment_status !== "PAID") {
    await pool.query("UPDATE orders SET payment_status = 'PAID' WHERE id = ?", [order.id]);
    await pool.query(
      "UPDATE payments SET status = 'CAPTURED', paid_at = NOW() WHERE order_id = ? AND method = 'CASH'",
      [order.id]
    );
  }

  if (status === "CANCELLED" && order.payment_status === "PAID") {
    // A real gateway refund must be completed in the Razorpay dashboard.
    // We record the intent so the shop owner knows a refund is due.
    await pool.query("UPDATE orders SET payment_status = 'REFUNDED' WHERE id = ?", [order.id]);
  }

  const [updated] = await pool.query("SELECT * FROM orders WHERE id = ?", [order.id]);
  res.json({ message: `Order marked ${status.toLowerCase()}`, order: updated[0] });
});

export const salesReport = asyncHandler(async (req, res) => {
  const { period = "daily" } = req.query;
  if (!["daily", "weekly", "monthly"].includes(period)) {
    throw httpError(400, "Period must be daily, weekly or monthly");
  }

  let groupExpr = "DATE(created_at)";
  let labelExpr = "DATE(created_at)";
  if (period === "weekly") {
    groupExpr = "YEARWEEK(created_at, 1)";
    labelExpr = "MIN(DATE(created_at))";
  }
  if (period === "monthly") {
    groupExpr = "DATE_FORMAT(created_at, '%Y-%m')";
    labelExpr = "DATE_FORMAT(created_at, '%Y-%m')";
  }

  const [sales] = await pool.query(
    `SELECT ${labelExpr} AS period_label,
            COUNT(*) AS total_orders,
            COALESCE(SUM(CASE WHEN status <> 'CANCELLED' THEN total_paise ELSE 0 END), 0) AS gross_paise,
            COALESCE(SUM(CASE WHEN payment_status = 'PAID' AND status <> 'CANCELLED'
                              THEN total_paise ELSE 0 END), 0) AS collected_paise
     FROM orders
     GROUP BY ${groupExpr}
     ORDER BY period_label DESC
     LIMIT 30`
  );

  const [bestSellers] = await pool.query(
    `SELECT oi.product_name, SUM(oi.quantity) AS qty_sold,
            SUM(oi.line_total_paise) AS revenue_paise
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.status <> 'CANCELLED'
     GROUP BY oi.product_id, oi.product_name
     ORDER BY qty_sold DESC
     LIMIT 10`
  );

  const [paymentBreakdown] = await pool.query(
    `SELECT payment_method, payment_status, COUNT(*) AS count,
            COALESCE(SUM(total_paise), 0) AS total_paise
     FROM orders
     GROUP BY payment_method, payment_status
     ORDER BY payment_method`
  );

  res.json({ period, sales, best_sellers: bestSellers, payment_breakdown: paymentBreakdown });
});
