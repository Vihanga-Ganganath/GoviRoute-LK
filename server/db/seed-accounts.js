const samples = require("../../shared/sample-accounts.json");
const { hashPassword } = require("../services/passwords");
const actors = {
  FARMER: [
    "11111111-1111-4111-8111-111111111101",
    "Kamal Perera",
    "+94771001001",
    "Matale",
  ],
  QA_OFFICER: [
    "22222222-2222-4222-8222-222222222201",
    "Dr. Ruwan Bandara",
    "+94712002001",
    "Matale",
  ],
  AGENT: [
    "44444444-4444-4444-8444-444444444401",
    "Island Produce Buyers",
    "+94112304001",
    "Matale",
  ],
  EXPORTER: [
    "33333333-3333-4333-8333-333333333301",
    "Ceylon Spice Exports",
    "+94112303001",
    "Colombo",
  ],
  FOREIGN_BUYER: [
    "55555555-5555-4555-8555-555555555501",
    "Overseas Spice Trading",
    "+94112305001",
    "Galle",
  ],
};
async function seedAccounts(db) {
  for (const { role, email, password } of samples) {
    const [id, name, phone, district] = actors[role];
    await db.query(
      "INSERT INTO users(user_id,full_name,phone_number,role,district) VALUES($1,$2,$3,$4,$5) ON CONFLICT (user_id) DO NOTHING",
      [id, name, phone, role, district],
    );
    await db.query(
      "UPDATE users SET email=$2,password_hash=$3 WHERE user_id=$1 AND role=$4 AND phone_number=$5 AND password_hash IS NULL AND (email IS NULL OR lower(btrim(email))=$2)",
      [id, email, await hashPassword(password), role, phone],
    );
  }
}
module.exports = { seedAccounts };
if (require.main === module) {
  const { transaction, pool } = require("./pool");
  transaction(seedAccounts)
    .then(() => console.log("Sample account seed completed."))
    .catch((e) => {
      console.error("Sample account seed rolled back:", e.code || e.name);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
