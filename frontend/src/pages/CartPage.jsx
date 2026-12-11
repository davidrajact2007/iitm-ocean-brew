import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { formatRupees, resolveImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function CartPage() {
  const { cart, loading, updateQty, remove, clear } = useCart();
  const { user } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Shopping Cart | IITM Ocean Brew";
    return () => { document.title = "IITM Ocean Brew | Coffee, Tea & Snacks"; };
  }, []);

  const handleQty = async (item, quantity) => {
    try {
      await updateQty(item, quantity);
    } catch (error) {
      show(error.message, "error");
    }
  };

  const handleRemove = async (item) => {
    try {
      await remove(item);
      show(`${item.name} removed from your cart`, "success");
    } catch (error) {
      show(error.message, "error");
    }
  };

  const handleClear = async () => {
    setBusy(true);
    try {
      await clear();
      show("Your cart is now empty", "success");
    } catch (error) {
      show(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const goCheckout = () => {
    if (!user) {
      show("Please log in to complete your order. Your cart is saved.", "info");
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    navigate("/checkout");
  };

  const unavailableItems = cart.items.filter((item) => !item.is_available);

  return (
    <div className="cart-page">
      <section className="page-hero page-hero-compact">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">Your order</span>
          <h1>Shopping cart</h1>
          <p>Review your items, adjust quantities and head to checkout.</p>
        </div>
      </section>

      <div className="container cart-page-grid">
        <section className="cart-page-main">
          <div className="cart-page-head">
            <h2>
              {loading ? "Loading your cart…" : `${cart.count} ${cart.count === 1 ? "item" : "items"} in your cart`}
            </h2>
            {cart.items.length > 0 && (
              <button type="button" className="text-button" onClick={handleClear} disabled={busy}>
                Clear cart
              </button>
            )}
          </div>

          {loading ? (
            <div className="empty-panel">
              <span className="loader" />
              <p>Loading your cart…</p>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="empty-panel">
              <span className="empty-icon"><ShoppingBag size={32} /></span>
              <h3>Your cart is empty</h3>
              <p>Browse the menu and add a freshly brewed favourite.</p>
              <Link to="/menu" className="btn btn-dark">Browse the menu <ArrowRight size={16} /></Link>
            </div>
          ) : (
            <div className="cart-page-lines">
              {cart.items.map((item) => (
                <article className="cart-page-line" key={item.id}>
                  <img src={resolveImageUrl(item.image_url)} alt={item.name} />
                  <div className="cart-page-line-info">
                    <div className="cart-page-line-top">
                      <div>
                        <h3>{item.name}</h3>
                        <p>{formatRupees(item.price_paise)} each</p>
                        {!item.is_available && <span className="cart-warning">Currently unavailable — remove to continue</span>}
                      </div>
                      <button
                        type="button"
                        className="remove-button"
                        onClick={() => handleRemove(item)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="cart-page-line-bottom">
                      <div className="qty-control">
                        <button type="button" onClick={() => handleQty(item, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity"><Minus size={14} /></button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => handleQty(item, item.quantity + 1)} disabled={item.quantity >= 20} aria-label="Increase quantity"><Plus size={14} /></button>
                      </div>
                      <strong>{formatRupees(item.price_paise * item.quantity)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {cart.items.length > 0 && (
            <Link to="/menu" className="text-link cart-continue">Continue shopping <ArrowRight size={15} /></Link>
          )}
        </section>

        <aside className="cart-summary">
          <h2>Order summary</h2>
          <div className="summary-row">
            <span>Subtotal ({cart.count} items)</span>
            <strong>{formatRupees(cart.subtotal_paise)}</strong>
          </div>
          <div className="summary-row">
            <span>Pickup at counter</span>
            <strong className="text-green">Free</strong>
          </div>
          <div className="summary-divider" />
          <div className="summary-row summary-total">
            <span>Total</span>
            <strong>{formatRupees(cart.total_paise)}</strong>
          </div>
          <p className="summary-note">
            <ShieldCheck size={15} /> Final prices are recalculated securely by the server at checkout.
          </p>
          <button
            type="button"
            className="btn btn-caramel btn-block btn-large"
            onClick={goCheckout}
            disabled={cart.items.length === 0 || unavailableItems.length > 0 || busy}
          >
            {user ? <>Proceed to checkout <ArrowRight size={17} /></> : <><Lock size={16} /> Log in to checkout</>}
          </button>
          {unavailableItems.length > 0 && (
            <p className="summary-warning">Remove unavailable items before checking out.</p>
          )}
          {!user && (
            <p className="summary-note">
              New here? <Link to="/register" className="text-link-inline">Create an account</Link> — your cart will be saved.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
