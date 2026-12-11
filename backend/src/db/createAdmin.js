import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { pool } from "../config/database.js";

/**
 * Safely creates (or updates) an admin account.
 *
 * Usage:
 *   set ADMIN_EMAIL=owner@example.com
 *   set ADMIN_PASSWORD=YourStrongPassword123
 *   npm run admin:create
 *
 * If ADMIN_PASSWORD is omitted, a one-time random password is generated and
 * printed to this terminal. It is never written to a file.
 */
async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD || "";
  const generated = !password;

  if (!email) {
    console.error("Set ADMIN_EMAIL first.");
    process.exit(1);
  }
  if (password && password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }
  if (generated) password = `OB-${randomBytes(9).toString("base64url")}${randomBytes(3).toString("hex")}`;

  const [existing] = await pool.query("SELECT id FROM admins WHERE email = ? LIMIT 1", [email]);
  const hash = await bcrypt.hash(password, 12);

  if (existing[0]) {
    await pool.query(
      "UPDATE admins SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
      [hash, existing[0].id]
    );
    console.log(`Updated password for existing admin: ${email}`);
    console.log("Existing admin sessions were signed out (token version increased).");
  } else {
    await pool.query(
      "INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, 'owner')",
      ["Ocean Brew Owner", email, hash]
    );
    console.log(`Created admin account: ${email}`);
  }

  if (generated) {
    console.log(`One-time admin password: ${password}`);
    console.log("Copy it now. It cannot be recovered from the database.");
  }

  process.exit(0);
}

createAdmin().catch((error) => {
  console.error("Could not create admin:", error.message);
  process.exit(1);
});
