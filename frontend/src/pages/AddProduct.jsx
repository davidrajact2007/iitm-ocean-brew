import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Info,
  Save,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { api, formatRupees, resolveImageUrl } from "../services/api";
import { useToast } from "../context/ToastContext";

const EMPTY_FORM = {
  name: "",
  description: "",
  price_rupees: "",
  category_id: "",
  is_available: true,
};

export default function AddProduct() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { show } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [existingImage, setExistingImage] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    let active = true;
    const requests = [api("/api/categories")];

    if (isEdit) {
      requests.push(api(`/api/admin/products/${id}`));
    }

    Promise.all(requests)
      .then(([categoryData, productData]) => {
        if (!active) return;
        setCategories(categoryData.categories || []);

        if (productData?.product) {
          const product = productData.product;
          setForm({
            name: product.name || "",
            description: product.description || "",
            price_rupees: String(Number(product.price_paise) / 100),
            category_id: String(product.category_id),
            is_available: Boolean(product.is_available),
          });
          setExistingImage(product.image_url || "");
        } else {
          const firstCategory = categoryData.categories?.[0];
          if (firstCategory) {
            setForm((current) => ({ ...current, category_id: String(firstCategory.id) }));
          }
        }
      })
      .catch((err) => setServerError(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  useEffect(() => {
    if (!imageFile) {
      setPreview("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const imageSrc = preview || (existingImage ? resolveImageUrl(existingImage) : "");

  const pricePreview = useMemo(() => {
    const amount = Number(form.price_rupees);
    if (!Number.isFinite(amount) || amount <= 0) return "₹0";
    return formatRupees(Math.round(amount * 100));
  }, [form.price_rupees]);

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setServerError("");
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      setErrors((current) => ({ ...current, image: "Choose a JPG, PNG, WEBP or GIF image." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: "Image must be smaller than 5 MB." }));
      return;
    }

    setImageFile(file);
    setErrors((current) => ({ ...current, image: "" }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Product name must be at least 2 characters.";
    if (form.description.trim().length < 10) next.description = "Please write at least 10 characters of description.";
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(form.price_rupees.trim()) || Number(form.price_rupees) <= 0) {
      next.price_rupees = "Enter a valid price greater than ₹0 with up to 2 decimal places.";
    } else if (Number(form.price_rupees) > 100000) {
      next.price_rupees = "Price cannot exceed ₹1,00,000.";
    }
    if (!form.category_id) next.category_id = "Select a category.";
    if (!isEdit && !imageFile) next.image = "Upload a product image.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSaving(true);
    try {
      const body = new FormData();
      body.append("name", form.name.trim());
      body.append("description", form.description.trim());
      body.append("price_rupees", form.price_rupees.trim());
      body.append("category_id", form.category_id);
      body.append("is_available", form.is_available ? "true" : "false");
      // Keep the existing visibility on edit; only new products default to visible.
      if (!isEdit) body.append("is_visible", "true");
      if (imageFile) body.append("image", imageFile);

      const data = await api(isEdit ? `/api/admin/products/${id}` : "/api/admin/products", {
        method: isEdit ? "PUT" : "POST",
        body,
      });

      show(data.message || (isEdit ? "Product updated." : "Product added."), "success");
      navigate("/admin/products", { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="admin-loading"><span className="loader" /><p>Loading product…</p></div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <Link to="/admin/products" className="back-link"><ArrowLeft size={15} /> Back to products</Link>
          <h1>{isEdit ? "Edit product" : "Add product"}</h1>
          <p>{isEdit ? "Update pricing, details, availability or replace the image." : "Create a product and publish it to the customer menu."}</p>
        </div>
      </div>

      {serverError && <div className="form-alert form-alert-error" role="alert">{serverError}</div>}

      <form onSubmit={submit} className="product-form-layout" noValidate>
        <div className="product-form-main">
          <section className="admin-card form-card">
            <div className="form-card-head">
              <h2>Product details</h2>
              <p>The name, description and price customers will see.</p>
            </div>

            <div className="form-field">
              <label htmlFor="product-name">Product name <span>*</span></label>
              <input
                id="product-name"
                type="text"
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Cappuccino"
                maxLength={120}
              />
              <div className="field-meta"><span>{form.name.length}/120</span></div>
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="product-description">Description <span>*</span></label>
              <textarea
                id="product-description"
                rows={4}
                value={form.description}
                onChange={set("description")}
                placeholder="Freshly prepared creamy cappuccino with a velvety milk foam finish."
                maxLength={2000}
              />
              <div className="field-meta"><span>{form.description.length}/2000</span></div>
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="product-price">Price in ₹ <span>*</span></label>
                <div className="price-input">
                  <span>₹</span>
                  <input
                    id="product-price"
                    type="number"
                    min="0.01"
                    max="100000"
                    step="0.01"
                    value={form.price_rupees}
                    onChange={set("price_rupees")}
                    placeholder="90.00"
                  />
                </div>
                <div className="field-meta"><span>Official price used at checkout</span><strong>{pricePreview}</strong></div>
                {errors.price_rupees && <span className="field-error">{errors.price_rupees}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="product-category">Category <span>*</span></label>
                <select id="product-category" value={form.category_id} onChange={set("category_id")}>
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                {errors.category_id && <span className="field-error">{errors.category_id}</span>}
              </div>
            </div>
          </section>

          <section className="admin-card form-card">
            <div className="form-card-head">
              <h2>Product image</h2>
              <p>Upload from your computer. Only JPG, PNG, WEBP or GIF up to 5 MB.</p>
            </div>

            <div className="image-uploader">
              <div className="image-drop-preview">
                {imageSrc ? (
                  <>
                    <img src={imageSrc} alt="Product preview" />
                    <span className="image-change-hint">Choose another file to replace</span>
                  </>
                ) : (
                  <div className="image-placeholder">
                    <ImagePlus size={28} />
                    <strong>No image selected</strong>
                    <small>Upload a clear, appetising photo of the product.</small>
                  </div>
                )}
              </div>

              <div className="image-upload-actions">
                <label className="btn btn-outline file-button">
                  <UploadCloud size={17} /> {imageSrc ? "Replace image" : "Upload image"}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFile} hidden />
                </label>
                {imageFile && (
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setImageFile(null)}>Discard selection</button>
                )}
                <p className="upload-help">
                  {imageFile ? `${imageFile.name} · ${(imageFile.size / 1024).toFixed(0)} KB` : "This image is stored by the backend or Cloudinary and shown on the customer menu."}
                </p>
                {errors.image && <span className="field-error">{errors.image}</span>}
              </div>
            </div>
          </section>

          <section className="admin-card form-card">
            <div className="form-card-head">
              <h2>Availability</h2>
              <p>Customers can always see the item, but cannot order it when out of stock.</p>
            </div>

            <div className="availability-options">
              <label className={form.is_available ? "availability-option is-selected" : "availability-option"}>
                <input type="radio" name="availability" checked={form.is_available} onChange={() => setForm((current) => ({ ...current, is_available: true }))} />
                <CheckCircle2 size={20} />
                <span><strong>Available</strong><small>Show as in stock and orderable</small></span>
              </label>
              <label className={!form.is_available ? "availability-option is-selected" : "availability-option"}>
                <input type="radio" name="availability" checked={!form.is_available} onChange={() => setForm((current) => ({ ...current, is_available: false }))} />
                <XCircle size={20} />
                <span><strong>Out of stock</strong><small>Visible, but cannot be ordered</small></span>
              </label>
            </div>
          </section>

          <div className="form-actions">
            <button type="submit" className="btn btn-dark btn-large" disabled={saving}>
              {saving ? <><span className="button-spinner" /> Saving product…</> : <><Save size={17} /> {isEdit ? "Save changes" : "Save product"}</>}
            </button>
            <button type="button" className="btn btn-outline btn-large" onClick={() => navigate("/admin/products")} disabled={saving}>Cancel</button>
          </div>
        </div>

        <aside className="product-form-aside">
          <section className="admin-card preview-card">
            <div className="form-card-head">
              <h2>Customer preview</h2>
              <p>How this item will appear on the menu.</p>
            </div>
            <article className="mini-product-card">
              <div className="mini-product-media">
                {imageSrc ? <img src={imageSrc} alt="" /> : <div className="mini-product-placeholder"><ImagePlus size={24} /></div>}
                <span className="product-category">{categories.find((c) => String(c.id) === String(form.category_id))?.name || "Category"}</span>
                <span className={`stock-pill ${form.is_available ? "in" : "out"}`}><span className="status-dot" />{form.is_available ? "Available" : "Out of stock"}</span>
              </div>
              <div className="product-body">
                <div className="product-heading">
                  <h3>{form.name || "Product name"}</h3>
                  <strong className="product-price">{pricePreview}</strong>
                </div>
                <p>{form.description || "Your product description will appear here."}</p>
                <div className="product-footer">
                  <span className="product-note">{form.is_available ? "Ready at the counter" : "Check back soon"}</span>
                  <span className={`add-button${form.is_available ? "" : " is-disabled"}`}>{form.is_available ? "Add" : "Sold out"}</span>
                </div>
              </div>
            </article>
          </section>

          <div className="info-note">
            <Info size={17} />
            <p>Only the admin account can set prices or upload images. The price saved here is the official price used by the backend at checkout.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
