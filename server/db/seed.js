const fs = require("node:fs");
const { pool, transaction } = require("./pool");
transaction((db) =>
  db.query(fs.readFileSync(require.resolve("./demo-seed.sql"), "utf8")),
)
  .then(() => console.log("Hackathon seed records ready."))
  .catch((e) => {
    console.error("Seed transaction rolled back:", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
