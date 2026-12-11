import { useEffect, useMemo, useState } from "react";
import { BarChart3, RefreshCw, TrendingUp } from "lucide-react";
import { api, formatRupees } from "../services/api";

const PERIODS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

export default function AdminReports() {
  const [period, setPeriod] = useState("daily");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (nextPeriod = period) => {
    setLoading(true);
    setError("");
    api(`/api/admin/reports/sales?period=${nextPeriod}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/api/admin/reports/sales?period=${period}`)
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period]);

  const chartRows = useMemo(() => {
    if (!data?.sales) return [];
    return [...data.sales].reverse().slice(-14);
  }, [data]);

  const maxGross = Math.max(...chartRows.map((row) => Number(row.gross_paise)), 1);

  const totals = useMemo(() => {
    if (!data?.sales) return { orders: 0, gross: 0, collected: 0 };
    return data.sales.reduce((sum, row) => ({
      orders: sum.orders + Number(row.total_orders || 0),
      gross: sum.gross + Number(row.gross_paise || 0),
      collected: sum.collected + Number(row.collected_paise || 0),
    }), { orders: 0, gross: 0, collected: 0 });
  }, [data]);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Reports</span>
          <h1>Sales reports</h1>
          <p>Revenue is calculated from orders stored in MySQL. Cancelled orders are excluded.</p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-outline btn-small" onClick={() => load()}><RefreshCw size={15} /> Refresh</button>
          <div className="period-switch">
            {PERIODS.map((item) => (
              <button key={item.id} type="button" className={period === item.id ? "is-active" : ""} onClick={() => setPeriod(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}

      {loading || !data ? (
        <div className="admin-loading"><span className="loader" /><p>Building sales report…</p></div>
      ) : (
        <>
          <div className="stat-grid report-stats">
            <div className="stat-card">
              <div className="stat-icon tone-blue"><BarChart3 size={20} /></div>
              <span>Orders in report</span>
              <strong>{totals.orders.toLocaleString("en-IN")}</strong>
              <small>All saved orders in this view</small>
            </div>
            <div className="stat-card">
              <div className="stat-icon tone-coffee"><TrendingUp size={20} /></div>
              <span>Gross order value</span>
              <strong>{formatRupees(totals.gross)}</strong>
              <small>Excludes cancelled orders</small>
            </div>
            <div className="stat-card">
              <div className="stat-icon tone-caramel"><BarChart3 size={20} /></div>
              <span>Collected revenue</span>
              <strong>{formatRupees(totals.collected)}</strong>
              <small>Paid, non-cancelled orders</small>
            </div>
          </div>

          <section className="admin-card report-chart-card">
            <div className="admin-card-head">
              <div>
                <h2>Revenue trend</h2>
                <p>Gross order value by {period === "daily" ? "day" : period === "weekly" ? "week" : "month"}</p>
              </div>
            </div>
            {chartRows.length === 0 ? (
              <p className="admin-empty-copy">No sales data yet. Reports will populate as orders are placed.</p>
            ) : (
              <div className="horizontal-chart">
                {chartRows.map((row, index) => (
                  <div className="horizontal-bar-row" key={`${row.period_label}-${index}`}>
                    <span className="horizontal-label">{String(row.period_label).slice(0, 10)}</span>
                    <div className="horizontal-track">
                      <span style={{ width: `${Math.max(2, Math.round((Number(row.gross_paise) / maxGross) * 100))}%` }} />
                    </div>
                    <strong>{formatRupees(row.gross_paise)}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="dashboard-grid">
            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Best sellers</h2>
                  <p>Ranked by quantity sold</p>
                </div>
              </div>
              {data.best_sellers.length === 0 ? (
                <p className="admin-empty-copy">No sales recorded yet.</p>
              ) : (
                <div className="top-product-list">
                  {data.best_sellers.map((product, index) => (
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

            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Payment breakdown</h2>
                  <p>Orders grouped by method and status</p>
                </div>
              </div>
              {data.payment_breakdown.length === 0 ? (
                <p className="admin-empty-copy">No payments recorded yet.</p>
              ) : (
                <div className="payment-breakdown">
                  {data.payment_breakdown.map((row, index) => (
                    <div className="payment-row" key={`${row.payment_method}-${row.payment_status}-${index}`}>
                      <div>
                        <strong>{row.payment_method}</strong>
                        <small>{row.payment_status}</small>
                      </div>
                      <span>{row.count} orders</span>
                      <strong>{formatRupees(row.total_paise)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>{PERIODS.find((item) => item.id === period)?.label} sales</h2>
                <p>Latest 30 rows returned by the database</p>
              </div>
            </div>
            {data.sales.length === 0 ? (
              <p className="admin-empty-copy">No sales data yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th className="align-right">Orders</th>
                      <th className="align-right">Gross value</th>
                      <th className="align-right">Collected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.sales.map((row, index) => (
                      <tr key={`${row.period_label}-${index}`}>
                        <td><strong>{String(row.period_label).slice(0, 10)}</strong></td>
                        <td className="align-right">{row.total_orders}</td>
                        <td className="align-right">{formatRupees(row.gross_paise)}</td>
                        <td className="align-right"><strong>{formatRupees(row.collected_paise)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
