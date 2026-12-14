import { useEffect, useState } from "react";
import { Pencil, Plus, Tags, RefreshCw, Power } from "lucide-react";
import { api } from "../services/api";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    display_order: 0,
  });

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const data = await api("/api/admin/categories");
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message || "Unable to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm({ name: "", description: "", display_order: 0 });
  }

  function editCategory(category) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description || "",
      display_order: category.display_order ?? 0,
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...form,
        display_order: Number(form.display_order),
      };

      if (editingId) {
        await api(`/api/admin/categories/${editingId}`, {
          method: "PUT",
          body: payload,
        });
        setSuccess("Category updated successfully.");
      } else {
        await api("/api/admin/categories", {
          method: "POST",
          body: payload,
        });
        setSuccess("Category created successfully.");
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category) {
    const nextStatus = Number(category.is_active) === 1 ? 0 : 1;

    setError("");
    setSuccess("");

    try {
      await api(`/api/admin/categories/${category.id}/status`, {
        method: "PATCH",
        body: { is_active: nextStatus },
      });

      setSuccess(
        nextStatus ? "Category activated." : "Category deactivated."
      );

      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to update category");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Manage Categories</h1>
          <p>Create and organize your coffee shop menu categories.</p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={loadCategories}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && <div className="form-alert error">{error}</div>}
      {success && <div className="form-alert success">{success}</div>}

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>
            <Tags size={19} />
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Category Name *</label>
            <input
              type="text"
              value={form.name}
              maxLength={80}
              placeholder="Example: Hot Coffee"
              required
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </div>

          <div className="form-field">
            <label>Description</label>
            <textarea
              value={form.description}
              maxLength={255}
              placeholder="Describe this category"
              rows={3}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div className="form-field">
            <label>Display Order</label>
            <input
              type="number"
              min="0"
              max="100000"
              value={form.display_order}
              onChange={(e) =>
                setForm({ ...form, display_order: e.target.value })
              }
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              <Plus size={16} />
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Category"
                  : "Create Category"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>All Categories ({categories.length})</h2>
        </div>

        {loading ? (
          <p>Loading categories...</p>
        ) : categories.length === 0 ? (
          <p>No categories yet. Create your first category above.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <strong>{category.name}</strong>
                    </td>

                    <td>{category.description || "—"}</td>

                    <td>{category.display_order}</td>

                    <td>
                      <span
                        className={
                          Number(category.is_active) === 1
                            ? "status-badge status-success"
                            : "status-badge status-danger"
                        }
                      >
                        {Number(category.is_active) === 1
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => editCategory(category)}
                          title="Edit category"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => toggleStatus(category)}
                          title={
                            Number(category.is_active) === 1
                              ? "Deactivate"
                              : "Activate"
                          }
                        >
                          <Power size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
