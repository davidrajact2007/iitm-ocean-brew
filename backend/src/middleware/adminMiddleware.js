import { pool } from "../config/database.js";
import { httpError } from "../utils/helpers.js";

/**
 * Backend role enforcement for every admin API.
 * We do not trust the role embedded in a JWT alone: the admin row must still
 * exist in the database. Revoked/deleted admins therefore lose access even if
 * an old token is still inside its expiry window.
 */
export async function requireAdmin(req, _res, next) {
  try {
    if (!req.user) return next(httpError(401, "Authentication required"));
    if (req.user.role !== "admin") {
      return next(httpError(403, "Admin access required"));
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, role, created_at, last_login_at, token_version FROM admins WHERE id = ? LIMIT 1",
      [req.user.id]
    );

    if (!rows[0]) return next(httpError(403, "Admin account no longer exists"));

    // Changing the password increments token_version, which invalidates every
    // earlier admin token while allowing the current request to finish.
    const tokenVersion = Number(req.user.v || 0);
    if (tokenVersion !== Number(rows[0].token_version || 0)) {
      return next(httpError(401, "Your admin session has expired. Please sign in again."));
    }

    req.admin = rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}
