const LISTING_URL = "https://www.harti.gov.lk/daily-price.php";
const MAX_PDF_BYTES = 25 * 1024 * 1024;
const TARGET_COLUMNS = { Peliyagoda: 0, Dambulla: 2 };

const cropAliases = new Map();
const addCrop = (cropType, aliases) => {
  for (const alias of aliases) cropAliases.set(normalizeLabel(alias), cropType);
};
function normalizeLabel(label) {
  return label
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s()[\].,'’\-]/g, "");
}

addCrop("Green beans", ["Beans", "Green beans", "බෝංචි"]);
addCrop("Carrot", ["Carrot", "කැරට්"]);
addCrop("Leeks", ["Leeks", "ලීක්ස්"]);
addCrop("Beetroot", ["Beet root", "Beetroot", "බීට්ූට්"]);
addCrop("Beetroot (Nuwara Eliya)", [
  "Beet root (N Eliya)",
  "Beetroot (Nuwara Eliya)",
  "බීට්ූට් (නුවරඑළිය)",
]);
addCrop("Knolkhol", ["Knolkhol", "කොල්රාබි", "බබකල්"]);
addCrop("Radish", ["Radish", "Raddish", "රාබු"]);
addCrop("Cabbage (Nuwara Eliya)", [
  "Cabbage (N Eliya)",
  "Cabbage (N'Eliya)",
  "බ වා (නුවරඑළිය)",
]);
addCrop("Cabbage", ["Cabbage (Kandy)", "Cabbage", "බ වා (නුවර)"]);
addCrop("Tomato", ["Tomato", "තක්කාලි"]);
addCrop("Ladies Fingers", ["Ladies Fingers", "Ladies Finger", "ණ්ඩක්කා"]);
addCrop("Brinjals", ["Brinjals", "වම්බටු", "වම්ටු"]);
addCrop("Capsicum", ["Capsicum", "මාළු මිරිස්"]);
addCrop("Pumpkin", ["Pumpkin", "වට්ටක්කා"]);
addCrop("Cucumber", ["Cucumber", "පිපිඤ්ඤා"]);
addCrop("Bitter Gourd", ["Bitter Gourd", "කරවිල"]);
addCrop("Snake Gourd", ["Snake Gourd", "පතෝල", "පබතල"]);
addCrop("Drumstick", ["Drumstick", "මුරුංගා", "මුරෝං ා"]);
addCrop("Luffa", ["Luffa", "වැටකොළු", "වැටබකාළු"]);
addCrop("Long Beans", ["Long Beans", "මෑකරල්"]);
addCrop("Ash Plantains", ["Ash Plantains", "අළුකෙසෙල්", "අළු බකබසල්"]);
addCrop("Green Chillies", ["Green Chillies", "Green Chilies", "අමු මිරිස්"]);
addCrop("Lime", ["Lime", "දෙහි", "බෙහි"]);
addCrop("Sweet Potato", ["Sweet Potato", "Sweet Potatoe", "බතල", "තල"]);
addCrop("Manioc", ["Manioc", "Cassava", "මඤ්ඤොක්කා", "මඤ්බඤාක්කා"]);
addCrop("Eggplant", ["Eggplant", "එළබටු", "එළ ටු"]);
addCrop("Potato (Imported)", [
  "Potato (Imported)",
  "Potato Imported",
  "අර්තාපල් (ආනයනික)",
  "අර්තාපල් (ආ යනික)",
]);
addCrop("Potato (Welimada)", [
  "Potato (Welimada)",
  "Potato Welimada",
  "අර්තාපල් (වැලිමඩ)",
]);
addCrop("Potato (Nuwaraeliya)", [
  "Potato (Nuwaraeliya)",
  "Potato (Nuwara Eliya)",
  "අර්තාපල් (නුවරඑළිය)",
]);
addCrop("Big Onion (Imported)", [
  "B'Onion Imported",
  "Big Onion (Imported)",
  "බලාකුළූණු (ආනයනික)",
  "බලාකුළූණු (ආ යනික)",
]);
addCrop("Big Onion (Local)", [
  "Big-onion Local",
  "Big Onion (Local)",
  "බලාකුළූණු දේශීය",
  "බලාකුළූණු බේශීය",
]);

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) throw Error(`Invalid HARTI date: ${value}`);
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(+year, +month - 1, +day));
  if (
    date.getUTCFullYear() !== +year ||
    date.getUTCMonth() !== +month - 1 ||
    date.getUTCDate() !== +day
  ) {
    throw Error(`Invalid HARTI date: ${value}`);
  }
  return `${year}-${month}-${day}`;
}

function dateFromUrl(url) {
  const match = /((?:19|20)\d{2})[.-](\d{1,2})[.-](\d{1,2})/.exec(
    new URL(url).pathname,
  );
  if (!match) return null;
  return parseDate(
    `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`,
  );
}

function findLatestBulletin(html, listingUrl = LISTING_URL) {
  const cheerio = require("cheerio");
  const $ = cheerio.load(html);
  const bulletins = [];

  $("tr").each((_, row) => {
    const cells = $(row).find("td");
    if (cells.length < 2 || !/^english$/i.test($(cells[1]).text().trim())) return;
    const href = $(row).find("a[href]").first().attr("href");
    if (!href) return;
    const url = new URL(href, listingUrl);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "www.harti.gov.lk"
    ) {
      throw Error("HARTI listing contains an unexpected bulletin URL.");
    }
    if (!url.pathname.toLowerCase().endsWith(".pdf")) return;

    const listingDate = parseDate($(cells[0]).text().trim());
    bulletins.push({
      reportDate: dateFromUrl(url.href) || listingDate,
      listingDate,
      sourceUrl: url.href,
    });
  });

  if (!bulletins.length) throw Error("No English HARTI PDF bulletins were found.");
  bulletins.sort(
    (a, b) =>
      b.reportDate.localeCompare(a.reportDate) ||
      b.listingDate.localeCompare(a.listingDate),
  );
  return bulletins[0];
}

function getColumnAnchors(items) {
  const dateRows = new Map();
  for (const item of items) {
    if (!/^20\d{2}[.-]\d{2}[.-]\d{2}$/.test(item.str?.trim() || "")) continue;
    const x = item.transform?.[4];
    const y = item.transform?.[5];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const key = Math.round(y);
    if (!dateRows.has(key)) dateRows.set(key, []);
    dateRows.get(key).push(x);
  }
  const rows = [...dateRows.entries()]
    .filter(([, row]) => row.length === 10)
    .sort(([a], [b]) => b - a);
  if (!rows.length) {
    throw Error("Could not locate the 10 market columns in the HARTI PDF.");
  }
  return rows[0][1].sort((a, b) => a - b);
}

function parsePriceCells(items, anchors) {
  const columnItems = Array.from({ length: 10 }, () => []);
  for (const item of items) {
    let column = -1;
    for (let index = 0; index < anchors.length; index += 1) {
      if (item.x >= anchors[index]) column = index;
      else break;
    }
    if (column < 0) {
      throw Error("A HARTI price cell is outside the market table.");
    }
    columnItems[column].push(item);
  }

  return columnItems.map((cellItems) => {
    const tokens = cellItems
      .sort((a, b) => a.x - b.x)
      .flatMap(({ text }) =>
        (text.match(/\d[\d,]*(?:\.\d+)?|[-–—]/g) || []).map((token) =>
          token.replace(/[–—]/g, "-"),
        ),
      );
    if (!tokens.length || (tokens.length === 1 && tokens[0] === "-")) {
      return null;
    }
    const min = Number(tokens[0]?.replace(/,/g, ""));
    const max = Number(tokens[2]?.replace(/,/g, ""));
    if (
      tokens.length !== 3 ||
      !Number.isFinite(min) ||
      tokens[1] !== "-" ||
      !Number.isFinite(max) ||
      min < 0 ||
      max < min
    ) {
      throw Error("HARTI PDF contains a malformed price cell.");
    }
    return { min, max };
  });
}

function parsePriceRows(items, priceDate, sourceUrl) {
  const anchors = getColumnAnchors(items);
  const lines = new Map();
  for (const item of items) {
    const text = item.str?.trim();
    const x = item.transform?.[4];
    const y = item.transform?.[5];
    if (!text || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    const key = Math.round(y);
    if (!lines.has(key)) lines.set(key, []);
    lines.get(key).push({ text, x });
  }

  const parsedRows = [];
  const seenCrops = new Set();
  for (const line of lines.values()) {
    line.sort((a, b) => a.x - b.x);
    const label = line
      .filter((item) => item.x < 100)
      .map((item) => item.text)
      .join(" ");
    const cropType = cropAliases.get(normalizeLabel(label));
    if (!cropType) continue;

    const cellItems = line
      .filter((item) => item.x >= 100)
      .map((item) => ({ text: item.text, x: item.x }));
    if (!cellItems.length) continue;
    if (seenCrops.has(cropType)) {
      throw Error(`Duplicate HARTI crop row: ${cropType}`);
    }
    seenCrops.add(cropType);
    try {
      parsedRows.push({ cropType, cells: parsePriceCells(cellItems, anchors) });
    } catch (error) {
      throw Error(`Invalid HARTI row for ${cropType}: ${error.message}`);
    }
  }

  if (parsedRows.length < 30) {
    throw Error(
      `Only ${parsedRows.length} HARTI crop rows were recognized; refusing to import.`,
    );
  }

  const records = [];
  for (const row of parsedRows) {
    for (const [economicCenter, column] of Object.entries(TARGET_COLUMNS)) {
      const range = row.cells[column];
      if (!range) continue;
      records.push({
        economic_center: economicCenter,
        crop_type: row.cropType,
        min_price_lkr: range.min,
        max_price_lkr: range.max,
        price_date: priceDate,
        source_url: sourceUrl,
      });
    }
  }

  for (const center of Object.keys(TARGET_COLUMNS)) {
    const count = records.filter((row) => row.economic_center === center).length;
    if (count < 15) {
      throw Error(
        `Only ${count} prices were found for ${center}; refusing to import.`,
      );
    }
  }
  return records;
}

function importDecision(reportDate, latestDate) {
  if (!latestDate || reportDate > latestDate) return "import";
  return reportDate === latestDate ? "already-current" : "stale";
}

async function fetchResponse(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    headers: { "user-agent": "GoviRoute-LK market-price sync" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw Error(`HARTI request failed with HTTP ${response.status}.`);
  return response;
}

async function downloadPdf(sourceUrl, fetchImpl = fetch) {
  const response = await fetchResponse(sourceUrl, fetchImpl);
  const contentLength = Number(response.headers.get("content-length"));
  if (contentLength > MAX_PDF_BYTES) throw Error("HARTI PDF is too large.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_PDF_BYTES) throw Error("HARTI PDF is too large.");
  if (bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
    throw Error("HARTI bulletin download is not a PDF.");
  }
  return bytes;
}

async function parseBulletinPdf(bytes, priceDate, sourceUrl) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useSystemFonts: true,
    verbosity: 0,
  });
  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages < 2) throw Error("HARTI PDF has no market-price table page.");
    const page = await pdf.getPage(2);
    const content = await page.getTextContent();
    return parsePriceRows(content.items, priceDate, sourceUrl);
  } finally {
    await loadingTask.destroy();
  }
}

async function syncMarketPrices({ transaction, fetchImpl = fetch }) {
  const listingResponse = await fetchResponse(LISTING_URL, fetchImpl);
  const bulletin = findLatestBulletin(await listingResponse.text());
  const pdfBytes = await downloadPdf(bulletin.sourceUrl, fetchImpl);
  const prices = await parseBulletinPdf(
    pdfBytes,
    bulletin.reportDate,
    bulletin.sourceUrl,
  );

  return transaction(async (db) => {
    await db.query(
      "SELECT pg_advisory_xact_lock(hashtext('goviroute_harti_market_prices')::bigint)",
    );
    const latest = (
      await db.query("SELECT max(price_date)::text AS latest_date FROM market_prices")
    ).rows[0].latest_date;
    const decision = importDecision(bulletin.reportDate, latest);
    if (decision !== "import") {
      return {
        status: decision,
        reportDate: bulletin.reportDate,
        latestDate: latest,
        count: 0,
      };
    }

    const values = [];
    const placeholders = prices.map((price, index) => {
      const start = index * 6;
      values.push(
        price.economic_center,
        price.crop_type,
        price.min_price_lkr,
        price.max_price_lkr,
        price.price_date,
        price.source_url,
      );
      return `($${start + 1},$${start + 2},$${start + 3},$${start + 4},$${start + 5},$${start + 6})`;
    });
    await db.query(
      `INSERT INTO market_prices (economic_center,crop_type,min_price_lkr,max_price_lkr,price_date,source_url) VALUES ${placeholders.join(",")}`,
      values,
    );
    return {
      status: "imported",
      reportDate: bulletin.reportDate,
      latestDate: bulletin.reportDate,
      count: prices.length,
    };
  });
}

async function main() {
  let pool;
  try {
    const db = require("../server/db/pool");
    pool = db.pool;
    const result = await syncMarketPrices({
      transaction: db.transaction,
    });
    if (result.status === "imported") {
      console.log(
        `Imported ${result.count} HARTI prices for ${result.reportDate} from the official bulletin.`,
      );
    } else if (result.status === "already-current") {
      console.log(`HARTI prices are already current for ${result.reportDate}.`);
    } else {
      console.log(
        `Skipped HARTI report ${result.reportDate}; the database already has newer prices (${result.latestDate}).`,
      );
    }
  } catch (error) {
    console.error("Market-price sync failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (pool) await pool.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Market-price sync failed:", error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  findLatestBulletin,
  importDecision,
  normalizeLabel,
  parsePriceCells,
  parsePriceRows,
  syncMarketPrices,
};
