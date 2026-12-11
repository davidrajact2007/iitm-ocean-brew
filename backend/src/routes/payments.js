import { Router } from "express";
import crypto from "crypto";
import Razorpay from "razorpay";
import { pool } from "../config/database.js";
import { asyncHandler, httpError } from "../utils/helpers.js";
import { requireAuth, requireCustomer } from "../middleware/authMiddleware.js";

const router = Router();

function getRazorpay() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) return null;
  return new Razorpay({ key_id, key_secret });
}

router.get("/config", (_req, res) => {
  res.json({
    razorpay_enabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    key_id: process.env.RAZORPAY_KEY_ID || null,
  });
});

router.post("/create-razorpay-order", requireAuth, requireCustomer, asyncHandler(async (req, res) => {
  const { order_id } = req.body || {};
  const [orders] = await pool.query("SELECT * FROM orders WHERE id = ? AND user_id = ?", [order_id, req.user.id]);
  const order = orders[0];
  if (!order) throw httpError(404, "Order not found");
  if (!["UPI", "QR"].includes(order.payment_method)) throw httpError(400, "Order is not an online payment order");
  if (order.payment_status === "PAID") throw httpError(400, "Order is already paid");

  const rz = getRazorpay();
  if (!rz) throw httpError(503, "Online payments are not configured. Please use Cash at Shop or contact the owner.");

  // Reuse existing razorpay order if present
  const [existingPay] = await pool.query(
    "SELECT razorpay_order_id FROM payments WHERE order_id = ? AND razorpay_order_id IS NOT NULL ORDER BY id DESC LIMIT 1",
    [order.id]
  );
  if (existingPay[0]?.razorpay_order_id) {
    return res.json({ razorpay_order_id: existingPay[0].razorpay_order_id, amount_paise: order.total_paise, currency: "INR", key_id: process.env.RAZORPAY_KEY_ID });
  }

  const rzOrder = await rz.orders.create({
    amount: order.total_paise,
    currency: "INR",
    receipt: order.order_number,
    notes: { order_id: String(order.id), order_number: order.order_number },
  });

  await pool.query(
    "UPDATE payments SET razorpay_order_id = ?, status = 'CREATED', amount_paise = ? WHERE order_id = ? ORDER BY id DESC LIMIT 1",
    [rzOrder.id, order.total_paise, order.id]
  );

  res.json({ razorpay_order_id: rzOrder.id, amount_paise: order.total_paise, currency: "INR", key_id: process.env.RAZORPAY_KEY_ID });
}));

router.post("/verify", requireAuth, requireCustomer, asyncHandler(async (req, res) => {
  const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw httpError(400, "Missing payment verification fields");
  }
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw httpError(503, "Online payments are not configured");

  const [orders] = await pool.query("SELECT * FROM orders WHERE id = ? AND user_id = ?", [order_id, req.user.id]);
  const order = orders[0];
  if (!order) throw httpError(404, "Order not found");
  if (order.payment_status === "PAID") return res.json({ ok: true, message: "Payment already verified", order_id: order.id });

  // Verify signature
  const expected = crypto.createHmac("sha256", secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
  if (expected !== razorpay_signature) {
    await pool.query("UPDATE payments SET status = 'FAILED' WHERE order_id = ? AND razorpay_order_id = ?", [order.id, razorpay_order_id]);
    await pool.query("UPDATE orders SET payment_status = 'FAILED' WHERE id = ?", [order.id]);
    throw httpError(400, "Payment signature verification failed");
  }

  // Verify amount with Razorpay API (source of truth)
  const rz = getRazorpay();
  const payment = await rz.payments.fetch(razorpay_payment_id);
  if (payment.order_id !== razorpay_order_id) throw httpError(400, "Payment does not match order");
  if (Number(payment.amount) !== Number(order.total_paise)) throw httpError(400, "Payment amount mismatch");
  if (!["captured", "authorized"].includes(payment.status)) throw httpError(400, "Payment not captured");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `UPDATE payments SET status='CAPTURED', razorpay_payment_id=?, razorpay_signature=?, gateway_payload=?, paid_at=NOW()
       WHERE order_id=? AND (razorpay_order_id=? OR razorpay_order_id IS NULL) ORDER BY id DESC LIMIT 1`,
      [razorpay_payment_id, razorpay_signature, JSON.stringify({ id: payment.id, status: payment.status, method: payment.method }), order.id, razorpay_order_id]
    );
    await conn.query("UPDATE orders SET payment_status='PAID' WHERE id=?", [order.id]);
    await conn.query("DELETE FROM cart_items WHERE user_id = ?", [req.user.id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  res.json({ ok: true, message: "Payment verified", order_id: order.id });
}));

// Webhook (optional, for production hardening). Signature verified; no fake success.
router.post("/webhook", asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.status(200).json({ ignored: true });
  const signature = req.headers["x-razorpay-signature"];
  const body = req.body instanceof Buffer ? req.body.toString("utf8") : JSON.stringify(req.body);
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (expected !== signature) throw httpError(400, "Invalid webhook signature");

  const event = JSON.parse(body);
  if (event.event === "payment.captured") {
    const p = event.payload?.payment?.entity;
    if (p?.order_id && p?.id) {
      const [rows] = await pool.query("SELECT order_id, amount_paise FROM payments WHERE razorpay_order_id = ? LIMIT 1", [p.order_id]);
      const rec = rows[0];
      if (rec && Number(p.amount) === Number(rec.amount_paise)) {
        await pool.query("UPDATE payments SET status='CAPTURED', razorpay_payment_id=?, paid_at=NOW() WHERE razorpay_order_id=? AND status != 'CAPTURED'", [p.id, p.order_id]);
        await pool.query("UPDATE orders SET payment_status='PAID' WHERE id=? AND payment_status != 'PAID'", [rec.order_id]);
      }
    }
  }
  res.json({ ok: true });
}));

export default router;
