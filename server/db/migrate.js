const fs = require("node:fs");
const { pool } = require("./pool");
pool
  .query(
    [
      "portal-fields.sql",
      "auth-fields.sql",
      "local-payout.sql",
      "market-price-source.sql",
    ]
      .map((f) => fs.readFileSync(require.resolve("./" + f), "utf8"))
      .join("\n"),
  )
  .then(() => console.log("Database migrations ready."))
  .catch((e) => {
    console.error("Migration failed:", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
