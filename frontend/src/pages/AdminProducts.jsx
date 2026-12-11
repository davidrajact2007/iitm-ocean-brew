import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api, formatRupees, resolveImageUrl } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const { show } = useToast();

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([api("/api/admin/products"), api("/api/categories")])
      .then(([productData, categoryData]) => {
        setProducts(productData.products || []);
        setCategories(categoryData.categories || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch = !term ||
        product.name.toLowerCase().includes(term) ||
        (product.description || "").toLowerCase().includes(term);
      const matchesCategory = category === "all" || product.category_slug === category;
      const matchesStock = stock === "all" ||
        (stock === "available" && product.is_available) ||
        (stock === "out" && !product.is_available);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, category, stock]);

  const toggleAvailability = async (product) => {
    setBusyId(product.id);
    try {
      const data = await api(`/api/admin/products/${product.id}/availability`, {
        method: "PATCH",
        body: { is_available: !product.is_available },
      });
      setProducts((current) => current.map((row) => row.id === product.id ? data.product : row));
      show(data.message, "success");
    } catch (err) {
      show(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleVisibility = async (product) => {
    setBusyId(product.id);
    try {
      const data = await api(`/api/admin/products/${product.id}/visibility`, {
        method: "PATCH",
        body: { is_visible: !product.is_visible },
      });
      setProducts((current) => current.map((row) => row.id === product.id ? { ...row, is_visible: product.is_visible ? 0 : 1 } : row));
      show(data.message, "success");
    } catch (err) {
      show(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await api(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
      show(result.message, "success");
      setDeleteTarget(null);
      load();
    } catch (err) {
      show(err.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1>Manage products</h1>
          <p>Add items, update prices, replace images and control availability.</p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-outline btn-small" onClick={load}><RefreshCw size={15} /> Refresh</button>
          <Link to="/admin/products/add" className="btn btn-dark btn-small"><Plus size={16} /> Add product</Link>
        </div>
      </div>

      <div className="admin-filter-bar">
        <label className="search-field search-field-compact">
          <Search size={17} />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products…" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>}
        </label>

        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
        </select>

        <select value={stock} onChange={(event) => setStock(event.target.value)} aria-label="Filter by availability">
          <option value="all">All availability</option>
          <option value="available">Available</option>
          <option value="out">Out of stock</option>
        </select>

        <span className="filter-count">{filtered.length} of {products.length} products</span>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}

      {loading ? (
        <div className="admin-loading"><span className="loader" /><p>Loading products…</p></div>
      ) : products.length === 0 ? (
        <div className="empty-panel">
          <h2>No products yet</h2>
          <p>Add your first product to make it appear on the customer menu.</p>
          <Link to="/admin/products/add" className="btn btn-dark"><Plus size={16} /> Add product</Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-panel">
          <h2>No matching products</h2>
          <p>Try a different search or filter.</p>
          <button type="button" className="btn btn-outline" onClick={() => { setSearch(""); setCategory("all"); setStock("all"); }}>Reset filters</button>
        </div>
      ) : (
        <section className="admin-card product-table-card">
          <div className="table-wrap">
            <table className="admin-table product-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Availability</th>
                  <th>Menu</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="table-product">
                        <img src={resolveImageUrl(product.image_url)} alt="" />
                        <div>
                          <strong>{product.name}</strong>
                          <small>{product.description}</small>
                        </div>
                      </div>
                    </td>
                    <td><span className="soft-tag">{product.category_name}</span></td>
                    <td><strong>{formatRupees(product.price_paise)}</strong></td>
                    <td>
                      <button
                        type="button"
                        className={`stock-toggle ${product.is_available ? "is-in" : "is-out"}`}
                        onClick={() => toggleAvailability(product)}
                        disabled={busyId === product.id}
                        title={product.is_available ? "Mark out of stock" : "Mark available"}
                      >
                        {product.is_available ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                        {product.is_available ? "Available" : "Out of stock"}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`visibility-toggle ${product.is_visible ? "is-visible" : ""}`}
                        onClick={() => toggleVisibility(product)}
                        disabled={busyId === product.id}
                        title={product.is_visible ? "Hide from menu" : "Show on menu"}
                      >
                        {product.is_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                        {product.is_visible ? "Visible" : "Hidden"}
                      </button>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link to={`/admin/products/${product.id}/edit`} className="icon-button" title="Edit product"><Pencil size={16} /></Link>
                        <button type="button" className="icon-button icon-button-danger" title="Delete product" onClick={() => setDeleteTarget(product)}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {deleteTarget && (
        <div className="modal-layer">
          <button type="button" className="modal-backdrop" onClick={() => !deleting && setDeleteTarget(null)} aria-label="Cancel" />
          <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <span className="confirm-icon"><Trash2 size={22} /></span>
            <h2 id="delete-title">Delete “{deleteTarget.name}”?</h2>
            <p>
              This removes the product from the menu. If the product already has order
              history, it will be hidden instead of permanently deleted.
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? <><span className="button-spinner" /> Deleting…</> : "Delete product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
