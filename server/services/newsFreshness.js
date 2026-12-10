const NEWS_MAX_AGE_MONTHS = 3;
const UNAVAILABLE_NOTICE =
  /\b(?:out of stock|sold out|no longer available|not available|fully booked|registration closed|applications closed)\b/i;
const NON_AGRICULTURAL_COOKING_NOTICE = /\bcooked foods?\b/i;

function getNewsCutoff(today) {
  const date = new Date(today + "T00:00:00.000Z");
  const targetMonth = date.getUTCMonth() - NEWS_MAX_AGE_MONTHS;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const month = (targetMonth + 12) % 12;
  const day = Math.min(
    date.getUTCDate(),
    new Date(Date.UTC(targetYear, month + 1, 0)).getUTCDate(),
  );
  return new Date(Date.UTC(targetYear, month, day))
    .toISOString()
    .slice(0, 10);
}

function parseEnglishDate(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  const numeric = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  const date = numeric
    ? new Date(
        Date.UTC(
          Number(numeric[1]),
          Number(numeric[2]) - 1,
          Number(numeric[3]),
        ),
      )
    : new Date(text);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function isNewsCurrent(article, today = new Date().toISOString().slice(0, 10)) {
  if (/\.example(?:\/|$)/i.test(article.source_url || "")) return false;

  const summaries = article.ai_summaries || {};
  if (summaries.unavailable === true) return false;
  const content = [
    article.title,
    summaries.EN,
    summaries.SI,
    summaries.TA,
  ]
    .filter((value) => typeof value === "string")
    .join(" ");
  if (
    UNAVAILABLE_NOTICE.test(content) ||
    NON_AGRICULTURAL_COOKING_NOTICE.test(content)
  )
    return false;

  const evergreen = summaries.evergreen === true;
  const freshnessDate = parseEnglishDate(
    evergreen ? article.checked_date : article.published_date,
  );
  if (!freshnessDate || freshnessDate > today) return false;
  if (freshnessDate < getNewsCutoff(today)) return false;

  const highlights = Array.isArray(summaries.highlights)
    ? summaries.highlights
    : [];
  for (const highlight of highlights) {
    if (!["event_date", "deadline"].includes(highlight.type)) continue;
    const date = parseEnglishDate(highlight.EN?.value);
    if (date && date < today) return false;
  }
  return true;
}

module.exports = { getNewsCutoff, isNewsCurrent };
