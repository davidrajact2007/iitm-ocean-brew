import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  IndianRupee,
  Package,
  PlusCircle,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { api, formatRupees, formatDate } from "../services/api";
import StatusBadge from "../components/StatusBadge";

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    api("/api/admin/stats")
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const chart = useMemo(() => {
    if (!stats) return [];
    const byDay = new Map((stats.last_7_days || []).map((row) => [String(row.day).slice(0, 10), row]));
    return Array.from({ length: 7 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = dateKey(date);
      const row = byDay.get(key);
      return {
        key,
        label: date.toLocaleDateString("en-IN", { weekday: "short" }),
        orders: Number(row?.orders || 0),
        revenue: Number(row?.revenue_paise || 0),
      };
    });
  }, [stats]);

  const maxRevenue = Math.max(...chart.map((day) => day.revenue), 1);

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="loader" />
        <p>Loading dashboard statistics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-panel">
        <h2>Couldn't load the dashboard</h2>
        <p>{error}</p>
        <button type="button" className="btn btn-dark" onClick={load}><RefreshCw size={16} /> Retry</button>
      </div>
    );
  }

  const cards = [
    { label: "Total products", value: stats.products.total_products, icon: Package, tone: "coffee" },
    { label: "Available products", value: stats.products.available_products, icon: CheckCircle2, tone: "green" },
    { label: "Out of stock", value: stats.products.out_of_stock_products, icon: AlertTriangle, tone: "red" },
    { label: "Total orders", value: stats.orders.total_orders, icon: ShoppingBag, tone: "blue" },
    { label: "Pending orders", value: stats.orders.pending_orders, icon: Clock3, tone: "amber" },
    { label: "Completed orders", value: stats.orders.completed_orders, icon: CheckCircle2, tone: "green" },
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Dashboard</h1>
          <p>Live numbers from products and orders saved in MySQL.</p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-outline btn-small" onClick={load}><RefreshCw size={15} /> Refresh</button>
          <Link to="/admin/products/add" className="btn btn-dark btn-small"><PlusCircle size={15} /> Add product</Link>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div className="stat-card" key={label}>
            <div className={`stat-icon tone-${tone}`}><Icon size={20} /></div>
            <span>{label}</span>
            <strong>{Number(value || 0).toLocaleString("en-IN")}</strong>
            <small>{label === "Pending orders" ? "Waiting to be accepted" : label === "Out of stock" ? "Visible but unavailable" : "From the live database"}</small>
          </div>
        ))}

        <div className="stat-card stat-card-revenue">
          <div className="stat-icon tone-caramel"><IndianRupee size={20} /></div>
          <span>Total revenue</span>
          <strong>{formatRupees(stats.revenue.total_revenue_paise)}</strong>
          <small>Collected from paid, non-cancelled orders</small>
        </div>
      </div>

      <div className="dashboard-secondary">
        <div className="revenue-note">
          <span><TrendingUp size={18} /> Order value (not yet collected)</span>
          <strong>{formatRupees(stats.revenue.order_value_paise)}</strong>
        </div>
        <div className="revenue-note">
          <span><Clock3 size={18} /> Pending payments</span>
          <strong>{formatRupees(stats.revenue.pending_payment_paise)}</strong>
        </div>
        <div className="revenue-note">
          <span><ShoppingBag size={18} /> Today's orders</span>
          <strong>{stats.today.total_orders}</strong>
        </div>
        <div className="revenue-note">
          <span><IndianRupee size={18} /> Today's collected</span>
          <strong>{formatRupees(stats.today.revenue_paise)}</strong>
        </div>
        {stats.products.hidden_products > 0 && (
          <div className="revenue-note">
            <span><Package size={18} /> Hidden products</span>
            <strong>{stats.products.hidden_products}</strong>
          </div>
        )}
      </div>

      <div className="dashboard-grid">
        <section className="admin-card chart-card">
          <div className="admin-card-head">
            <div>
              <h2>Last 7 days</h2>
              <p>Collected revenue from actual orders</p>
            </div>
            <Link to="/admin/reports" className="text-link">Full report <ArrowRight size={15} /></Link>
          </div>

          <div className="bar-chart" role="img" aria-label="Revenue over the last seven days">
            {chart.map((day) => (
              <div className="bar-column" key={day.key}>
                <span className="bar-value">{day.revenue ? formatRupees(day.revenue) : "—"}</span>
                <div className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ height: `${day.revenue ? Math.max(6, Math.round((day.revenue / maxRevenue) * 100)) : 3}%` }}
                    title={`${day.orders} orders · ${formatRupees(day.revenue)}`}
                  />
                </div>
                <span className="bar-label">{day.label}</span>
              </div>
            ))}
          </div>
          {chart.every((day) => day.revenue === 0) && (
            <p className="chart-empty-note">No collected revenue in the last 7 days yet. Complete a cash order or verify an online payment.</p>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Top products</h2>
              <p>Based on non-cancelled orders</p>
            </div>
          </div>
          {stats.top_products.length === 0 ? (
            <p className="admin-empty-copy">No product sales recorded yet.</p>
          ) : (
            <div className="top-product-list">
              {stats.top_products.map((product, index) => (
                <div className="top-product" key={product.product_name}>
                  <span className="top-rank">{index + 1}</span>
                  <div>
                    <strong>{product.product_name}</strong>
                    <small>{product.qty_sold} sold</small>
                  </div>
                  <span>{formatRupees(product.revenue_paise)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>Recent orders</h2>
            <p>Newest orders saved in the database</p>
          </div>
          <Link to="/admin/orders" className="text-link">Manage orders <ArrowRight size={15} /></Link>
        </div>

        {stats.recent_orders.length === 0 ? (
          <div className="admin-empty-copy">
            <p>No orders yet. Orders placed by customers will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="align-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.order_number}</strong>
                      <small>{formatDate(order.created_at)}</small>
                    </td>
                    <td>
                      {order.customer_name}
                      <small>{order.customer_email}</small>
                    </td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      {order.payment_method}
                      <small>{order.payment_status}</small>
                    </td>
                    <td className="align-right"><strong>{formatRupees(order.total_paise)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
