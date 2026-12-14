import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  ClipboardList,
  Coffee,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Package,
  PlusCircle,
  Settings,
  Store,
  Tags,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ScrollToTop from "../components/ScrollToTop";

const navItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/products", label: "Manage Products", icon: Package },
  { to: "/admin/products/add", label: "Add Product", icon: PlusCircle },
  { to: "/admin/categories", label: "Manage Categories", icon: Tags },
  { to: "/admin/orders", label: "Manage Orders", icon: ClipboardList },
  { to: "/admin/reports", label: "Sales Reports", icon: BarChart3 },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-shell">
      <ScrollToTop />

      <aside className={`admin-sidebar${sidebarOpen ? " is-open" : ""}`}>
        <div className="admin-brand-row">
          <Link to="/admin/dashboard" className="admin-brand">
            <span className="brand-mark brand-mark-caramel">
              <Coffee size={22} />
            </span>
            <span>
              <strong>Ocean Brew</strong>
              <small>Admin Console</small>
            </span>
          </Link>

          <button
            type="button"
            className="admin-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          <span className="admin-nav-label">Workspace</span>

          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/admin/products"}
              className={({ isActive }) =>
                `admin-nav-link${isActive ? " is-active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-store-link">
            <Store size={17} /> View storefront
          </Link>

          <div className="admin-account">
            <span className="admin-avatar">
              {(user?.name || "A").slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{user?.name || "Administrator"}</strong>
              <small>{user?.email}</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <LogOut size={17} /> Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <MenuIcon size={22} />
          </button>

          <div>
            <strong>Ocean Brew Admin</strong>
            <span>Product, category, order and sales management</span>
          </div>

          <Link to="/" className="admin-topbar-link">
            <Store size={16} /> Storefront
          </Link>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
