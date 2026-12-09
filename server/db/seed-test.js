const { buildFixtures } = require("./test-fixtures");

// Identifiers below and fixture column names are repository constants. All data is bound.
const primaryKeys = {
  users: "user_id",
  crop_listings: "listing_id",
  export_hub_lots: "lot_id",
  export_lot_contributions: "contribution_id",
  agri_resources: "resource_id",
  resource_bookings: "booking_id",
  user_ratings: "rating_id",
  gov_agri_news: "news_id",
  market_prices: "price_id",
};

async function seedTestData(db) {
  const fixtures = await buildFixtures();
  const { rows: schema } = await db.query(
    "SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=ANY($1::text[])",
    [Object.keys(primaryKeys)],
  );
  const summary = [];
  for (const [table, pk] of Object.entries(primaryKeys)) {
    const rows = fixtures[table];
    const columns = schema
      .filter((c) => c.table_name === table)
      .map((c) => c.column_name);
    const keys = Object.keys(rows[0]);
    if (
      keys.length !== columns.length ||
      keys.some((k) => !columns.includes(k))
    ) {
      throw Error(
        table +
          ": fixture columns differ from the installed schema. Check migrations and fixture definitions.",
      );
    }
    if (
      rows.some((row) => keys.some((k) => row[k] === undefined)) ||
      rows.filter((row) => keys.every((k) => row[k] !== null)).length < 5
    ) {
      throw Error(
        table +
          ": expected five complete examples and explicit values for every column.",
      );
    }
    const values = [];
    const tuples = rows.map(
      (row) => "(" + keys.map((k) => "$" + values.push(row[k])).join(",") + ")",
    );
    const inserted = await db.query(
      "INSERT INTO " +
        table +
        " (" +
        keys.join(",") +
        ") VALUES " +
        tuples.join(",") +
        " ON CONFLICT (" +
        pk +
        ") DO NOTHING RETURNING " +
        pk,
      values,
    );
    const {
      rows: [counts],
    } = await db.query(
      "SELECT count(*)::int AS total, count(*) FILTER (WHERE " +
        pk +
        "=ANY($1::uuid[]))::int AS fixtures FROM " +
        table,
      [rows.map((r) => r[pk])],
    );
    if (counts.fixtures !== rows.length)
      throw Error(table + ": incomplete fixture set.");
    summary.push({
      table,
      inserted: inserted.rows.length,
      fixtures: counts.fixtures,
      total: counts.total,
    });
  }
  return summary;
}

module.exports = { seedTestData };
if (require.main === module) {
  const { pool, transaction } = require("./pool");
  transaction(seedTestData)
    .then((summary) => console.table(summary))
    .catch((error) => {
      console.error("Test seed rolled back.", error.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
