import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, RefreshCw, UserRound } from "lucide-react";
import { api, formatDate, formatRupees } from "../services/api";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";

export default function CustomerOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    api("/api/orders")
      .then((data) => setOrders(data.orders || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = "My Orders | IITM Ocean Brew";
    load();
    return () => { document.title = "IITM Ocean Brew | Coffee, Tea & Snacks"; };
  }, []);

  return (
    <div className="orders-page">
      <section className="page-hero page-hero-compact">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">My account</span>
          <h1>My orders</h1>
          <p>Track pickups, revisit past orders and check payment status.</p>
        </div>
      </section>

      <div className="container orders-page-inner">
        <section className="account-strip">
          <span className="account-avatar">{(user?.name || "C").slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user?.name}</strong>
            <span><UserRound size={14} /> {user?.email}{user?.phone ? ` · ${user.phone}` : ""}</span>
          </div>
          <Link to="/menu" className="btn btn-outline btn-small">Order again <ArrowRight size={15} /></Link>
        </section>

        <div className="orders-page-head">
          <h2>Order history</h2>
          <div className="orders-head-actions">
            <span>{orders.length} {orders.length === 1 ? "order" : "orders"}</span>
            <button type="button" className="btn btn-ghost btn-small" onClick={load}><RefreshCw size={15} /> Refresh</button>
          </div>
        </div>

        {error && <div className="form-alert form-alert-error">{error}</div>}

        {loading ? (
          <div className="empty-panel"><span className="loader" /><p>Loading your orders…</p></div>
        ) : orders.length === 0 ? (
          <div className="empty-panel">
            <span className="empty-icon"><ClipboardList size={30} /></span>
            <h3>No orders yet</h3>
            <p>Your orders will appear here after your first checkout.</p>
            <Link to="/menu" className="btn btn-dark">Browse the menu</Link>
          </div>
        ) : (
          <div className="order-history">
            {orders.map((order) => (
              <Link to={`/orders/${order.id}`} className="order-history-card" key={order.id}>
                <div className="order-history-top">
                  <div>
                    <span className="order-number">{order.order_number}</span>
                    <small>{formatDate(order.created_at)}</small>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="order-history-bottom">
                  <span>{order.payment_method} · {order.payment_status}</span>
                  <strong>{formatRupees(order.total_paise)}</strong>
                  <ArrowRight size={17} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
