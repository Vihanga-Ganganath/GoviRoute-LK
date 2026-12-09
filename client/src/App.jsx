import Login from "./pages/Login";
import ProtectedRoute from "./auth/ProtectedRoute";
import { AuthProvider } from "./auth/AuthContext";
import { useAuth } from "./auth/useAuth";
import {
  LanguageProvider,
  useLanguage,
} from "./translations/LanguageContext";
import { useEffect } from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Sprout,
  Globe2,
  ScanLine,
  LogIn,
  ArrowRight,
  LogOut,
} from "lucide-react";
import Home from "./pages/Home";
import Farmer from "./pages/Farmer";
import Quality from "./pages/Quality";
import Agent from "./pages/Agent";
import Exporter from "./pages/Exporter";
import Trace from "./pages/Trace";
import Profile from "./pages/Profile";
import "./workspace.css";
import "./portal.css";
import { usePlatform, load, dismiss } from "./services/platform";

function Layout() {
  const navigate = useNavigate(),
    { pathname } = useLocation();
  const { lang, setLang, t, translateMessage } = useLanguage();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const data = usePlatform();
  const { user, logout, checking } = useAuth();
  useEffect(() => {
    load(pathname, false, user);
  }, [pathname, user]);
  useEffect(() => {
    if (data.toast) {
      const timer = setTimeout(dismiss, 6500);
      return () => clearTimeout(timer);
    }
  }, [data.toast]);

  return (
    <>
      <header className="mast">
        <nav className="container mast-inner" aria-label={t("nav.globalNavigation")}>
          <Link className="brand" to="/">
            <span className="brand-mark">
              <Sprout />
            </span>
            GoviRoute <b>LK</b>
          </Link>
         <div className="nav-tools">
  {user ? (
    <>
      {/* Display the authenticated user's profile */}
      <Link
  to="/profile"
  className="header-user-profile"
  title={t("nav.viewProfile")}
>
        <div className="header-user-avatar">
          {(user.full_name || "User")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((name) => name.charAt(0))
            .join("")
            .toUpperCase()}
        </div>

        <div className="header-user-details">
          <strong>{user.full_name}</strong>

          <span>
  {t(`roles.${user.role}`)} {t("common.account")}
</span>
        </div>
      </Link>

      {/* Logout action */}
      <button
        type="button"
        className="header-logout-btn"
        onClick={() => {
          logout();
          navigate("/", { replace: true });
        }}
      >
        <LogOut size={17} />
        <span>{t("common.logout")}</span>
      </button>
    </>
  ) : (
    !checking && (
      <Link to="/login" className="header-signin-btn">
        <LogIn size={17} />
       <span>{t("common.signIn")}</span>
        <ArrowRight size={15} />
      </Link>
    )
  )}

  {/* Header language selector */}
  <span className="nav-rule" />

  <div className="header-language-switcher" role="group" aria-label={t("nav.selectLanguage")}>
    <Globe2 size={19} className="header-language-icon" />

    <div className="header-language-options">
      {["EN", "SI", "TA"].map((l) => (
        <button
          type="button"
          key={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
        >
          {l}
        </button>
      ))}
    </div>
  </div>
</div>
        </nav>
      </header>
      <main className="container">
        {data.toast && (
          <div
            role="status"
            className={"action-toast " + (data.toast.error ? "error" : "")}
          >
            {translateMessage(data.toast.text)}
            <button onClick={dismiss} aria-label={t("common.dismissNotification")}>
              ×
            </button>
          </div>
        )}
        {data.error && (
          <div role="alert" className="api-state">
            {translateMessage(data.error)}
            <button
              className="btn secondary"
              onClick={() => load(pathname, false, user)}
            >
              {t("common.retryConnection")}
            </button>
          </div>
        )}
        {(data.loading || data.path !== pathname) && (
          <p className="api-state" role="status">
          {t("common.loading")}
          </p>
        )}
        {
          <fieldset
            disabled={data.busy}
            className="route-shell"
            key={
              pathname === "/exporter"
                ? pathname
                : data.actor?.user_id || pathname
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/profile" element={<Profile />} />
              <Route
                path="/farmer"
                element={
                  <ProtectedRoute allowedRole="FARMER">
                    <Farmer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/qa"
                element={
                  <ProtectedRoute allowedRole="QA_OFFICER">
                    <Quality />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/agent"
                element={
                  <ProtectedRoute allowedRole="AGENT">
                    <Agent />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exporter"
                element={
                  <ProtectedRoute allowedRole={["EXPORTER", "FOREIGN_BUYER"]}>
                    <Exporter />
                  </ProtectedRoute>
                }
              />
              <Route path="/trace/:qrToken?" element={<Trace />} />
              <Route
                path="*"
                element={
                  <section className="panel">
                    <h1>{t("notFound.title")}</h1>
                    <Link to="/">{t("notFound.backHome")}</Link>
                  </section>
                }
              />
            </Routes>
          </fieldset>
        }
      </main>
      <footer className="container">
        <span>
          <Sprout size={16} /> GoviRoute LK
        </span>
        <span>{t("footer.tagline")}</span>
        <Link to="/trace">
          <ScanLine size={15} /> {t("footer.traceabilityPassport")}
        </Link>
      </footer>
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <Layout />
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
