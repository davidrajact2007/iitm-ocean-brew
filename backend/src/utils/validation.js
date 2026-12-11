import { httpError } from "./helpers.js";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw httpError(400, "Password must be at least 8 characters long");
  }
  if (password.length > 72) {
    throw httpError(400, "Password is too long (maximum 72 characters)");
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw httpError(400, "Password must contain at least one letter and one number");
  }
}

export function validatePersonName(value, { field = "Name", min = 2, max = 100 } = {}) {
  const name = String(value || "").trim();
  if (name.length < min || name.length > max) {
    throw httpError(400, `${field} must be between ${min} and ${max} characters`);
  }
  return name;
}
