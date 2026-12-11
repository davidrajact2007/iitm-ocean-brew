import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { pool } from "../config/database.js";

function randomPassword() {
  // 20+ characters, letters + numbers, generated once and printed only here.
  return `OB-${randomBytes(9).toString("base64url")}${randomBytes(3).toString("hex")}`;
}

async function seed() {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  let adminPassword = process.env.ADMIN_PASSWORD || "";
  const generated = !adminPassword;

  if (adminEmail) {
    if (adminPassword && adminPassword.length < 8) {
      console.error("ADMIN_PASSWORD must be at least 8 characters.");
      process.exit(1);
    }
    if (generated) adminPassword = randomPassword();

    const [existingAdmin] = await pool.query("SELECT id FROM admins WHERE email = ? LIMIT 1", [adminEmail]);
    if (existingAdmin.length) {
      // Never overwrite an existing admin password during a normal seed run.
      await pool.query("UPDATE admins SET name = ? WHERE id = ?", ["Ocean Brew Owner", existingAdmin[0].id]);
      console.log(`Admin already exists: ${adminEmail} (password unchanged)`);
    } else {
      const adminPasswordHash = await bcrypt.hash(adminPassword, 12);
      await pool.query(
        `INSERT INTO admins (name, email, password_hash, role)
         VALUES (?, ?, ?, 'owner')`,
        ["Ocean Brew Owner", adminEmail, adminPasswordHash]
      );
      console.log("Created the first admin account.");
      console.log(`Admin email:    ${adminEmail}`);
      if (generated) {
        console.log(`Admin password: ${adminPassword}`);
        console.log("Copy this password now. It is shown only once and is not stored in any file.");
      } else {
        console.log("Admin password: the value of ADMIN_PASSWORD from backend/.env");
      }
    }
  } else {
    console.log("No admin account was created by the seed.");
    console.log("Start the backend and frontend, then open http://localhost:5173/admin/setup");
    console.log("to create the first admin securely. The page locks itself after that.");
  }

  const categories = [
    ["Coffee", "coffee", "Freshly brewed espresso, filter coffee and cold coffee", 1],
    ["Tea", "tea", "Chai, green tea and refreshing brews", 2],
    ["Beverages", "beverages", "Coolers, milkshakes and fresh drinks", 3],
    ["Snacks", "snacks", "Quick bites for between classes", 4],
  ];

  for (const [name, slug, description, display_order] of categories) {
    await pool.query(
      `INSERT INTO categories (name, slug, description, display_order)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE description = VALUES(description), display_order = VALUES(display_order)`,
      [name, slug, description, display_order]
    );
  }

  const [categoryRows] = await pool.query("SELECT id, slug FROM categories");
  const categoryId = Object.fromEntries(categoryRows.map((row) => [row.slug, row.id]));

  const products = [
    ["coffee", "Filter Coffee", "filter-coffee", "Classic South Indian filter coffee brewed strong and served with frothy milk.", 2500, "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&q=80&auto=format&fit=crop"],
    ["coffee", "Cappuccino", "cappuccino", "Freshly prepared creamy cappuccino with a velvety milk foam finish.", 9000, "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=900&q=80&auto=format&fit=crop"],
    ["coffee", "Cold Coffee", "cold-coffee", "Chilled coffee blended smooth with milk and a touch of sweetness.", 6000, "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=900&q=80&auto=format&fit=crop"],
    ["tea", "Masala Chai", "masala-chai", "Spiced Indian tea brewed with fresh ginger, cardamom and cloves.", 1500, "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=900&q=80&auto=format&fit=crop"],
    ["tea", "Green Tea", "green-tea", "Light and refreshing green tea, served hot.", 2000, "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=900&q=80&auto=format&fit=crop"],
    ["beverages", "Fresh Lime Soda", "fresh-lime-soda", "Sweet or salty lime soda, mixed fresh to order.", 3500, "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=900&q=80&auto=format&fit=crop"],
    ["beverages", "Badam Milk", "badam-milk", "Chilled almond milk with a rich, nutty flavour.", 4000, "https://images.unsplash.com/photo-1553787499-6f9133860278?w=900&q=80&auto=format&fit=crop"],
    ["snacks", "Veg Puff", "veg-puff", "Crispy puff pastry filled with mildly spiced vegetables.", 2500, "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&q=80&auto=format&fit=crop"],
    ["snacks", "Samosa", "samosa", "Golden fried samosa with a warm potato filling.", 2000, "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?w=900&q=80&auto=format&fit=crop"],
    ["snacks", "Chocolate Cookie", "chocolate-cookie", "Crunchy cookie loaded with dark chocolate chips.", 2000, "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=900&q=80&auto=format&fit=crop"],
  ];

  for (const [slugCategory, name, slug, description, price_paise, image_url] of products) {
    const id = categoryId[slugCategory];
    if (!id) continue;
    await pool.query(
      `INSERT INTO products (category_id, name, slug, description, price_paise, image_url, is_available, is_visible)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      [id, name, slug, description, price_paise, image_url]
    );
  }

  console.log("Seed complete: categories and starter products are ready.");
  console.log("These sample products can be edited or deleted from the admin dashboard.");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
