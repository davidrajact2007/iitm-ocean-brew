import { pool } from "../config/database.js";
import { asyncHandler, httpError, makeOrderNumber } from "../utils/helpers.js";

const PAYMENT_METHODS = ["UPI", "QR", "CASH"];

async function validateCart(userId, conn) {
  const [items] = await conn.query(
    `SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
            p.name, p.price_paise, p.is_available, p.is_visible, p.image_url
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = ?
     ORDER BY ci.id ASC
     FOR UPDATE`,
    [userId]
  );

  if (items.length === 0) throw httpError(400, "Your cart is empty");

  for (const item of items) {
    if (!item.is_visible || !item.is_available) {
      throw httpError(400, `${item.name} is no longer available. Please update your cart.`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      throw httpError(400, `Invalid quantity for ${item.name}`);
    }
  }

  return items;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { payment_method, note } = req.body || {};
  if (!PAYMENT_METHODS.includes(payment_method)) {
    throw httpError(400, "Invalid payment method");
  }
  if (note && String(note).length > 255) {
    throw httpError(400, "Order note must be 255 characters or fewer");
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const items = await validateCart(req.user.id, conn);

    // IMPORTANT: the total is calculated from MySQL prices only.
    // Prices submitted by the browser are never used.
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price_paise) * item.quantity,
      0
    );

    const orderNumber = makeOrderNumber();
    const paymentStatus = "PENDING";

    const [orderResult] = await conn.query(
      `INSERT INTO orders
         (order_number, user_id, status, payment_method, payment_status, subtotal_paise, total_paise, note)
       VALUES (?, ?, 'PLACED', ?, ?, ?, ?, ?)`,
      [orderNumber, req.user.id, payment_method, paymentStatus, subtotal, subtotal, note?.trim() || null]
    );
    const orderId = orderResult.insertId;

    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items
           (order_id, product_id, product_name, unit_price_paise, quantity, line_total_paise)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.name,
          item.price_paise,
          item.quantity,
          Number(item.price_paise) * item.quantity,
        ]
      );
    }

    await conn.query(
      `INSERT INTO payments (order_id, method, status, amount_paise, provider)
       VALUES (?, ?, 'CREATED', ?, ?)`,
      [orderId, payment_method, subtotal, payment_method === "CASH" ? "CASH" : "RAZORPAY"]
    );

    // Cash orders are complete from the cart's perspective immediately.
    // Online orders keep the cart until the payment is verified.
    if (payment_method === "CASH") {
      await conn.query("DELETE FROM cart_items WHERE user_id = ?", [req.user.id]);
    }

    await conn.commit();

    res.status(201).json({
      message: "Order placed successfully",
      order: {
        id: orderId,
        order_number: orderNumber,
        status: "PLACED",
        payment_method,
        payment_status: paymentStatus,
        subtotal_paise: subtotal,
        total_paise: subtotal,
      },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const [orders] = await pool.query(
    `SELECT id, order_number, status, payment_method, payment_status,
            subtotal_paise, total_paise, created_at
     FROM orders
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json({ orders });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const [orders] = await pool.query(
    `SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1`,
    [req.params.id, req.user.id]
  );
  const order = orders[0];
  if (!order) throw httpError(404, "Order not found");

  const [items] = await pool.query(
    `SELECT oi.*, p.image_url, p.slug
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    [order.id]
  );

  res.json({ order: { ...order, items } });
});
