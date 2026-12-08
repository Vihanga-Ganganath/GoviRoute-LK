const path = require("node:path");
const { Pool } = require("pg");
require("dotenv").config({
  path: [path.join(__dirname, "../.env"), path.join(__dirname, "../../.env")],
  quiet: true,
});

function databaseUrl(raw) {
  if (!raw) throw Error("Set DATABASE_URL in server/.env.");
  // Supabase passwords sometimes contain raw URL delimiters. Encode only the userinfo.
  const match = raw.match(
    /^(postgres(?:ql)?:\/\/)([^:]+):([\s\S]*)@([\w.-]+(?::\d+)?\/[^@]*)$/i,
  );
  try {
    const encode = (value) => {
      try {
        return encodeURIComponent(decodeURIComponent(value));
      } catch {
        return encodeURIComponent(value);
      }
    };
    const url = new URL(
      match
        ? match[1] + encode(match[2]) + ":" + encode(match[3]) + "@" + match[4]
        : raw,
    );
    for (const key of ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert"])
      url.searchParams.delete(key);
    return url.toString();
  } catch {
    throw Error(
      "DATABASE_URL is invalid. Use the PostgreSQL connection URI from Supabase.",
    );
  }
}
const pool = new Pool({
  connectionString: databaseUrl(process.env.DATABASE_URL),
  ssl: { rejectUnauthorized: false },
  max: 6,
  connectionTimeoutMillis: 10000,
});
pool.on("error", () =>
  console.error("PostgreSQL idle connection interrupted."),
);
async function transaction(fn) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  } finally {
    db.release();
  }
}
module.exports = { pool, transaction };
