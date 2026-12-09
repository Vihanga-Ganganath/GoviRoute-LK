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
  Layers,
} from "lucide-react";
import { portals } from "../services/portals";
import { usePlatform } from "../services/platform";
const copy = {
  EN: [
    "From farm to market.",
    "Connected.",
    "Sri Lanka’s public-private platform for harvests, quality assurance, and agricultural exports.",
    "Explore portals",
    "Verify QR code",
    "Actor portals",
  ],
  SI: [
    "ගොවිපළේ සිට වෙළඳපොළට.",
    "එකට සම්බන්ධයි.",
    "අස්වනු, තත්ත්ව සහතික සහ කෘෂි අපනයන සඳහා ශ්‍රී ලංකාවේ රාජ්‍ය හා පෞද්ගලික වේදිකාව.",
    "ද්වාර බලන්න",
    "QR කේතය පරීක්ෂා කරන්න",
    "සේවා ද්වාර",
  ],
  TA: [
    "பண்ணையிலிருந்து சந்தைக்கு.",
    "ஒன்றிணைவோம்.",
    "அறுவடை, தர உறுதி மற்றும் விவசாய ஏற்றுமதிக்கான இலங்கையின் பொது மற்றும் தனியார் தளம்.",
    "தளங்களைப் பார்க்க",
    "QR குறியீட்டை சரிபார்",
    "பயனர் தளங்கள்",
  ],
};
const cropImages = {
  cabbage: "/images/market-products/cabbage.jpg",
  "cabbage (nuwara eliya)": "/images/market-products/cabbage.jpg",
  carrot: "/images/market-products/carrot.jpg",
  "green beans": "/images/market-products/green-beans.jpg",
  pumpkin: "/images/market-products/pumpkin.jpg",
  tomato: "/images/market-products/tomato.jpg",
  beetroot: "/images/market-products/beetroot.jpg",
  "beetroot (nuwara eliya)": "/images/market-products/beetroot.jpg",
  knolkhol: "/images/market-products/knolkhol.jpg",
  radish: "/images/market-products/radish.jpg",
  leeks: "/images/market-products/leeks.jpg",
  "ladies fingers": "/images/market-products/okra.jpg",
  brinjals: "/images/market-products/brinjal.jpg",
  capsicum: "/images/market-products/capsicum.jpg",
  cucumber: "/images/market-products/cucumber.jpg",
  "bitter gourd": "/images/market-products/bitter-gourd.jpg",
  "snake gourd": "/images/market-products/snake-gourd.jpg",
  drumstick: "/images/market-products/drumstick.jpg",
  luffa: "/images/market-products/luffa.jpg",
  "long beans": "/images/market-products/long-beans.jpg",
  "ash plantains": "/images/market-products/ash-plantain.jpg",
  "green chillies": "/images/market-products/green-chillies.jpg",
  lime: "/images/market-products/lime.jpg",
  "sweet potato": "/images/market-products/sweet-potato.jpg",
  manioc: "/images/market-products/cassava.jpg",
  eggplant: "/images/market-products/brinjal.jpg",
  "potato (imported)": "/images/market-products/potato.jpg",
  "potato (welimada)": "/images/market-products/potato.jpg",
  "potato (nuwaraeliya)": "/images/market-products/potato.jpg",
  "big onion (imported)": "/images/market-products/onion.jpg",
  "big onion (local)": "/images/market-products/onion.jpg",
};
const monthPattern =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
function formatNewsDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return value;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  return new Intl.DateTimeFormat("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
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
  const cost = summary.match(
    /\bfree(?:\s+of\s+charge)?\b|\b(?:Rs\.?|LKR)\s*[\d,]+(?:\.\d{1,2})?/i,
  )?.[0];
  const quantity = "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)";
  const duration =
    summary.match(
      new RegExp(
        "\\b" +
          quantity +
          "\\s*(?:to|[-–])\\s*" +
          quantity +
          "\\s+(?:days?|weeks?|months?)\\b",
        "i",
      ),
    )?.[0] ||
    summary.match(
      new RegExp("\\b" + quantity + "[- ](?:days?|weeks?|months?)\\b", "i"),
    )?.[0];

  if (venue) details.push({ label: "Venue", value: venue });
  if (cost) details.push({ label: "Cost", value: cost });
  if (duration) details.push({ label: "Duration", value: duration });
  return details;
}
function NewsItem({ article, language }) {
  const [lang, setLang] = useState(language);
  const isEvergreen = article.ai_summaries?.evergreen === true;
  const newsHighlights = article.ai_summaries?.highlights;
  const structuredDetails = Array.isArray(newsHighlights) ? newsHighlights : [];
  const fallbackTypes = {
    Date: "event_date",
    Deadline: "deadline",
    Venue: "venue",
    Cost: "cost",
    Duration: "duration",
  };
  const existingTypes = new Set(structuredDetails.map((detail) => detail.type));
  const details = [
    ...structuredDetails,
    ...getNewsDetails(article.EN || "")
      .map((detail) => ({ ...detail, type: fallbackTypes[detail.label] }))
      .filter((detail) => !existingTypes.has(detail.type)),
  ].map((detail) => {
    const localized = detail[lang] || detail.EN;
    return localized
      ? { ...detail, label: localized.label, value: localized.value }
      : detail;
  });
  const isWebUrl = /^https?:\/\//i.test(article.source_url || "");
  const isPlaceholderUrl = /\.example(?:\/|$)/i.test(article.source_url || "");
  const sourceUrl =
    isWebUrl && !isPlaceholderUrl ? article.source_url : null;
  const sourceLabel =
    article.ai_summaries?.source_name === "Coconut Development Authority (CDA)"
      ? "View original CDA portal"
      : article.ai_summaries?.source_name ===
          "National Cinnamon Research and Training Center (NCRTC)"
        ? "View NCRTC training programs"
        : "View original source";
  const sourceName = article.ai_summaries?.source_name;
  const dateIsUpdated = isEvergreen;
  const displayDate = isEvergreen
    ? article.checkedDate || article.date
    : article.date;
  return (
    <article className="story">
      <h3>{article.title}</h3>
      {(displayDate || sourceName) && (
        <div className="story-meta">
          {sourceName && <small className="story-department">{sourceName}</small>}
          {displayDate && (
            <small>
              <CalendarDays size={13} />
              {dateIsUpdated ? "Updated" : "Published"}:{" "}
              {formatNewsDate(displayDate)}
            </small>
          )}
        </div>
      )}
      <div className="news-langs">
        {["EN", "SI", "TA"].map((l) => (
          <button
            key={l}
            aria-label={article.title + " summary in " + l}
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
          >
            {l}
          </button>
        ))}
      </div>
      <p lang={lang.toLowerCase()}>{article[lang]}</p>
      {details.length > 0 && (
        <div className="story-details" aria-label="Key event details">
          {details.map(({ label, value, type }, index) => (
            <span
              className={
                type === "event_date" ||
                /^event date$/i.test(label) ||
                /^date$/i.test(label)
                  ? "story-detail story-detail-date"
                  : "story-detail"
              }
              key={type + "-" + label + "-" + index}
            >
              <strong>{label}</strong>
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
          aria-label={"Open original source for " + article.title}
        >
          {sourceLabel}
          <ExternalLink size={14} />
        </a>
      )}
    </article>
  );
}
export default function Home({ lang, roleLabels }) {
  const { user } = useAuth();
  const { prices, news, loading, error } = usePlatform();
  const centers = [...new Set(prices.map((r) => r.economic_center))];
  const [chosen, setCenter] = useState("Dambulla");
  const center = centers.includes(chosen) ? chosen : centers[0] || "";
  const rows = prices.filter((r) => r.economic_center === center);
  const publishedNews = news.filter(
    (article) =>
      !/^(?:Test|Demo) bulletin(?:\s|$)/i.test(article.title || "") &&
      !/\.example(?:\/|$)/i.test(article.source_url || ""),
  );
  const t = copy[lang];
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy" lang={lang.toLowerCase()}>
          <h1>
            {t[0]}
            <br />
            <em>{t[1]}</em>
          </h1>
          <p>{t[2]}</p>
          <div className="actions">
            <a href="#portals" className="btn light">
              {t[3]}
              <ArrowRight size={16} />
            </a>
            <Link to="/trace" className="btn glass">
              <ScanLine size={17} />
              {t[4]}
            </Link>
          </div>
        </div>
        <span className="hero-location">
          <MapPin size={14} />
          Sri Lanka
        </span>
      </section>
      <section id="portals">
        <div className="section-title">
          <h2>{t[5]}</h2>
          <span>
            <Layers size={14} />4 workspaces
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
              <h3>{roleLabels[i + 1]}</h3>
              <p>{p.description}</p>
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
              <h2>Daily Economic Center Market Prices</h2>
              <p>Wholesale price range in LKR per kilogram</p>
            </div>
          </div>
          <div className="market-controls">
            <label className="center-select">
              <MapPin size={15} />
              <select
                aria-label="Economic center"
                value={center}
                onChange={(e) => setCenter(e.target.value)}
              >
                {centers.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
            <small>{rows[0]?.price_date?.slice(0, 10)}</small>
          </div>
          <table className="prices">
            <thead>
              <tr>
                <th>Commodity</th>
                <th>Min LKR/kg</th>
                <th>Max LKR/kg</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const min = +r.min_price_lkr,
                  max = +r.max_price_lkr;
                const cropImage =
                  cropImages[r.crop_type?.trim().toLowerCase()] ||
                  "/images/farmer-harvest.jpg";
                return (
                  <tr key={r.crop_type}>
                    <td>
                      <div className="commodity-product">
                        <img
                          className="produce-image"
                          src={cropImage}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                        />
                        <strong className="commodity-name">{r.crop_type}</strong>
                      </div>
                    </td>
                    <td>{min.toFixed(2)}</td>
                    <td>{max.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="market-source">
            Only vegetables with a reported price for this center are listed.{" "}
            Source:{" "}
            <a
              href={
                rows[0]?.source_url || "https://www.harti.gov.lk/daily-price.php"
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              {rows[0]?.price_date
                ? `HARTI daily bulletin (${formatNewsDate(rows[0].price_date)})`
                : "HARTI daily price reports"}
            </a>
          </p>
          {!rows.length && (
            <p>
              {loading
                ? "Loading prices…"
                : error
                  ? "Prices unavailable"
                  : "No published prices yet."}
            </p>
          )}
        </section>
        <section className="panel intel-card">
          <div className="panel-head">
            <div className="section-icon">
              <Newspaper size={20} />
            </div>
            <div>
              <h2>Gov Agri News</h2>
              <p>
                AI summarized <Globe2 size={12} /> Government bulletins
              </p>
            </div>
          </div>
          {!publishedNews.length && (
            <p>
              {loading
                ? "Loading bulletins…"
                : error
                  ? "Bulletins unavailable"
                  : "No published bulletins yet."}
            </p>
          )}
          {publishedNews.map((n) => (
            <NewsItem key={n.news_id + lang} article={n} language={lang} />
          ))}
        </section>
      </div>
    </div>
  );
}
