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
import { useLanguage } from "../translations/LanguageContext";

export default function Login() {
  const { login } = useAuth(),
    navigate = useNavigate();
  const { t, translateMessage } = useLanguage();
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
          {t("login.eyebrow")}
        </span>

        <h1>
          {t("login.heroTitle")}
          <span>{t("login.heroHighlight")}</span>
        </h1>

        <p>{t("login.heroSubtitle")}</p>

        <div className="login-highlights">
          <span><Sprout size={22} /> {t("login.highlights.cultivate")}</span>
          <span><Handshake size={22} /> {t("login.highlights.connect")}</span>
          <span><Globe2 size={22} /> {t("login.highlights.export")}</span>
        </div>
      </section>

      {/* Authentication and testing panels */}
      <div className="login-content">

        {/* Sign-in form */}
        <section className="cinematic-login-panel">
          <span className="login-brand-icon">
            <Sprout size={32} />
          </span>

          <h2>{t("login.welcomeBack")}</h2>
          <p>{t("login.signInSubtitle")}</p>

          <form
            className="stack"
            method="post"
            onSubmit={submit}
          >
            <Field label={t("login.emailLabel")}>
              <input
                type="email"
                name="email"
                placeholder={t("login.emailPlaceholder")}
                autoComplete="username"
                maxLength={120}
                required
              />
            </Field>

            <div className="field">
              <label htmlFor="login-password">
                {t("login.passwordLabel")}
              </label>

              <div className="password-field">
                <input
                  id="login-password"
                  type={visible ? "text" : "password"}
                  name="password"
                  placeholder={t("login.passwordPlaceholder")}
                  autoComplete="current-password"
                  maxLength={1024}
                  required
                />

                <button
                  type="button"
                  aria-label={
                    visible ? t("login.hidePassword") : t("login.showPassword")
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
                {translateMessage(error)}
              </p>
            )}

            <button
              type="submit"
              className="cinematic-signin-btn"
              disabled={busy}
            >
              <LogIn size={18} />
              {busy ? t("login.signingIn") : t("common.signIn")}
            </button>
          </form>
        </section>

        {/* Sample accounts for development testing */}
        <section className="cinematic-testing-panel">
          <div className="testing-heading">
            <FlaskConical size={28} />

            <div>
              <h2>{t("login.sampleAccountsTitle")}</h2>
              <p>{t("login.sampleAccountsSubtitle")}</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("login.table.role")}</th>
                  <th>{t("login.table.email")}</th>
                  <th>{t("login.table.password")}</th>
                </tr>
              </thead>

              <tbody>
                {credentials.map((a) => (
                  <tr key={a.role}>
                    <td>{t(`roles.${a.role}`)}</td>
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