import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const schema = fs
  .readFileSync(path.join(__dirname, "schema.sql"), "utf8")
  .replace(/^\uFEFF/, "");

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "test",
    multipleStatements: true,
    ssl: {
      rejectUnauthorized: true,
    },
  });

  try {
    const statements = schema
      .split(/;\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sql of statements) {
      await conn.query(sql);
    }

    const [adminColumns] = await conn.query("SHOW COLUMNS FROM admins");
    const adminColumnNames = new Set(
      adminColumns.map((column) => column.Field)
    );

    if (!adminColumnNames.has("token_version")) {
      await conn.query(
        "ALTER TABLE admins ADD COLUMN token_version INT NOT NULL DEFAULT 0 AFTER role"
      );
    }

    if (!adminColumnNames.has("last_login_at")) {
      await conn.query(
        "ALTER TABLE admins ADD COLUMN last_login_at TIMESTAMP NULL AFTER token_version"
      );
    }

    if (!adminColumnNames.has("updated_at")) {
      await conn.query(
        "ALTER TABLE admins ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
      );
    }

    console.log("Schema applied successfully.");
  } finally {
    await conn.end();
  }
}

run().catch((error) => {
  console.error("Schema setup failed:", error);
  process.exit(1);
});
