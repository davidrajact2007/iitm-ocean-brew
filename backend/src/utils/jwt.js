import jwt from "jsonwebtoken";

let warnedAboutDevSecret = false;

/**
 * Returns the JWT signing secret.
 * Production must always provide JWT_SECRET. Development falls back to a
 * clearly marked local-only secret so a beginner can boot the project, but
 * the fallback is never used when NODE_ENV=production.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is missing. Set it in backend/.env before starting in production.");
  }

  if (!warnedAboutDevSecret) {
    warnedAboutDevSecret = true;
    console.warn(
      "[security] JWT_SECRET is not set. Using a development-only fallback. " +
      "Create backend/.env from .env.example and set a long random JWT_SECRET."
    );
  }
  return "dev-only-insecure-secret-change-me-before-deploying";
}

export function signToken(payload, { remember = false } = {}) {
  const expiresIn = remember
    ? process.env.JWT_REMEMBER_EXPIRES_IN || "30d"
    : process.env.JWT_EXPIRES_IN || "7d";

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn,
    issuer: "iitm-ocean-brew",
  });
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret(), { issuer: "iitm-ocean-brew" });
}
