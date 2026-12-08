import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Sprout, Globe2, ChevronDown, Layers, ScanLine } from "lucide-react";
import { portals } from "./services/portals";
import Home from "./pages/Home";
import Farmer from "./pages/Farmer";
import Quality from "./pages/Quality";
import Agent from "./pages/Agent";
import Exporter from "./pages/Exporter";
import Trace from "./pages/Trace";
import "./workspace.css";
import "./portal.css";
import { usePlatform, load, dismiss } from "./services/platform";

const labels = {
  EN: [
    "Public Home",
    "Farmer",
    "QA Officer",
    "Local Agent",
    "Exporter / Foreign Buyer",
  ],
  SI: [
    "මුල් පිටුව",
    "ගොවියා",
    "තත්ත්ව නිලධාරී",
    "දේශීය නියෝජිත",
    "අපනයනකරු / විදේශ ගැනුම්කරු",
  ],
  TA: [
    "முகப்பு",
    "விவசாயி",
    "தர அலுவலர்",
    "உள்ளூர் முகவர்",
    "ஏற்றுமதியாளர் / வெளிநாட்டு வாங்குபவர்",
  ],
};
function Layout() {
  const navigate = useNavigate(),
    { pathname } = useLocation();
  const [lang, setLang] = useState(() => {
    const value = localStorage.getItem("govi.language");
    return labels[value] ? value : "EN";
  });
  useEffect(() => {
    localStorage.setItem("govi.language", lang);
  }, [lang]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const data = usePlatform();
  useEffect(() => {
    load(pathname);
  }, [pathname]);
  useEffect(() => {
    if (data.toast) {
      const timer = setTimeout(dismiss, 6500);
      return () => clearTimeout(timer);
    }
  }, [data.toast]);
  const paths = ["/", ...portals.map((p) => p.path)];
  return (
    <>
      <header className="mast">
        <nav className="container mast-inner" aria-label="Global navigation">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <Sprout />
            </span>
            GoviRoute <b>LK</b>
          </Link>
          <div className="nav-tools">
            <label className="role">
              <Layers size={16} />
              <select
                aria-label="Switch role"
                value={paths.includes(pathname) ? pathname : ""}
                onChange={(e) => navigate(e.target.value)}
              >
                {!paths.includes(pathname) && (
                  <option value="" disabled>
                    Switch role
                  </option>
                )}
                {paths.map((path, i) => (
                  <option key={path} value={path}>
                    {labels[lang][i]}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <span className="nav-rule" />
            <Globe2 size={16} />
            <div className="language">
              {["EN", "SI", "TA"].map((l) => (
                <button
                  key={l}
                  aria-pressed={lang === l}
                  onClick={() => setLang(l)}
                >
                  {l}
                </button>
              ))}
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
            {data.toast.text}
            <button onClick={dismiss} aria-label="Dismiss notification">
              ×
            </button>
          </div>
        )}
        {data.error && (
          <div role="alert" className="api-state">
            {data.error}
            <button className="btn secondary" onClick={() => load(pathname)}>
              Retry connection
            </button>
          </div>
        )}
        {(data.loading || data.path !== pathname) && (
          <p className="api-state" role="status">
            Loading workspace…
          </p>
        )}
        {(pathname === "/" ||
          pathname.startsWith("/trace") ||
          data.path === pathname) && (
          <fieldset
            disabled={
              data.busy ||
              (portals.some((p) => p.path === pathname) &&
                (!data.actor || data.loading || Boolean(data.error)))
            }
            className="route-shell"
            key={
              pathname === "/exporter"
                ? pathname
                : data.actor?.user_id || pathname
            }
          >
            <Routes>
              <Route
                path="/"
                element={<Home lang={lang} roleLabels={labels[lang]} />}
              />
              <Route path="/farmer" element={<Farmer />} />
              <Route path="/qa" element={<Quality />} />
              <Route path="/agent" element={<Agent />} />
              <Route path="/exporter" element={<Exporter />} />
              <Route path="/trace/:qrCode?" element={<Trace />} />
              <Route
                path="*"
                element={
                  <section className="panel">
                    <h1>Page not found</h1>
                    <Link to="/">Return to Public Home</Link>
                  </section>
                }
              />
            </Routes>
          </fieldset>
        )}
      </main>
      <footer className="container">
        <span>
          <Sprout size={16} /> GoviRoute LK
        </span>
        <span>Agri-logistics network</span>
        <Link to="/trace">
          <ScanLine size={15} /> Traceability passport
        </Link>
      </footer>
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
