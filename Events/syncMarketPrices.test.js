const assert = require("node:assert/strict");
const test = require("node:test");
const {
  findLatestBulletin,
  importDecision,
  parsePriceCells,
  parsePriceRows,
} = require("./syncMarketPrices");

const sourceUrl =
  "https://www.harti.gov.lk/assets/pdf/food_price/daily/eng/2026/December/Vegetable%20Prices%20(2026.12.09).pdf";
const priceDate = "2026-12-09";
const sourceLabels = [
  "Beans",
  "Carrot",
  "Leeks",
  "Beet root",
  "Beet root (N Eliya)",
  "Knolkhol",
  "Radish",
  "Cabbage (N'Eliya)",
  "Cabbage (Kandy)",
  "Tomato",
  "Ladies Fingers",
  "Brinjals",
  "Capsicum",
  "Pumpkin",
  "Cucumber",
  "Bitter Gourd",
  "Snake Gourd",
  "Drumstick",
  "Luffa",
  "Long Beans",
  "Ash Plantains",
  "Green Chillies",
  "Lime",
  "Sweet Potato",
  "Manioc",
  "Eggplant",
  "Potato (Imported)",
  "Potato (Welimada)",
  "Potato (Nuwaraeliya)",
  "B'Onion Imported",
  "Big-onion Local",
];

function makePdfItems(
  labels,
  missingLabels = new Set(),
  emptyCells = new Set(),
) {
  const items = [];
  for (let column = 0; column < 10; column += 1) {
    items.push({
      str: "2026.12.09",
      transform: [1, 0, 0, 1, 100 + column * 48, 720],
    });
  }
  labels.forEach((label, rowIndex) => {
    const y = 680 - rowIndex * 12;
    items.push({ str: label, transform: [1, 0, 0, 1, 22, y] });
    for (let column = 0; column < 10; column += 1) {
      if (emptyCells.has(`${label}:${column}`)) continue;
      const missing =
        ((column === 0 || column === 2) &&
          (missingLabels.has(label) || label === "Drumstick"));
      const text = missing ? "-" : `${100 + column} - ${110 + column}`;
      items.push({
        str: text,
        transform: [1, 0, 0, 1, 105 + column * 48, y],
      });
    }
  });
  return items;
}

test("selects the newest English report using the date in its PDF URL", () => {
  const html = `
    <table>
      <tr><td>2026-12-08</td><td>English</td><td><a href="assets/2026.12.08.pdf">Download</a></td></tr>
      <tr><td>2026-12-10</td><td>English</td><td><a href="assets/2026.12.09.pdf">Download</a></td></tr>
      <tr><td>2026-12-09</td><td>Sinhala</td><td><a href="assets/2026.12.09-si.pdf">Download</a></td></tr>
      <tr><td>2026-05-02</td><td>English</td><td><a href="assets/archive/">Archive</a></td></tr>
    </table>`;
  const bulletin = findLatestBulletin(html);
  assert.equal(bulletin.reportDate, priceDate);
  assert.equal(bulletin.listingDate, "2026-12-10");
  assert.equal(
    bulletin.sourceUrl,
    "https://www.harti.gov.lk/assets/2026.12.09.pdf",
  );
});

test("maps English and Sinhala crop labels and extracts target-center ranges", () => {
  const labels = [...sourceLabels];
  labels[0] = "බ ෝංචි";
  const records = parsePriceRows(
    makePdfItems(labels, new Set(), new Set(["බ ෝංචි:1"])),
    priceDate,
    sourceUrl,
  );
  assert.equal(records.length, 60);
  assert.deepEqual(records[0], {
    economic_center: "Peliyagoda",
    crop_type: "Green beans",
    min_price_lkr: 100,
    max_price_lkr: 110,
    price_date: priceDate,
    source_url: sourceUrl,
  });
  assert.equal(records[3].economic_center, "Dambulla");
  assert.equal(records[3].crop_type, "Carrot");
  assert.equal(
    records.find(
      (row) =>
        row.crop_type === "Green beans" && row.economic_center === "Dambulla",
    ).min_price_lkr,
    102,
  );
  assert.equal(
    records.find((row) => row.crop_type === "Cabbage (Nuwara Eliya)")
      .economic_center,
    "Peliyagoda",
  );
  assert.equal(
    records.find((row) => row.crop_type === "Potato (Welimada)").crop_type,
    "Potato (Welimada)",
  );
});

test("omits unquoted prices and rejects malformed market rows", () => {
  const labels = [...sourceLabels];
  const records = parsePriceRows(
    makePdfItems(labels, new Set(["Tomato"])),
    priceDate,
    sourceUrl,
  );
  assert.equal(records.some((row) => row.crop_type === "Tomato"), false);
  assert.throws(
    () =>
      parsePriceCells(
        [
          { x: 100, text: "100 - 90" },
          ...Array.from({ length: 9 }, (_, i) => ({
            x: 148 + i * 48,
            text: "-",
          })),
        ],
        Array.from({ length: 10 }, (_, i) => 100 + i * 48),
      ),
    /malformed price cell/,
  );
});

test("does not import stale or already-current reports", () => {
  assert.equal(importDecision("2026-12-09", null), "import");
  assert.equal(importDecision("2026-12-09", "2026-12-09"), "already-current");
  assert.equal(importDecision("2026-12-08", "2026-12-09"), "stale");
});
