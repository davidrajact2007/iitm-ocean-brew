import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootstrapAvailable, setBootstrapAvailable] = useState(false);
  const { user, loading: authLoading, login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Admin Login | IITM Ocean Brew";
    return () => { document.title = "IITM Ocean Brew | Coffee, Tea & Snacks"; };
  }, []);

  useEffect(() => {
    api("/api/auth/admin/bootstrap-status", { auth: false })
      .then((data) => setBootstrapAvailable(Boolean(data.available)))
      .catch(() => setBootstrapAvailable(false));
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await api("/api/auth/admin/login", {
        method: "POST",
        auth: false,
        body: { email: email.trim(), password, remember },
      });
      login({ token: data.token, user: data.user, remember });
      show("Admin sign-in successful.", "success");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-glow" aria-hidden="true" />
      <div className="admin-auth-grid">
        <section className="admin-auth-info">
          <Link to="/" className="admin-auth-back"><ArrowLeft size={16} /> Back to storefront</Link>

          <div className="admin-auth-brand">
            <span className="brand-mark brand-mark-caramel">☕</span>
            <span>
              <strong>IITM OCEAN BREW</strong>
              <small>Owner & staff console</small>
            </span>
          </div>

          <div className="admin-auth-copy">
            <span className="eyebrow eyebrow-light">Restricted access</span>
            <h1>Run the counter, not the chaos.</h1>
            <p>
              Manage the live menu, upload product images, set official prices,
              control availability and keep every order moving.
            </p>
          </div>

          <div className="admin-auth-features">
            <div><ShieldCheck size={19} /><span><strong>Role-checked access</strong><small>Every admin API verifies the admin account in MySQL.</small></span></div>
            <div><LockKeyhole size={19} /><span><strong>Hashed passwords</strong><small>Admin passwords are stored with bcrypt, never in plain text.</small></span></div>
          </div>

          <p className="admin-auth-note">Only authorised shop staff should sign in here.</p>
        </section>

        <section className="admin-auth-panel">
          <div className="admin-auth-form-wrap">
            <div className="auth-form-head">
              <span className="eyebrow">Admin login</span>
              <h1>Staff sign in</h1>
              <p>Use the admin account created during setup.</p>
            </div>

            {error && <div className="form-alert form-alert-error" role="alert">{error}</div>}

            <form onSubmit={submit} className="auth-form" noValidate>
              <div className="form-field">
                <label htmlFor="admin-email">Admin email</label>
                <div className="input-with-icon">
                  <Mail size={18} />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    placeholder="owner@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="admin-password">Password</label>
                <div className="input-with-icon input-with-action">
                  <LockKeyhole size={18} />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <label className="checkbox-field">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <span>Keep me signed in on this device</span>
              </label>

              <button type="submit" className="btn btn-caramel btn-block btn-large" disabled={loading}>
                {loading ? <><span className="button-spinner" /> Signing in…</> : <>Open admin dashboard <ArrowRight size={17} /></>}
              </button>
            </form>

            <div className={`admin-auth-help${bootstrapAvailable ? " admin-auth-help-accent" : ""}`}>
              <strong>{bootstrapAvailable ? "First-time setup is available" : "Need to reset the admin password?"}</strong>
              {bootstrapAvailable ? (
                <p>
                  No admin account exists yet.{" "}
                  <Link to="/admin/setup">Create the first admin</Link> to unlock
                  the dashboard. The setup page disables itself afterwards.
                </p>
              ) : (
                <p>
                  Ask the shop owner to run <code>npm run admin:create</code> in
                  the backend folder. That secure CLI reset uses{" "}
                  <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> from{" "}
                  <code>.env</code>. There is no insecure email-reset link.
                </p>
              )}
            </div>

            <p className="auth-switch">
              Looking to order? <Link to="/login">Customer login</Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
