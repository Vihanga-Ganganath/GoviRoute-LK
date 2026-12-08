const express = require("express");
const jwt = require("jsonwebtoken");
const { pool } = require("./db/pool");
const { verifyPassword } = require("./services/passwords");
const secret = process.env.JWT_SECRET;
if (!secret || Buffer.byteLength(secret) < 32)
  throw Error(
    "Set JWT_SECRET to a random value of at least 32 bytes in server/.env.",
  );
const issuer = "goviroute-lk";
const fields = "user_id AS id,full_name,email,role,district,avg_rating";
const unauthorized = (res) =>
  res.status(401).json({ error: "Please sign in to continue." });
async function requireAuth(req, res, next) {
  const token = /^Bearer (\S+)$/.exec(req.get("Authorization") || "")?.[1];
  if (!token) return unauthorized(res);
  let claims;
  try {
    claims = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer,
      audience: "goviroute-portals",
    });
  } catch {
    return unauthorized(res);
  }
  const {
    rows: [user],
  } = await pool.query(
    "SELECT " +
      fields +
      " FROM users WHERE user_id=$1 AND password_hash IS NOT NULL",
    [claims.sub],
  );
  if (!user) return unauthorized(res);
  req.user = user;
  next();
}
const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res
          .status(403)
          .json({ error: "Your account does not have access to this portal." });
const auth = express.Router();
auth.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
auth.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 120 ||
    typeof password !== "string" ||
    !password ||
    password.length > 1024
  )
    return res.status(400).json({ error: "Enter a valid email and password." });
  const {
    rows: [row],
  } = await pool.query(
    "SELECT " +
      fields +
      ",password_hash FROM users WHERE lower(btrim(email))=$1 AND password_hash IS NOT NULL",
    [email.trim().toLowerCase()],
  );
  if (!(await verifyPassword(password, row?.password_hash)))
    return res.status(401).json({ error: "Incorrect email or password." });
  const { password_hash, ...user } = row;
  const token = jwt.sign({}, secret, {
    algorithm: "HS256",
    issuer,
    audience: "goviroute-portals",
    subject: user.id,
    expiresIn: "8h",
  });
  res.json({ token, user });
});
auth.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));
module.exports = { auth, requireAuth, requireRole };
