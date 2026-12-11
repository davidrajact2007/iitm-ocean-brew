import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Coffee,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Cart from "./Cart";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/menu", label: "Menu" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { user, isAdmin, isCustomer, logout } = useAuth();
  const { cart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setCartOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <>
      <div className="announcement">
        <span>Mon–Fri 8 AM–8 PM · Sat 9 AM–6 PM</span>
        <span className="announcement-dot" aria-hidden="true" />
        <span>Ocean Engineering Dept, IIT Madras</span>
      </div>

      <header className="site-header">
        <div className="container nav-shell">
          <Link to="/" className="brand" aria-label="IITM Ocean Brew home">
            <span className="brand-mark"><Coffee size={23} strokeWidth={1.9} /></span>
            <span className="brand-copy">
              <strong>IITM OCEAN BREW</strong>
              <small>Ocean Engineering · IIT Madras</small>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link${isActive ? " is-active" : ""}`}
              >
                {link.label}
              </NavLink>
            ))}
            {isCustomer && <NavLink to="/orders" className={({ isActive }) => `nav-link${isActive ? " is-active" : ""}`}>My Orders</NavLink>}
            {isAdmin && <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-link${isActive ? " is-active" : ""}`}>Dashboard</NavLink>}
          </nav>

          <div className="nav-actions">
            {!isAdmin && (
              <button type="button" className="icon-cart" onClick={() => setCartOpen(true)} aria-label={`Open cart with ${cart.count} items`}>
                <ShoppingBag size={20} />
                {cart.count > 0 && <span className="cart-count">{cart.count > 99 ? "99+" : cart.count}</span>}
              </button>
            )}

            {user ? (
              <div className="nav-user">
                <span className="nav-user-name">
                  <UserRound size={16} />
                  {user.name.split(" ")[0]}
                </span>
                {isAdmin && (
                  <Link to="/admin/dashboard" className="btn btn-small btn-outline">
                    <LayoutDashboard size={15} /> Admin
                  </Link>
                )}
                <button type="button" className="btn btn-small btn-dark" onClick={handleLogout}>
                  <LogOut size={15} /> Logout
                </button>
              </div>
            ) : (
              <div className="nav-auth">
                <Link to="/login" className="nav-text-link">Login</Link>
                <Link to="/register" className="btn btn-small btn-dark">Join us</Link>
              </div>
            )}

            <button
              type="button"
              className="mobile-toggle"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={23} /> : <MenuIcon size={23} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mobile-menu">
            <nav>
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end}>{link.label}</NavLink>
              ))}
              {isCustomer && <NavLink to="/orders">My Orders</NavLink>}
              {isAdmin && <NavLink to="/admin/dashboard">Dashboard</NavLink>}
              {!isAdmin && (
                <button type="button" onClick={() => { setMobileOpen(false); setCartOpen(true); }}>
                  Cart ({cart.count})
                </button>
              )}
            </nav>
            <div className="mobile-menu-actions">
              {user ? (
                <button type="button" className="btn btn-dark btn-block" onClick={handleLogout}>
                  <LogOut size={16} /> Logout
                </button>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline btn-block">Login</Link>
                  <Link to="/register" className="btn btn-dark btn-block">Create account</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <Cart open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
