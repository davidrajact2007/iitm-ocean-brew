import bcrypt from "bcryptjs";
import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";
import { signToken } from "../utils/jwt.js";
import {
  EMAIL_RE,
  normalizeEmail,
  validatePassword,
  validatePersonName,
} from "../utils/validation.js";

const PHONE_RE = /^[+]?[0-9][0-9\s-]{8,14}$/;

// Small in-memory login throttle. Good enough for a single-shop deployment.
// For multiple server instances, replace this with a shared Redis limiter.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function checkThrottle(key) {
  const now = Date.now();
  const bucket = attempts.get(key);
  if (!bucket || now - bucket.first > WINDOW_MS) {
    attempts.set(key, { first: now, count: 1 });
    return;
  }
  bucket.count += 1;
  if (bucket.count > MAX_ATTEMPTS) {
    throw httpError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
}

function clearThrottle(key) {
  attempts.delete(key);
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body || {};

  const cleanName = String(name || "").trim();
  const normalized = normalizeEmail(email);
  const cleanPhone = String(phone || "").trim();

  if (cleanName.length < 2 || cleanName.length > 100) {
    throw httpError(400, "Please enter your full name (2–100 characters)");
  }
  if (!EMAIL_RE.test(normalized)) {
    throw httpError(400, "Please enter a valid email address");
  }
  if (cleanPhone && !PHONE_RE.test(cleanPhone)) {
    throw httpError(400, "Please enter a valid phone number");
  }
  validatePassword(password);

  const [existingUsers] = await pool.query(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [normalized]
  );
  if (existingUsers.length) {
    throw httpError(409, "An account with this email already exists. Please log in.");
  }

  // Keep the customer namespace separate from admin accounts.
  const [existingAdmins] = await pool.query(
    "SELECT id FROM admins WHERE email = ? LIMIT 1",
    [normalized]
  );
  if (existingAdmins.length) {
    throw httpError(409, "This email is reserved. Please use a different email address.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone)
     VALUES (?, ?, ?, ?)`,
    [cleanName, normalized, passwordHash, cleanPhone || null]
  );

  const user = {
    id: result.insertId,
    name: cleanName,
    email: normalized,
    phone: cleanPhone || null,
    role: "customer",
  };

  res.status(201).json({
    message: "Account created successfully",
    token: signToken({ id: user.id, role: "customer" }, { remember: false }),
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body || {};
  const normalized = normalizeEmail(email);

  if (!normalized || !password) throw httpError(400, "Email and password are required");

  const throttleKey = `customer:${req.ip}:${normalized}`;
  checkThrottle(throttleKey);

  const [rows] = await pool.query(
    `SELECT id, name, email, phone, password_hash
     FROM users WHERE email = ? LIMIT 1`,
    [normalized]
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    throw httpError(401, "Invalid email or password");
  }

  clearThrottle(throttleKey);

  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "customer",
  };

  res.json({
    message: "Logged in successfully",
    token: signToken(
      { id: user.id, role: "customer" },
      { remember: Boolean(remember) }
    ),
    user: { ...payload, phone: user.phone },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body || {};
  const normalized = normalizeEmail(email);

  if (!normalized || !password) throw httpError(400, "Email and password are required");

  const throttleKey = `admin:${req.ip}:${normalized}`;
  checkThrottle(throttleKey);

  // Admins live in a separate table, so a customer account can never log in here.
  const [rows] = await pool.query(
    `SELECT id, name, email, password_hash, role, token_version
     FROM admins WHERE email = ? LIMIT 1`,
    [normalized]
  );
  const admin = rows[0];

  if (!admin || !(await bcrypt.compare(String(password), admin.password_hash))) {
    throw httpError(401, "Invalid admin email or password");
  }

  clearThrottle(throttleKey);

  await pool.query("UPDATE admins SET last_login_at = NOW() WHERE id = ?", [admin.id]);

  const user = {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: "admin",
  };

  res.json({
    message: "Admin logged in successfully",
    token: signToken(
      { id: admin.id, role: "admin", v: Number(admin.token_version || 0) },
      { remember: Boolean(remember) }
    ),
    user,
  });
});

/**
 * A fresh database has no admin row. This endpoint powers the one-time
 * /admin/setup page. It is deliberately public, but refuses to create a second
 * admin and uses a MySQL named lock so two simultaneous requests cannot both
 * create the first account.
 */
export const adminBootstrapStatus = asyncHandler(async (_req, res) => {
  const [[row]] = await pool.query("SELECT COUNT(*) AS count FROM admins");
  res.json({ available: Number(row.count) === 0 });
});

export const bootstrapAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = validatePersonName(name, { field: "Name", min: 2, max: 100 });
  const normalized = normalizeEmail(email);

  if (!EMAIL_RE.test(normalized)) {
    throw httpError(400, "Please enter a valid email address");
  }
  validatePassword(password);

  const conn = await pool.getConnection();
  let locked = false;

  try {
    const [[lock]] = await conn.query(
      "SELECT GET_LOCK('oceanbrew_admin_bootstrap', 5) AS acquired"
    );
    if (Number(lock?.acquired) !== 1) {
      throw httpError(503, "Admin setup is busy. Please wait a moment and try again.");
    }
    locked = true;

    const [[{ count }]] = await conn.query("SELECT COUNT(*) AS count FROM admins");
    if (Number(count) > 0) {
      throw httpError(409, "First-admin setup is already complete. Please sign in.");
    }

    const [customerRows] = await conn.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [normalized]
    );
    if (customerRows.length) {
      throw httpError(
        409,
        "This email already belongs to a customer account. Please use a different email for the admin."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await conn.query(
      `INSERT INTO admins (name, email, password_hash, role, last_login_at)
       VALUES (?, ?, ?, 'owner', NOW())`,
      [cleanName, normalized, passwordHash]
    );

    const user = {
      id: result.insertId,
      name: cleanName,
      email: normalized,
      role: "admin",
    };

    res.status(201).json({
      message: "First admin account created successfully",
      token: signToken({ id: user.id, role: "admin", v: 0 }, { remember: false }),
      user,
    });
  } finally {
    if (locked) {
      await conn.query("SELECT RELEASE_LOCK('oceanbrew_admin_bootstrap')").catch(() => {});
    }
    conn.release();
  }
});

export const me = asyncHandler(async (req, res) => {
  if (req.user.role === "admin") {
    const [rows] = await pool.query(
      `SELECT id, name, email, role, created_at, last_login_at
       FROM admins WHERE id = ? LIMIT 1`,
      [req.user.id]
    );
    if (!rows[0]) throw httpError(401, "Admin account no longer exists");
    return res.json({ user: { ...rows[0], role: "admin", status: "active" } });
  }

  const [rows] = await pool.query(
    "SELECT id, name, email, phone, created_at FROM users WHERE id = ? LIMIT 1",
    [req.user.id]
  );
  if (!rows[0]) throw httpError(401, "Account no longer exists");
  res.json({ user: { ...rows[0], role: "customer" } });
});
