const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "oceanbrew_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function storeToken(token, remember = false) {
  clearStoredToken();
  if (remember) localStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

/**
 * Replaces the active token without changing where it is stored. Used after a
 * password change so the current tab keeps working while older tokens expire.
 */
export function replaceStoredToken(token) {
  if (localStorage.getItem(TOKEN_KEY)) localStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.setItem(TOKEN_KEY, token);
}

/**
 * Small fetch wrapper. JSON by default, FormData automatically supported.
 * Never puts credentials in frontend code: the token is issued by the API.
 */
export async function api(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    auth = true,
    ...rest
  } = options;

  const finalHeaders = { ...headers };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (!isForm && body !== undefined) finalHeaders["Content-Type"] = "application/json";

  const token = auth ? getStoredToken() : null;
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
      ...rest,
    });
  } catch {
    throw new Error("Cannot reach the server. Make sure the backend is running on port 5000.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;

    if (response.status === 401 && auth) {
      clearStoredToken();
      window.dispatchEvent(new Event("oceanbrew:auth-expired"));
    }
    throw error;
  }

  return data;
}

export function formatRupees(paise) {
  const amount = Number(paise || 0) / 100;
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function resolveImageUrl(url) {
  if (!url) {
    return "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&q=80&auto=format&fit=crop";
  }
  if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${API_BASE}${url}`;
}

export function formatDate(value, withTime = true) {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export const ORDER_STATUS_LABELS = {
  PLACED: "Placed",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  READY: "Ready",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export { API_BASE };
