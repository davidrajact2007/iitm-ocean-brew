import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { api, formatRupees, resolveImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Could not load the online payment window. Please use cash at the counter."));
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const { cart, loading, refresh } = useCart();
  const { user } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentConfig, setPaymentConfig] = useState({ razorpay_enabled: false, key_id: null });
  const [serverError, setServerError] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    document.title = "Checkout | IITM Ocean Brew";
    let active = true;
    api("/api/payments/config", { auth: false })
      .then((data) => {
        if (active) setPaymentConfig(data);
      })
      .catch(() => {});
    return () => {
      active = false;
      document.title = "IITM Ocean Brew | Coffee, Tea & Snacks";
    };
  }, []);

  const unavailable = useMemo(() => cart.items.filter((item) => !item.is_available), [cart.items]);

  const placeOrder = async () => {
    if (placing) return;
    if (cart.items.length === 0) {
      show("Your cart is empty.", "error");
      return;
    }
    if (unavailable.length > 0) {
      show("Remove unavailable items before placing your order.", "error");
      return;
    }

    setServerError("");
    setPlacing(true);

    try {
      const created = await api("/api/orders", {
        method: "POST",
        body: { payment_method: paymentMethod, note: note.trim() || undefined },
      });
      const order = created.order;

      if (paymentMethod === "CASH") {
        await refresh().catch(() => {});
        show("Order placed. Please pay at the counter when you pick up.", "success");
        navigate(`/order-success/${order.id}`, { replace: true });
        return;
      }

      // Online payment: never mark an order paid without a verified Razorpay signature.
      await loadRazorpayScript();
      const paymentOrder = await api("/api/payments/create-razorpay-order", {
        method: "POST",
        body: { order_id: order.id },
      });

      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: paymentOrder.key_id,
          amount: paymentOrder.amount_paise,
          currency: paymentOrder.currency || "INR",
          name: "IITM Ocean Brew",
          description: `Order ${order.order_number}`,
          order_id: paymentOrder.razorpay_order_id,
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
            contact: user?.phone || "",
          },
          theme: { color: "#C98242" },
          handler: async (response) => {
            try {
              await api("/api/payments/verify", {
                method: "POST",
                body: {
                  order_id: order.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
              });
              await refresh().catch(() => {});
              resolve(true);
            } catch (error) {
              reject(error);
            }
          },
          modal: {
            ondismiss: () => reject(new Error("Payment was cancelled. Your order is saved and unpaid.")),
          },
        });
        rzp.open();
      });

      show("Payment verified. Your order is confirmed.", "success");
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <span className="loader" />
        <p>Preparing checkout…</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container checkout-empty">
        <div className="empty-panel">
          <span className="empty-icon"><ShoppingBag size={30} /></span>
          <h2>Your cart is empty</h2>
          <p>Add something from the menu before checking out.</p>
          <Link to="/menu" className="btn btn-dark">Browse the menu</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <section className="page-hero page-hero-compact">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">Almost there</span>
          <h1>Checkout</h1>
          <p>Confirm your pickup details and place the order.</p>
        </div>
      </section>

      <div className="container checkout-grid">
        <div className="checkout-main">
          <Link to="/cart" className="back-link"><ArrowLeft size={15} /> Back to cart</Link>

          <section className="checkout-card">
            <div className="checkout-card-head">
              <span className="step-badge">1</span>
              <div>
                <h2>Pickup details</h2>
                <p>Your order will be prepared for collection at the counter.</p>
              </div>
            </div>
            <div className="pickup-details">
              <div>
                <span>Name</span>
                <strong>{user?.name}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{user?.email}</strong>
              </div>
              <div>
                <span>Phone</span>
                <strong>{user?.phone || "Not provided"}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong><MapPin size={15} /> Ocean Engineering Dept, IIT Madras</strong>
              </div>
            </div>
          </section>

          <section className="checkout-card">
            <div className="checkout-card-head">
              <span className="step-badge">2</span>
              <div>
                <h2>Payment method</h2>
                <p>Prices are fixed by the shop and verified by the server.</p>
              </div>
            </div>

            <div className="payment-options">
              <label className={`payment-option${paymentMethod === "CASH" ? " is-selected" : ""}`}>
                <input type="radio" name="payment" value="CASH" checked={paymentMethod === "CASH"} onChange={() => setPaymentMethod("CASH")} />
                <span className="payment-icon"><Banknote size={20} /></span>
                <span>
                  <strong>Cash at counter</strong>
                  <small>Pay when you collect your order.</small>
                </span>
                <CheckCircle2 size={19} className="payment-check" />
              </label>

              <label className={`payment-option${paymentMethod === "UPI" ? " is-selected" : ""}${!paymentConfig.razorpay_enabled ? " is-disabled" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="UPI"
                  checked={paymentMethod === "UPI"}
                  onChange={() => setPaymentMethod("UPI")}
                  disabled={!paymentConfig.razorpay_enabled}
                />
                <span className="payment-icon"><CreditCard size={20} /></span>
                <span>
                  <strong>UPI online</strong>
                  <small>{paymentConfig.razorpay_enabled ? "Pay securely through Razorpay." : "Not configured — use cash at the counter."}</small>
                </span>
                <CheckCircle2 size={19} className="payment-check" />
              </label>

              <label className={`payment-option${paymentMethod === "QR" ? " is-selected" : ""}${!paymentConfig.razorpay_enabled ? " is-disabled" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="QR"
                  checked={paymentMethod === "QR"}
                  onChange={() => setPaymentMethod("QR")}
                  disabled={!paymentConfig.razorpay_enabled}
                />
                <span className="payment-icon"><QrCode size={20} /></span>
                <span>
                  <strong>QR online</strong>
                  <small>{paymentConfig.razorpay_enabled ? "Scan and pay through Razorpay." : "Not configured — use cash at the counter."}</small>
                </span>
                <CheckCircle2 size={19} className="payment-check" />
              </label>
            </div>
          </section>

          <section className="checkout-card">
            <div className="checkout-card-head">
              <span className="step-badge">3</span>
              <div>
                <h2>Order note <span className="optional-tag">optional</span></h2>
                <p>Anything the counter should know? Allergies, less sugar, etc.</p>
              </div>
            </div>
            <textarea
              className="checkout-note"
              rows={3}
              maxLength={255}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. Less sugar, extra hot"
            />
            <div className="field-meta"><span>{note.length}/255</span></div>
          </section>

          {serverError && <div className="form-alert form-alert-error" role="alert">{serverError}</div>}
        </div>

        <aside className="cart-summary checkout-summary">
          <h2>Your order</h2>
          <div className="checkout-items">
            {cart.items.map((item) => (
              <div className="checkout-item" key={item.id}>
                <img src={resolveImageUrl(item.image_url)} alt="" />
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.quantity} × {formatRupees(item.price_paise)}</small>
                </div>
                <span>{formatRupees(item.price_paise * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="summary-divider" />
          <div className="summary-row">
            <span>Subtotal</span>
            <strong>{formatRupees(cart.subtotal_paise)}</strong>
          </div>
          <div className="summary-row">
            <span>Pickup</span>
            <strong className="text-green">Free</strong>
          </div>
          <div className="summary-divider" />
          <div className="summary-row summary-total">
            <span>Total</span>
            <strong>{formatRupees(cart.total_paise)}</strong>
          </div>

          <button type="button" className="btn btn-caramel btn-block btn-large" onClick={placeOrder} disabled={placing || unavailable.length > 0}>
            {placing ? <><span className="button-spinner" /> Placing order…</> : <><Lock size={16} /> Place order · {formatRupees(cart.total_paise)}</>}
          </button>

          {unavailable.length > 0 && (
            <p className="summary-warning">Some items are no longer available. Please update your cart.</p>
          )}

          <p className="summary-note">
            <ShieldCheck size={15} /> The backend recalculates the total from database prices before saving your order.
          </p>
        </aside>
      </div>
    </div>
  );
}
