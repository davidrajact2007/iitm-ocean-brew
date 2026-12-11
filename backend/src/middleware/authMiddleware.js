import { verifyToken } from "../utils/jwt.js";
import { httpError } from "../utils/helpers.js";

/**
 * Customer-only guard for cart, checkout and order history routes.
 * Admin accounts live in a different table with their own id sequence, so
 * allowing an admin token here could expose a customer's records by id.
 */
export function requireCustomer(req, _res, next) {
  if (!req.user) return next(httpError(401, "Authentication required"));
  if (req.user.role !== "customer") {
    return next(httpError(403, "Customer account required"));
  }
  return next();
}

/**
 * Requires a valid Bearer JWT and attaches its payload to req.user.
 * A token is only an identity claim; admin routes additionally call
 * requireAdmin which re-checks the database.
 */
function readBearerToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : null;
}

export function requireAuth(req, _res, next) {
  const token = readBearerToken(req);

  if (!token) return next(httpError(401, "Authentication required"));

  try {
    const payload = verifyToken(token);
    if (!payload?.id || !["customer", "admin"].includes(payload.role)) {
      return next(httpError(401, "Invalid token"));
    }
    req.user = payload;
    return next();
  } catch {
    return next(httpError(401, "Invalid or expired token"));
  }
}

/**
 * Attaches req.user when a valid customer token is present, but never blocks
 * the request. The chatbot uses this to show a signed-in customer their own
 * order status while still answering guests.
 */
export function optionalAuth(req, _res, next) {
  const token = readBearerToken(req);
  if (!token) return next();

  try {
    const payload = verifyToken(token);
    if (payload?.id && ["customer", "admin"].includes(payload.role)) {
      req.user = payload;
    }
  } catch {
    // An expired/invalid token is simply ignored for optional authentication.
  }

  return next();
}
