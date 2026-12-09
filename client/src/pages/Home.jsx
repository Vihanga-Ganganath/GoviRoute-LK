import { useAuth } from "../auth/useAuth";
import { portalFor } from "../services/session";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  ScanLine,
  MapPin,
  BarChart3,
  Newspaper,
  Globe2,
  CalendarDays,
  ChevronDown,
  Leaf,
  Carrot,
  Cherry,
  Bean,
  Layers,
} from "lucide-react";
import { portals } from "../services/portals";
import { usePlatform } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

const icons = [Cherry, Carrot, Bean, Leaf];
const portalRoleKeys = [
  "FARMER",
  "QA_OFFICER",
  "AGENT",
  "EXPORTER_OR_FOREIGN_BUYER",
];
const monthPattern =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
function getNewsDetails(summary) {
  const dateValuePattern =
    "(?:" +
    monthPattern +
    "\\s+\\d{1,2}(?:,\\s*\\d{4})?|\\d{1,2}\\s+" +
    monthPattern +
    "(?:\\s+\\d{4})?)";
  const datePattern = new RegExp(
    "\\b(before|by|until|on)\\s+(" + dateValuePattern + ")",
    "gi",
  );
  const details = [];
  for (const match of summary.matchAll(datePattern)) {
    const label = /^(before|by|until)$/i.test(match[1]) ? "Deadline" : "Date";
    if (!details.some((detail) => detail.label === label && detail.value === match[2]))
      details.push({ label, value: match[2] });
  }
  if (!details.length) {
    const date = summary.match(new RegExp(dateValuePattern, "i"))?.[0];
    if (date) details.push({ label: "Date", value: date });
  }

  const venue = summary
    .match(/\bat\s+(?:(?:the|its)\s+)?(.+?)(?=\s+\b(?:on|from|during)\b|[,.;]|$)/i)?.[1]
    ?.trim();
  const cost = summary.match(/\b(?:Rs\.?|LKR)\s*[\d,]+(?:\.\d{1,2})?/i)?.[0];

  if (venue) details.push({ label: "Venue", value: venue });
  if (cost) details.push({ label: "Cost", value: cost });
  return details;
}
function NewsItem({ article, language }) {
  const [lang, setLang] = useState(language);
  const { t } = useLanguage();
  const details = getNewsDetails(article.EN || "");
  const isWebUrl = /^https?:\/\//i.test(article.source_url || "");
  const isPlaceholderUrl = /\.example(?:\/|$)/i.test(article.source_url || "");
  const sourceUrl =
    isWebUrl && !isPlaceholderUrl ? article.source_url : null;
  const sourceLabel =
    article.ai_summaries?.source_name === "Coconut Development Authority (CDA)"
      ? t("home.viewCdaPortal")
      : t("home.viewOriginalSource");
  return (
    <article className="story">
      <small>
        <CalendarDays size={13} />
        {article.date}
      </small>
      <h3>{article.title}</h3>
      <div className="news-langs">
        {["EN", "SI", "TA"].map((l) => (
          <button
            key={l}
            aria-label={t("home.summaryInLang", { title: article.title, lang: l })}
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
          >
            {l}
          </button>
        ))}
      </div>
      <p lang={lang.toLowerCase()}>{article[lang]}</p>
      {details.length > 0 && (
        <div className="story-details" aria-label={t("home.keyEventDetails")}>
          {details.map(({ label, value }) => (
            <span
              className={
                label === "Date"
                  ? "story-detail story-detail-date"
                  : "story-detail"
              }
              key={label}
            >
              <strong>{t(`home.newsDetails.${label.toLowerCase()}`)}</strong>
              {value}
            </span>
          ))}
        </div>
      )}
      {sourceUrl && (
        <a
          className="story-source"
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("home.openOriginalSource", { title: article.title })}
        >
          {sourceLabel}
          <ExternalLink size={14} />
        </a>
      )}
    </article>
  );
}
export default function Home() {
  const { user } = useAuth();
  const { prices, news, loading, error } = usePlatform();
  const { lang, t, translateCrop, translateDistrict } = useLanguage();
  const centers = [...new Set(prices.map((r) => r.economic_center))];
  const [chosen, setCenter] = useState("Dambulla");
  const center = centers.includes(chosen) ? chosen : centers[0] || "";
  const rows = prices.filter((r) => r.economic_center === center);
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy" lang={lang.toLowerCase()}>
          <h1>
            {t("home.heroTitle1")}
            <br />
            <em>{t("home.heroTitle2")}</em>
          </h1>
          <p>{t("home.heroSubtitle")}</p>
          <div className="actions">
            <a href="#portals" className="btn light">
              {t("home.explorePortals")}
              <ArrowRight size={16} />
            </a>
            <Link to="/trace" className="btn glass">
              <ScanLine size={17} />
              {t("home.verifyQr")}
            </Link>
          </div>
        </div>
        <span className="hero-location">
          <MapPin size={14} />
          {t("common.sriLanka")}
        </span>
      </section>
      <section id="portals">
        <div className="section-title">
          <h2>{t("home.actorPortals")}</h2>
          <span>
            <Layers size={14} />
            {t("home.workspacesCount", { count: portals.length })}
          </span>
        </div>
        <div className="portal-grid">
          {portals.map(({ icon: Icon, ...p }, i) => (
            <Link
              key={p.path}
              to={portalFor[user?.role] === p.path ? p.path : "/login"}
              className={"portal " + p.color}
            >
              <div className="row">
                <span className="tile-icon">
                  <Icon size={23} />
                </span>
                <ArrowUpRight size={17} />
              </div>
              <h3>{t(`roles.${portalRoleKeys[i]}`)}</h3>
              <p>{t(`home.portalDescriptions.${p.path}`)}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="intel">
        <section className="panel intel-card">
          <div className="panel-head">
            <div className="section-icon">
              <BarChart3 size={21} />
            </div>
            <div>
              <h2>{t("home.marketPricesTitle")}</h2>
              <p>{t("home.marketPricesSubtitle")}</p>
            </div>
          </div>
          <div className="market-controls">
            <label className="center-select">
              <MapPin size={15} />
              <select
                aria-label={t("home.economicCenterLabel")}
                value={center}
                onChange={(e) => setCenter(e.target.value)}
              >
                {centers.map((c) => (
                  <option key={c} value={c}>
                    {translateDistrict(c)}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
            <small>{rows[0]?.price_date?.slice(0, 10)}</small>
          </div>
          <table className="prices">
            <thead>
              <tr>
                <th>{t("home.commodity")}</th>
                <th>{t("home.minPrice")}</th>
                <th>{t("home.maxPrice")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const min = +r.min_price_lkr,
                  max = +r.max_price_lkr;
                const Icon = icons[i % icons.length];
                return (
                  <tr key={i}>
                    <td>
                      <span className={"produce produce" + i}>
                        <Icon size={16} />
                      </span>
                      {translateCrop(r.crop_type)}
                    </td>
                    <td>{min.toFixed(2)}</td>
                    <td>{max.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <p>
              {loading
                ? t("home.loadingPrices")
                : error
                  ? t("home.pricesUnavailable")
                  : t("home.noPrices")}
            </p>
          )}
        </section>
        <section className="panel intel-card">
          <div className="panel-head">
            <div className="section-icon">
              <Newspaper size={20} />
            </div>
            <div>
              <h2>{t("home.newsTitle")}</h2>
              <p>
                {t("home.newsSubtitlePrefix")} <Globe2 size={12} />{" "}
                {t("home.newsSubtitleSuffix")}
              </p>
            </div>
          </div>
          {!news.length && (
            <p>
              {loading
                ? t("home.loadingNews")
                : error
                  ? t("home.newsUnavailable")
                  : t("home.noNews")}
            </p>
          )}
          {news.map((n) => (
            <NewsItem key={n.news_id + lang} article={n} language={lang} />
          ))}
        </section>
      </div>
    </div>
  );
}
