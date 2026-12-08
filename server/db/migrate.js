const fs = require("node:fs");
const { pool } = require("./pool");
pool
  .query(fs.readFileSync(require.resolve("./portal-fields.sql"), "utf8"))
  .then(() => console.log("Portal fields ready."))
  .catch((e) => {
    console.error("Migration failed:", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
