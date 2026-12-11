import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, Coffee, MapPin, ReceiptText } from "lucide-react";
import { api, formatDate, formatRupees, ORDER_STATUS_LABELS } from "../services/api";

export default function OrderSuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    document.title = "Order Confirmed | IITM Ocean Brew";
    api(`/api/orders/${id}`)
      .then((data) => {
        if (active) setOrder(data.order);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.title = "IITM Ocean Brew | Coffee, Tea & Snacks";
    };
  }, [id]);

  if (loading) {
    return <div className="page-loader"><span className="loader" /><p>Checking your order…</p></div>;
  }

  if (error || !order) {
    return (
      <div className="container checkout-empty">
        <div className="empty-panel">
          <h2>Order not found</h2>
          <p>{error || "We couldn't find that order on your account."}</p>
          <Link to="/orders" className="btn btn-dark">View my orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="success-page">
      <div className="container success-inner">
        <span className="success-icon"><CheckCircle2 size={42} /></span>
        <span className="eyebrow">Order placed</span>
        <h1>Your coffee is in the queue.</h1>
        <p className="success-lede">
          Thanks{order.customer_name ? `, ${order.customer_name.split(" ")[0]}` : ""}! Your order has been sent to the
          counter. Keep an eye on its status — we'll have it ready for pickup.
        </p>

        <div className="success-card">
          <div className="success-card-head">
            <div>
              <span>Order number</span>
              <strong>{order.order_number}</strong>
            </div>
            <span className="status-badge status-placed"><span className="status-dot" />{ORDER_STATUS_LABELS[order.status] || order.status}</span>
          </div>

          <div className="success-meta">
            <div><Clock3 size={16} /><span><small>Placed</small><strong>{formatDate(order.created_at)}</strong></span></div>
            <div><ReceiptText size={16} /><span><small>Payment</small><strong>{order.payment_method} · {order.payment_status}</strong></span></div>
            <div><MapPin size={16} /><span><small>Pickup</small><strong>Ocean Engineering counter</strong></span></div>
          </div>

          <div className="success-items">
            {order.items?.map((item) => (
              <div className="success-item" key={item.id}>
                <span>{item.product_name} <small>× {item.quantity}</small></span>
                <strong>{formatRupees(item.line_total_paise)}</strong>
              </div>
            ))}
          </div>

          <div className="success-total">
            <span>Total</span>
            <strong>{formatRupees(order.total_paise)}</strong>
          </div>

          {order.payment_method === "CASH" && (
            <p className="success-note">
              Please pay <strong>{formatRupees(order.total_paise)}</strong> in cash when you collect your order.
            </p>
          )}
          {order.payment_status !== "PAID" && order.payment_method !== "CASH" && (
            <p className="success-note">
              Online payment is still pending. You can retry from your order page or pay at the counter.
            </p>
          )}
        </div>

        <div className="success-actions">
          <Link to={`/orders/${order.id}`} className="btn btn-dark btn-large">Track this order <ArrowRight size={17} /></Link>
          <Link to="/menu" className="btn btn-outline btn-large"><Coffee size={17} /> Order something else</Link>
        </div>
      </div>
    </div>
  );
}
