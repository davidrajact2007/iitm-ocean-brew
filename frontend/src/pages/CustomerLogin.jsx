import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function CustomerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || "/";

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        auth: false,
        body: { email: email.trim(), password, remember },
      });
      login({ token: data.token, user: data.user, remember });
      show(`Welcome back, ${data.user.name.split(" ")[0]}!`, "success");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <img
          src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1300&q=85&auto=format&fit=crop"
          alt="Fresh coffee being poured"
        />
        <div className="auth-visual-overlay" />
        <Link to="/" className="auth-brand">
          <span className="brand-mark brand-mark-light">☕</span>
          <span><strong>IITM OCEAN BREW</strong><small>Ocean Engineering · IIT Madras</small></span>
        </Link>
        <div className="auth-quote">
          <span className="eyebrow eyebrow-light">Welcome back</span>
          <h2>Your usual is waiting.</h2>
          <p>Log in to reorder favourites, track pickups and keep your cart saved.</p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-form-head">
            <span className="eyebrow">Customer login</span>
            <h1>Good to see you again.</h1>
            <p>Sign in to place an order at Ocean Brew.</p>
          </div>

          {error && (
            <div className="form-alert form-alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="auth-form" noValidate>
            <div className="form-field">
              <label htmlFor="customer-email">Email address</label>
              <div className="input-with-icon">
                <Mail size={18} />
                <input
                  id="customer-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="customer-password">Password</label>
              <div className="input-with-icon input-with-action">
                <LockKeyhole size={18} />
                <input
                  id="customer-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="auth-options">
              <label className="checkbox-field">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <span>Remember me</span>
              </label>
              <span className="auth-hint"><ShieldCheck size={14} /> Secure login</span>
            </div>

            <button type="submit" className="btn btn-dark btn-block btn-large" disabled={loading}>
              {loading ? <><span className="button-spinner" /> Signing in…</> : <>Sign in <ArrowRight size={17} /></>}
            </button>
          </form>

          <p className="auth-switch">
            New to Ocean Brew? <Link to="/register">Create a customer account</Link>
          </p>

          <div className="auth-divider"><span>or</span></div>

          <div className="auth-links-row">
            <Link to="/menu" className="btn btn-outline btn-block">Browse the menu</Link>
            <Link to="/admin/login" className="btn btn-ghost btn-block">Staff login</Link>
          </div>

          <p className="auth-fineprint">
            Forgot your password? Please visit the counter with a valid IITM ID so the
            team can help you reset it. Password reset by email is not enabled.
          </p>
        </div>
      </section>
    </div>
  );
}
