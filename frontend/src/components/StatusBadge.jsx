import { ORDER_STATUS_LABELS } from "../services/api";

export default function StatusBadge({ status, children }) {
  const key = String(status || "").toLowerCase();
  return (
    <span className={`status-badge status-${key}`}>
      <span className="status-dot" />
      {children || ORDER_STATUS_LABELS[status] || status || "Unknown"}
    </span>
  );
}
