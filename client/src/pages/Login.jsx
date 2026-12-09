import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LogIn,
  Sprout,
  Handshake,
  Globe2,
  FlaskConical,
} from "lucide-react";
import credentials from "../../../shared/sample-accounts.json";
import { useAuth } from "../auth/useAuth";
import { portalFor } from "../services/session";
import { Field } from "../components/Workspace";
export default function Login() {
  const { login } = useAuth(),
    navigate = useNavigate();
  const [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const user = await login(data.get("email").trim(), data.get("password"));
      navigate(portalFor[user.role] || "/", { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
    return (
    <div className="cinematic-login">

      {/* Agricultural hero content */}
      <section className="login-hero">
        <span className="login-eyebrow">
          SRI LANKA'S AGRICULTURAL NETWORK
        </span>

        <h1>
          Rooted in Sri Lanka.
          <span>Growing Beyond Borders.</span>
        </h1>

        <p>
          Connecting the hands that grow with the
          world that needs them.
        </p>

        <div className="login-highlights">
          <span><Sprout size={22} /> Cultivate</span>
          <span><Handshake size={22} /> Connect</span>
          <span><Globe2 size={22} /> Export</span>
        </div>
      </section>

      {/* Authentication and testing panels */}
      <div className="login-content">

        {/* Sign-in form */}
        <section className="cinematic-login-panel">
          <span className="login-brand-icon">
            <Sprout size={32} />
          </span>

          <h2>Welcome back.</h2>
          <p>Sign in to your GoviRoute account.</p>

          <form
            className="stack"
            method="post"
            onSubmit={submit}
          >
            <Field label="Email address">
              <input
                type="email"
                name="email"
                placeholder="Enter your email address"
                autoComplete="username"
                maxLength={120}
                required
              />
            </Field>

            <div className="field">
              <label htmlFor="login-password">
                Password
              </label>

              <div className="password-field">
                <input
                  id="login-password"
                  type={visible ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  maxLength={1024}
                  required
                />

                <button
                  type="button"
                  aria-label={
                    visible ? "Hide password" : "Show password"
                  }
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="login-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="cinematic-signin-btn"
              disabled={busy}
            >
              <LogIn size={18} />
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>

        {/* Sample accounts for development testing */}
        <section className="cinematic-testing-panel">
          <div className="testing-heading">
            <FlaskConical size={28} />

            <div>
              <h2>Sample Accounts (for testing)</h2>
              <p>
                Use these accounts to explore different
                roles in the system.
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Email</th>
                  <th>Password</th>
                </tr>
              </thead>

              <tbody>
                {credentials.map((a) => (
                  <tr key={a.role}>
                    <td>{a.role}</td>
                    <td>{a.email}</td>
                    <td>
                      <code>{a.password}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}