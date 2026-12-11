import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatRupees, resolveImageUrl } from "../services/api";

export default function Cart({ open, onClose }) {
  const { cart, updateQty, remove, clear, loading } = useCart();
  const { user } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [open, onClose]);

  if (!open) return null;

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
      show("Item removed from cart", "success");
    } catch (error) {
      show(error.message, "error");
    }
  };

  const handleClear = async () => {
    try {
      await clear();
      show("Cart cleared", "success");
    } catch (error) {
      show(error.message, "error");
    }
  };

  const goToCheckout = () => {
    onClose();
    if (!user || user.role !== "customer") {
      show("Log in as a customer to complete your order. Your cart will be saved.", "info");
      navigate("/login", { state: { from: location.pathname === "/cart" ? "/checkout" : "/checkout" } });
      return;
    }
    navigate("/checkout");
  };

  return (
    <div className="drawer-layer" role="presentation">
      <button type="button" className="drawer-backdrop" onClick={onClose} aria-label="Close cart" />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <header className="drawer-head">
          <div>
            <span className="eyebrow">Your order</span>
            <h2>Shopping cart <span>({cart.count})</span></h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close cart"><X size={20} /></button>
        </header>

        <div className="drawer-body">
          {loading ? (
            <div className="cart-empty">
              <span className="loader" />
              <p>Loading your cart…</p>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="cart-empty">
              <span className="empty-icon"><ShoppingBag size={30} /></span>
              <h3>Your cart is empty</h3>
              <p>Add a freshly brewed favourite to get started.</p>
              <Link to="/menu" className="btn btn-dark" onClick={onClose}>Browse the menu</Link>
            </div>
          ) : (
            <div className="cart-lines">
              {cart.items.map((item) => (
                <div className="cart-line" key={item.id}>
                  <img src={resolveImageUrl(item.image_url)} alt={item.name} />
                  <div className="cart-line-info">
                    <div className="cart-line-top">
                      <h3>{item.name}</h3>
                      <button type="button" className="remove-button" onClick={() => handleRemove(item)} aria-label={`Remove ${item.name}`}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p>{formatRupees(item.price_paise)} each</p>
                    {!item.is_available && <span className="cart-warning">Currently unavailable</span>}
                    <div className="cart-line-bottom">
                      <div className="qty-control">
                        <button type="button" onClick={() => handleQty(item, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity"><Minus size={14} /></button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => handleQty(item, item.quantity + 1)} disabled={item.quantity >= 20} aria-label="Increase quantity"><Plus size={14} /></button>
                      </div>
                      <strong>{formatRupees(item.price_paise * item.quantity)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <footer className="drawer-foot">
            <div className="cart-total-row">
              <span>Subtotal</span>
              <strong>{formatRupees(cart.subtotal_paise)}</strong>
            </div>
            <p className="cart-fine">Pickup is free at the Ocean Engineering counter.</p>
            <button type="button" className="btn btn-caramel btn-block btn-large" onClick={goToCheckout}>
              {user?.role === "customer" ? "Proceed to checkout" : "Log in to checkout"}
            </button>
            <div className="drawer-foot-links">
              <Link to="/cart" onClick={onClose}>View full cart</Link>
              <button type="button" onClick={handleClear}>Clear cart</button>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
