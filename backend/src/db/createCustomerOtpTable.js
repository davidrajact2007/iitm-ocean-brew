
import { pool } from "../config/database.js";

async function createCustomerOtpTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS customer_email_otps (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        otp_hash CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
        used_at DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_customer_otp_user (user_id),
        INDEX idx_customer_otp_expiry (expires_at)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4
        COLLATE=utf8mb4_unicode_ci
    `);

    console.log("Customer email OTP table created successfully.");
  } finally {
    await pool.end();
  }
}

createCustomerOtpTable().catch((error) => {
  console.error("OTP table setup failed:", error.message);
  process.exit(1);
});
