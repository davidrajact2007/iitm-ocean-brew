import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Clock3,
  Coffee,
  MapPin,
  ReceiptText,
  XCircle,
} from "lucide-react";
import { api, formatDate, formatRupees, ORDER_STATUS_LABELS, resolveImageUrl } from "../services/api";
import StatusBadge from "../components/StatusBadge";

const FLOW = ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED"];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    document.title = "Order Details | IITM Ocean Brew";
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
    return <div className="page-loader"><span className="loader" /><p>Loading order…</p></div>;
  }

  if (error || !order) {
    return (
      <div className="container checkout-empty">
        <div className="empty-panel">
          <h2>Order not found</h2>
          <p>{error || "This order doesn't exist on your account."}</p>
          <Link to="/orders" className="btn btn-dark">Back to my orders</Link>
        </div>
      </div>
    );
  }

  const cancelled = order.status === "CANCELLED";
  const currentIndex = FLOW.indexOf(order.status);

  return (
    <div className="order-detail-page">
      <section className="page-hero page-hero-compact">
        <div className="container page-hero-inner">
          <Link to="/orders" className="back-link back-link-light"><ArrowLeft size={15} /> All orders</Link>
          <h1>Order {order.order_number}</h1>
          <p>Placed on {formatDate(order.created_at)}</p>
        </div>
      </section>

      <div className="container order-detail-inner">
        <section className="checkout-card">
          <div className="order-detail-top">
            <div>
              <span className="eyebrow">Status</span>
              <h2>{ORDER_STATUS_LABELS[order.status] || order.status}</h2>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {cancelled ? (
            <div className="cancelled-banner">
              <XCircle size={20} />
              <div>
                <strong>This order was cancelled</strong>
                {order.cancel_reason && <p>{order.cancel_reason}</p>}
              </div>
            </div>
          ) : (
            <ol className="order-timeline">
              {FLOW.map((status, index) => {
                const done = index < currentIndex;
                const active = index === currentIndex;
                return (
                  <li key={status} className={done ? "is-done" : active ? "is-active" : ""}>
                    <span className="timeline-dot">{done ? <Check size={13} /> : index + 1}</span>
                    <span>{ORDER_STATUS_LABELS[status]}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="order-detail-grid">
          <section className="checkout-card">
            <div className="checkout-card-head">
              <span className="step-badge"><Coffee size={17} /></span>
              <div>
                <h2>Items</h2>
                <p>{order.items?.length || 0} {order.items?.length === 1 ? "item" : "items"} in this order</p>
              </div>
            </div>
            <div className="order-detail-items">
              {order.items?.map((item) => (
                <div className="order-detail-item" key={item.id}>
                  {item.image_url ? (
                    <img src={resolveImageUrl(item.image_url)} alt="" />
                  ) : (
                    <span className="order-item-placeholder"><Coffee size={18} /></span>
                  )}
                  <div>
                    <strong>{item.product_name}</strong>
                    <small>{item.quantity} × {formatRupees(item.unit_price_paise)}</small>
                  </div>
                  <span>{formatRupees(item.line_total_paise)}</span>
                </div>
              ))}
            </div>
            <div className="order-detail-total">
              <div><span>Subtotal</span><span>{formatRupees(order.subtotal_paise)}</span></div>
              <div><span>Pickup</span><span className="text-green">Free</span></div>
              <div className="order-detail-grand"><span>Total</span><strong>{formatRupees(order.total_paise)}</strong></div>
            </div>
          </section>

          <aside className="order-detail-side">
            <section className="checkout-card">
              <h2>Pickup</h2>
              <p className="order-detail-line"><MapPin size={16} /> Ocean Engineering Department<br />IIT Madras, Chennai 600036</p>
              <p className="order-detail-line"><Clock3 size={16} /> Open Mon–Sat · 8:00 AM – 8:00 PM</p>
            </section>

            <section className="checkout-card">
              <h2>Payment</h2>
              <p className="order-detail-line"><ReceiptText size={16} /> {order.payment_method} · {order.payment_status}</p>
              {order.payment_method === "CASH" && order.payment_status !== "PAID" && (
                <p className="order-detail-note">Pay in cash at the counter when you collect the order.</p>
              )}
              {order.note && (
                <>
                  <h3 className="order-detail-subhead">Your note</h3>
                  <p className="order-detail-note">{order.note}</p>
                </>
              )}
            </section>

            <Link to="/menu" className="btn btn-outline btn-block"><ClipboardList size={16} /> Order again</Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
