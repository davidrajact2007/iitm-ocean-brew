import { useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { api, formatDate, formatRupees, ORDER_STATUS_LABELS } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";

const STATUSES = ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"];

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [updating, setUpdating] = useState(false);
  const { show } = useToast();

  const loadOrders = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filter) params.set("status", filter);
      if (search.trim()) params.set("search", search.trim());
      const data = await api(`/api/admin/orders${params.toString() ? `?${params.toString()}` : ""}`);
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => loadOrders(), 300);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, search]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    api(`/api/admin/orders/${selectedId}`)
      .then((data) => {
        if (!active) return;
        setSelected(data.order);
        setNextStatus(data.order.status);
        setCancelReason(data.order.cancel_reason || "");
      })
      .catch((err) => {
        if (active) show(err.message, "error");
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => { active = false; };
  }, [selectedId, show]);

  const updateStatus = async () => {
    if (!selected || !nextStatus) return;
    if (nextStatus === selected.status) {
      show("Choose a different status to update.", "info");
      return;
    }
    if (nextStatus === "CANCELLED" && !cancelReason.trim()) {
      show("Please add a short cancellation reason.", "error");
      return;
    }

    setUpdating(true);
    try {
      const data = await api(`/api/admin/orders/${selected.id}/status`, {
        method: "PATCH",
        body: { status: nextStatus, cancel_reason: nextStatus === "CANCELLED" ? cancelReason.trim() : undefined },
      });
      show(data.message, "success");
      const refreshed = await api(`/api/admin/orders/${selected.id}`);
      setSelected(refreshed.order);
      setNextStatus(refreshed.order.status);
      await loadOrders(false);
    } catch (err) {
      show(err.message, "error");
    } finally {
      setUpdating(false);
    }
  };

  const openOrder = (id) => {
    setSelectedId(id);
    setNextStatus("");
    setCancelReason("");
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Orders</span>
          <h1>Manage orders</h1>
          <p>Review incoming orders, update preparation status and complete pickups.</p>
        </div>
        <button type="button" className="btn btn-outline btn-small" onClick={() => loadOrders()}><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="orders-toolbar">
        <label className="search-field search-field-compact">
          <Search size={17} />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order number, customer…" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>}
        </label>

        <div className="status-filter">
          <button type="button" className={!filter ? "is-active" : ""} onClick={() => setFilter("")}>All</button>
          {STATUSES.map((status) => (
            <button key={status} type="button" className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>
              {ORDER_STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}

      <div className="orders-layout">
        <section className="admin-card orders-list-card">
          <div className="admin-card-head">
            <div>
              <h2>Orders</h2>
              <p>{orders.length} {orders.length === 1 ? "order" : "orders"} matching your filters</p>
            </div>
          </div>

          {loading ? (
            <div className="admin-loading compact"><span className="loader" /><p>Loading orders…</p></div>
          ) : orders.length === 0 ? (
            <div className="admin-empty-copy">
              <ClipboardList size={26} />
              <p>No orders found. Customer orders will appear here after checkout.</p>
            </div>
          ) : (
            <div className="order-list">
              {orders.map((order) => (
                <button
                  type="button"
                  key={order.id}
                  className={`order-row${selectedId === order.id ? " is-selected" : ""}`}
                  onClick={() => openOrder(order.id)}
                >
                  <div className="order-row-top">
                    <span className="order-number">{order.order_number}</span>
                    <strong>{formatRupees(order.total_paise)}</strong>
                  </div>
                  <div className="order-row-meta">
                    <span><UserRound size={14} /> {order.customer_name}</span>
                    <span><ShoppingBag size={14} /> {order.payment_method}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <span className="order-row-date">{formatDate(order.created_at)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <aside className="admin-card order-detail-card">
          {!selectedId ? (
            <div className="order-detail-empty">
              <ClipboardList size={30} />
              <h2>Select an order</h2>
              <p>Choose an order from the list to see items and update its status.</p>
            </div>
          ) : detailLoading || !selected ? (
            <div className="admin-loading compact"><span className="loader" /><p>Loading order…</p></div>
          ) : (
            <>
              <div className="order-detail-head">
                <div>
                  <span className="eyebrow">Order detail</span>
                  <h2>{selected.order_number}</h2>
                  <p>{formatDate(selected.created_at)}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="order-customer">
                <h3>Customer</h3>
                <p><strong>{selected.customer_name}</strong><br />{selected.customer_email}<br />{selected.customer_phone || "No phone provided"}</p>
              </div>

              <div className="order-items">
                <h3>Items</h3>
                {selected.items?.map((item) => (
                  <div className="order-item-row" key={item.id}>
                    <span>{item.product_name} <small>× {item.quantity}</small></span>
                    <strong>{formatRupees(item.line_total_paise)}</strong>
                  </div>
                ))}
                <div className="order-total-row">
                  <span>Total</span>
                  <strong>{formatRupees(selected.total_paise)}</strong>
                </div>
              </div>

              <div className="order-payment-info">
                <div><span>Payment method</span><strong>{selected.payment_method}</strong></div>
                <div><span>Payment status</span><strong>{selected.payment_status}</strong></div>
                {selected.note && <div><span>Customer note</span><strong>{selected.note}</strong></div>}
                {selected.cancel_reason && <div><span>Cancellation reason</span><strong>{selected.cancel_reason}</strong></div>}
              </div>

              {["COMPLETED", "CANCELLED"].includes(selected.status) ? (
                <div className="info-note info-note-success">
                  <p>This order is {selected.status.toLowerCase()} and can no longer be updated.</p>
                </div>
              ) : (
                <div className="order-status-form">
                  <h3>Update status</h3>
                  <p>Move the order through preparation, then mark it completed at pickup.</p>
                  <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
                    {STATUSES.map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>)}
                  </select>

                  {nextStatus === "CANCELLED" && (
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(event) => setCancelReason(event.target.value)}
                      placeholder="Reason for cancellation"
                      maxLength={255}
                    />
                  )}

                  <button type="button" className="btn btn-dark btn-block" onClick={updateStatus} disabled={updating}>
                    {updating ? <><span className="button-spinner" /> Updating…</> : "Save status"}
                  </button>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
