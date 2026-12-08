const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const options = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64, options);
  return ["scrypt-v1", salt, key.toString("hex")].join(":");
}
async function verifyPassword(password, hash) {
  const [version, salt, digest] = String(hash || "").split(":");
  const valid =
    version === "scrypt-v1" &&
    /^[a-f0-9]{32}$/.test(salt) &&
    /^[a-f0-9]{128}$/.test(digest);
  const key = await derive(
    password,
    valid ? salt : "0".repeat(32),
    64,
    options,
  );
  return valid && timingSafeEqual(key, Buffer.from(digest, "hex"));
}
module.exports = { hashPassword, verifyPassword };
