import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function AdminSetup() {
  const [checking, setChecking] = useState(true);
  const [available, setAvailable] = useState(false);
  const [checkError, setCheckError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading, login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "First Admin Setup | IITM Ocean Brew";
    return () => {
      document.title = "IITM Ocean Brew | Coffee, Tea & Snacks";
    };
  }, []);

  useEffect(() => {
    let active = true;
    api("/api/auth/admin/bootstrap-status", { auth: false })
      .then((data) => {
        if (active) {
          setAvailable(Boolean(data.available));
          setChecking(false);
        }
      })
      .catch((err) => {
        if (active) {
          setCheckError(err.message);
          setChecking(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must contain at least one letter and one number.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const data = await api("/api/auth/admin/bootstrap", {
        method: "POST",
        auth: false,
        body: {
          name: name.trim(),
          email: email.trim(),
          password,
        },
      });
      login({ token: data.token, user: data.user, remember: false });
      show("First admin account created. Welcome to Ocean Brew.", "success");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setAvailable(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-glow" aria-hidden="true" />
      <div className="admin-auth-grid">
        <section className="admin-auth-info">
          <Link to="/" className="admin-auth-back">
            <ArrowLeft size={16} /> Back to storefront
          </Link>

          <div className="admin-auth-brand">
            <span className="brand-mark brand-mark-caramel">☕</span>
            <span>
              <strong>IITM OCEAN BREW</strong>
              <small>Owner & staff console</small>
            </span>
          </div>

          <div className="admin-auth-copy">
            <span className="eyebrow eyebrow-light">One-time setup</span>
            <h1>Create the first admin.</h1>
            <p>
              This page works only while the shop has no admin account. The
              first account owns the dashboard, menu, prices and orders.
            </p>
          </div>

          <div className="admin-auth-features">
            <div>
              <ShieldCheck size={19} />
              <span>
                <strong>Locks itself immediately</strong>
                <small>
                  Once one admin exists, this setup endpoint refuses every new
                  account.
                </small>
              </span>
            </div>
            <div>
              <LockKeyhole size={19} />
              <span>
                <strong>bcrypt password hashing</strong>
                <small>
                  Your password is hashed before it is saved in MySQL. The
                  plain password is never stored.
                </small>
              </span>
            </div>
          </div>

          <p className="admin-auth-note">
            Create this account immediately after deploying a fresh database.
          </p>
        </section>

        <section className="admin-auth-panel">
          <div className="admin-auth-form-wrap">
            {checking ? (
              <div className="admin-loading">
                <span className="loader" />
                <p>Checking setup status…</p>
              </div>
            ) : checkError ? (
              <div className="empty-panel">
                <h2>Couldn't check setup status</h2>
                <p>{checkError}</p>
                <Link to="/admin/login" className="btn btn-dark">
                  Go to admin login
                </Link>
              </div>
            ) : !available ? (
              <div className="admin-setup-complete">
                <span className="admin-setup-icon">
                  <CheckCircle2 size={30} />
                </span>
                <span className="eyebrow">Setup complete</span>
                <h1>An admin already exists.</h1>
                <p>
                  First-admin setup is disabled on this shop. Sign in with the
                  existing admin account instead.
                </p>
                <Link to="/admin/login" className="btn btn-caramel btn-block btn-large">
                  Go to admin login <ArrowRight size={17} />
                </Link>
                <p className="auth-switch">
                  Looking to order? <Link to="/login">Customer login</Link>
                </p>
              </div>
            ) : (
              <>
                <div className="auth-form-head">
                  <span className="eyebrow">First admin</span>
                  <h1>Set up your account</h1>
                  <p>This page becomes unavailable after the first admin is created.</p>
                </div>

                {error && (
                  <div className="form-alert form-alert-error" role="alert">
                    {error}
                  </div>
                )}

                <form onSubmit={submit} className="auth-form" noValidate>
                  <div className="form-field">
                    <label htmlFor="setup-name">Full name</label>
                    <div className="input-with-icon">
                      <UserRound size={18} />
                      <input
                        id="setup-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="setup-email">Admin email</label>
                    <div className="input-with-icon">
                      <Mail size={18} />
                      <input
                        id="setup-email"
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
                    <label htmlFor="setup-password">Password</label>
                    <div className="input-with-icon input-with-action">
                      <LockKeyhole size={18} />
                      <input
                        id="setup-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="At least 8 characters, letter + number"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="setup-confirm">Confirm password</label>
                    <div className="input-with-icon">
                      <LockKeyhole size={18} />
                      <input
                        id="setup-confirm"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        value={confirm}
                        onChange={(event) => setConfirm(event.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-caramel btn-block btn-large"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="button-spinner" /> Creating admin…
                      </>
                    ) : (
                      <>
                        Create first admin <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                <div className="admin-auth-help">
                  <strong>Why is this page needed?</strong>
                  <p>
                    A fresh database has no admin. This one-time form creates
                    the owner account securely. No default admin password is
                    hardcoded anywhere in the project.
                  </p>
                </div>

                <p className="auth-switch">
                  Already set up? <Link to="/admin/login">Admin login</Link>
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
