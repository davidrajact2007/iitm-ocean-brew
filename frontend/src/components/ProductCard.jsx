import { useState } from "react";
import { Plus, ShoppingBag } from "lucide-react";
import { formatRupees, resolveImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

export default function ProductCard({ product }) {
  const { add } = useCart();
  const { show } = useToast();
  const { isAdmin } = useAuth();
  const [adding, setAdding] = useState(false);

  const available = Boolean(product.is_available);

  const handleAdd = async () => {
    if (!available || adding) return;
    if (isAdmin) {
      show("Admin accounts can manage products but cannot place customer orders.", "error");
      return;
    }

    setAdding(true);
    try {
      await add(product, 1);
      show(`${product.name} added to your cart`, "success");
    } catch (error) {
      show(error.message, "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className={`product-card${available ? "" : " is-unavailable"}`}>
      <div className="product-media">
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&q=80&auto=format&fit=crop";
          }}
        />
        <span className="product-category">{product.category_name}</span>
        <span className={`stock-pill ${available ? "in" : "out"}`}>
          <span className="status-dot" />
          {available ? "Available" : "Out of stock"}
        </span>
      </div>

      <div className="product-body">
        <div className="product-heading">
          <h3>{product.name}</h3>
          <strong className="product-price">{formatRupees(product.price_paise)}</strong>
        </div>
        <p>{product.description || "Freshly prepared at Ocean Brew."}</p>

        <div className="product-footer">
          <span className="product-note">{available ? "Ready at the counter" : "Check back soon"}</span>
          <button
            type="button"
            className="add-button"
            onClick={handleAdd}
            disabled={!available || adding}
            aria-label={`Add ${product.name} to cart`}
          >
            {adding ? <span className="button-spinner" /> : available ? <Plus size={17} /> : <ShoppingBag size={16} />}
            {adding ? "Adding" : available ? "Add" : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
}
