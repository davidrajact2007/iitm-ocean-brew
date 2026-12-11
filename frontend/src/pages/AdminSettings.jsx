import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { api, formatDate } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function roleLabel(value) {
  if (!value) return "Administrator";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function AdminSettings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const { logout, updateToken, updateUser } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    setError("");
    api("/api/admin/profile")
      .then((result) => {
        setData(result);
        setName(result.profile.name || "");
        setEmail(result.profile.email || "");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileMessage("");
    setProfileError("");

    if (name.trim().length < 2) {
      setProfileError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!email.trim()) {
      setProfileError("Admin email is required.");
      return;
    }

    const emailChanged = email.trim().toLowerCase() !== data.profile.email;
    if (emailChanged && !emailPassword) {
      setProfileError("Enter your current password to change the admin email.");
      return;
    }

    setProfileBusy(true);
    try {
      const body = { name: name.trim(), email: email.trim() };
      if (emailChanged) body.current_password = emailPassword;

      const result = await api("/api/admin/profile", {
        method: "PATCH",
        body,
      });

      setData((current) => ({
        ...current,
        profile: { ...current.profile, ...result.profile },
      }));
      updateUser({ name: result.profile.name, email: result.profile.email });
      setEmailPassword("");
      setProfileMessage(result.message);
      show("Admin profile updated.", "success");
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setProfileBusy(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPasswordError("New password must contain at least one letter and one number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    setPasswordBusy(true);
    try {
      const result = await api("/api/admin/change-password", {
        method: "POST",
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      });

      updateToken(result.token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(result.message);
      show("Password changed successfully.", "success");
      load();
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="loader" />
        <p>Loading admin settings…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="empty-panel">
        <h2>Couldn't load admin settings</h2>
        <p>{error || "Your admin session could not be loaded."}</p>
        <button type="button" className="btn btn-dark" onClick={load}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  const { profile, session } = data;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Account</span>
          <h1>Settings</h1>
          <p>Manage your admin profile, password and session security.</p>
        </div>
        <div className="admin-head-actions">
          <button type="button" className="btn btn-outline btn-small" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-column">
          <section className="admin-card settings-card">
            <div className="admin-card-head">
              <div>
                <h2>Admin profile</h2>
                <p>The name shown in the sidebar and on this account.</p>
              </div>
              <span className="settings-card-icon"><UserRound size={19} /></span>
            </div>

            {profileError && (
              <div className="form-alert form-alert-error" role="alert">
                {profileError}
              </div>
            )}
            {profileMessage && (
              <div className="form-alert form-alert-success" role="status">
                {profileMessage}
              </div>
            )}

            <form className="settings-form" onSubmit={saveProfile} noValidate>
              <div className="form-field">
                <label htmlFor="settings-name">Full name</label>
                <div className="input-with-icon">
                  <UserRound size={18} />
                  <input
                    id="settings-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="settings-email">Admin email</label>
                <div className="input-with-icon">
                  <Mail size={18} />
                  <input
                    id="settings-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>
                <span className="settings-hint">
                  This is the email you use on the admin login page.
                </span>
              </div>

              {email.trim().toLowerCase() !== profile.email && (
                <div className="form-field">
                  <label htmlFor="settings-email-password">
                    Current password <span>(required to change email)</span>
                  </label>
                  <div className="input-with-icon">
                    <LockKeyhole size={18} />
                    <input
                      id="settings-email-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Verify with your current password"
                      value={emailPassword}
                      onChange={(event) => setEmailPassword(event.target.value)}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-dark btn-small"
                disabled={profileBusy}
              >
                {profileBusy ? (
                  <>
                    <span className="button-spinner" /> Saving…
                  </>
                ) : (
                  <>
                    <Save size={15} /> Save profile
                  </>
                )}
              </button>
            </form>
          </section>

          <section className="admin-card settings-card">
            <div className="admin-card-head">
              <div>
                <h2>Change password</h2>
                <p>Your current password is required before a new one is saved.</p>
              </div>
              <span className="settings-card-icon"><KeyRound size={19} /></span>
            </div>

            {passwordError && (
              <div className="form-alert form-alert-error" role="alert">
                {passwordError}
              </div>
            )}
            {passwordMessage && (
              <div className="form-alert form-alert-success" role="status">
                {passwordMessage}
              </div>
            )}

            <form className="settings-form" onSubmit={changePassword} noValidate>
              <div className="form-field">
                <label htmlFor="settings-current-password">Current password</label>
                <div className="input-with-icon input-with-action">
                  <LockKeyhole size={18} />
                  <input
                    id="settings-current-password"
                    type={showCurrent ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((value) => !value)}
                    aria-label={showCurrent ? "Hide current password" : "Show current password"}
                  >
                    {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="settings-new-password">New password</label>
                  <div className="input-with-icon input-with-action">
                    <LockKeyhole size={18} />
                    <input
                      id="settings-new-password"
                      type={showNew ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((value) => !value)}
                      aria-label={showNew ? "Hide new password" : "Show new password"}
                    >
                      {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="settings-confirm-password">Confirm new password</label>
                  <div className="input-with-icon">
                    <LockKeyhole size={18} />
                    <input
                      id="settings-confirm-password"
                      type={showNew ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-caramel btn-small"
                disabled={passwordBusy}
              >
                {passwordBusy ? (
                  <>
                    <span className="button-spinner" /> Updating…
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} /> Update password
                  </>
                )}
              </button>
            </form>
          </section>
        </div>

        <aside className="settings-column settings-side">
          <section className="admin-card settings-card">
            <div className="admin-card-head">
              <div>
                <h2>Account status</h2>
                <p>Signed in with a live admin record in MySQL.</p>
              </div>
            </div>

            <div className="settings-status">
              <span className="settings-status-icon">
                <BadgeCheck size={23} />
              </span>
              <div>
                <strong>{profile.name}</strong>
                <small>{profile.email}</small>
              </div>
              <span className="settings-active-pill">
                <CheckCircle2 size={13} /> Active
              </span>
            </div>

            <dl className="settings-list">
              <div>
                <dt>Role</dt>
                <dd>{roleLabel(profile.admin_role)}</dd>
              </div>
              <div>
                <dt>Account created</dt>
                <dd>{formatDate(profile.created_at, false)}</dd>
              </div>
              <div>
                <dt>Last sign-in</dt>
                <dd>{profile.last_login_at ? formatDate(profile.last_login_at) : "This session"}</dd>
              </div>
            </dl>
          </section>

          <section className="admin-card settings-card">
            <div className="admin-card-head">
              <div>
                <h2>Session & security</h2>
                <p>How this admin session is protected.</p>
              </div>
              <span className="settings-card-icon"><ShieldCheck size={19} /></span>
            </div>

            <div className="settings-security-note">
              <Clock3 size={16} />
              <span>
                Session expires <strong>{session.expires_at ? formatDate(session.expires_at) : "when the token expires"}</strong>
              </span>
            </div>

            <dl className="settings-list">
              <div>
                <dt>Authentication</dt>
                <dd>{session.auth_type}</dd>
              </div>
              <div>
                <dt>Token version</dt>
                <dd>{session.token_version}</dd>
              </div>
              <div>
                <dt>Password storage</dt>
                <dd>bcrypt hash</dd>
              </div>
              <div>
                <dt>API authorisation</dt>
                <dd>JWT + live admin check</dd>
              </div>
            </dl>

            <ul className="settings-security-points">
              <li>Every admin API checks the admin row in MySQL, not just the token.</li>
              <li>Changing your password signs out other admin sessions.</li>
              <li>Customers cannot use admin APIs; they receive HTTP 403.</li>
            </ul>
          </section>

          <section className="admin-card settings-card settings-logout-card">
            <div>
              <h2>Sign out</h2>
              <p>End this session on the current browser.</p>
            </div>
            <button type="button" className="btn btn-outline btn-small" onClick={handleLogout}>
              <LogOut size={15} /> Logout
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
