import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, Sprout } from "lucide-react";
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
    <div className="login-layout">
      <section className="panel login-panel">
        <span className="section-icon">
          <Sprout />
        </span>
        <h1>Sign in to GoviRoute</h1>
        <p>Use your account to open your role’s workspace.</p>
        <form className="stack" method="post" onSubmit={submit}>
          <Field label="Email address">
            <input
              type="email"
              name="email"
              autoComplete="username"
              maxLength={120}
              required
            />
          </Field>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input
                id="login-password"
                type={visible ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                maxLength={1024}
                required
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="login-error">
              {error}
            </p>
          )}
          <button className="btn" disabled={busy}>
            <LogIn size={16} />
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
      <section className="panel">
        <h2>Sample Accounts (for testing)</h2>
        <p>Enter a sample email and password in the sign-in form.</p>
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
  );
}
