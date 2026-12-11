import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function CustomerRegister() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const passwordScore = useMemo(() => {
    let score = 0;
    if (form.password.length >= 8) score += 1;
    if (/[A-Za-z]/.test(form.password) && /[0-9]/.test(form.password)) score += 1;
    if (form.password.length >= 12) score += 1;
    if (/[^A-Za-z0-9]/.test(form.password)) score += 1;
    return score;
  }, [form.password]);

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (form.phone.trim() && !/^[+]?[0-9][0-9\s-]{8,14}$/.test(form.phone.trim())) {
      next.phone = "Enter a valid phone number (10–15 digits).";
    }
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      next.password = "Include at least one letter and one number.";
    }
    if (form.password !== form.confirmPassword) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        auth: false,
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        },
      });
      login({ token: data.token, user: data.user, remember: false });
      show("Your account is ready. Welcome to Ocean Brew!", "success");
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-visual auth-visual-register">
        <img
          src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1300&q=85&auto=format&fit=crop"
          alt="Coffee being prepared at Ocean Brew"
        />
        <div className="auth-visual-overlay" />
        <Link to="/" className="auth-brand">
          <span className="brand-mark brand-mark-light">☕</span>
          <span><strong>IITM OCEAN BREW</strong><small>Ocean Engineering · IIT Madras</small></span>
        </Link>
        <div className="auth-quote">
          <span className="eyebrow eyebrow-light">Join Ocean Brew</span>
          <h2>One account. Many coffee runs.</h2>
          <p>Create your customer account to order online and track every pickup.</p>
          <ul className="auth-perks">
            <li><Check size={16} /> Save your cart across visits</li>
            <li><Check size={16} /> View your complete order history</li>
            <li><Check size={16} /> Check live availability before you walk over</li>
          </ul>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap auth-form-wide">
          <div className="auth-form-head">
            <span className="eyebrow">Create account</span>
            <h1>Let's get you a coffee.</h1>
            <p>It takes less than a minute.</p>
          </div>

          {serverError && <div className="form-alert form-alert-error" role="alert">{serverError}</div>}

          <form onSubmit={submit} className="auth-form" noValidate>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="register-name">Full name</label>
                <div className="input-with-icon">
                  <UserRound size={18} />
                  <input id="register-name" type="text" autoComplete="name" placeholder="Your full name" value={form.name} onChange={set("name")} required />
                </div>
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="register-phone">Phone number <span>(optional)</span></label>
                <div className="input-with-icon">
                  <Phone size={18} />
                  <input id="register-phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={form.phone} onChange={set("phone")} />
                </div>
                {errors.phone && <span className="field-error">{errors.phone}</span>}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="register-email">Email address</label>
              <div className="input-with-icon">
                <Mail size={18} />
                <input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
              </div>
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="register-password">Password</label>
                <div className="input-with-icon input-with-action">
                  <LockKeyhole size={18} />
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={form.password}
                    onChange={set("password")}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <span className="field-error">{errors.password}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="register-confirm">Confirm password</label>
                <div className="input-with-icon">
                  <LockKeyhole size={18} />
                  <input
                    id="register-confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    value={form.confirmPassword}
                    onChange={set("confirmPassword")}
                    required
                  />
                </div>
                {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
              </div>
            </div>

            {form.password && (
              <div className="password-strength">
                <div className="strength-bars">
                  {[1, 2, 3, 4].map((level) => (
                    <span key={level} className={passwordScore >= level ? `is-filled level-${passwordScore}` : ""} />
                  ))}
                </div>
                <small>{passwordScore <= 1 ? "Weak password" : passwordScore === 2 ? "Fair password" : passwordScore === 3 ? "Good password" : "Strong password"}</small>
              </div>
            )}

            <button type="submit" className="btn btn-dark btn-block btn-large" disabled={loading}>
              {loading ? <><span className="button-spinner" /> Creating account…</> : <>Create my account <ArrowRight size={17} /></>}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
          <p className="auth-fineprint">
            By creating an account you agree to use Ocean Brew for genuine customer
            orders. Customer accounts never receive admin permissions.
          </p>
        </div>
      </section>
    </div>
  );
}
