const fs = require("node:fs");
const { pool, transaction } = require("./pool");
transaction(async (db) => {
  await db.query(fs.readFileSync(require.resolve("./demo-seed.sql"), "utf8"));
  await require("./seed-accounts").seedAccounts(db);
})
  .then(() => console.log("Hackathon seed records ready."))
  .catch((e) => {
    console.error("Seed transaction rolled back:", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
