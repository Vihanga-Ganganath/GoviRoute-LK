const { withHubLocation } = require("./hubLocations");
const { pool } = require("../db/pool");
function fail(statusCode, message) {
  throw Object.assign(new Error(message), { statusCode });
}
function required(value, label, max = 140) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max)
    fail(400, "Enter a valid " + label + ".");
  return value.trim();
}
function number(value, label, min, max, decimals = 2) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === "" ||
    !Number.isFinite(+value) ||
    +value < min ||
    +value > max ||
    Math.abs(+value * 10 ** decimals - Math.round(+value * 10 ** decimals)) >
      0.00001
  )
    fail(400, "Enter a valid " + label + ".");
  return +value;
}
async function actor(db, id, roles) {
  const {
    rows: [user],
  } = await db.query(
    "SELECT user_id,full_name,role,district FROM users WHERE user_id=$1",
    [id],
  );
  if (!user || !roles.includes(user.role))
    fail(400, "Select an actor with the required role.");
  return user;
}
const listingsSql = `SELECT l.*,round(l.quantity_kg * l.unit_price_lkr, 2) AS booking_total_lkr,COALESCE(l.district,u.district) AS district,u.full_name AS farmer,u.full_name AS farmer_name,u.phone_number AS farmer_phone,q.full_name AS officer,q.full_name AS qa_officer_name,l.farm_address,l.source_channel,COALESCE(l.remaining_weight_kg,l.quantity_kg) AS remaining_weight_kg,
 ST_Y(location) lat,ST_X(location) lng,(SELECT stars FROM user_ratings r WHERE r.reference_id=l.listing_id AND r.reviewer_id=l.booked_by_agent_id ORDER BY r.created_at DESC LIMIT 1) rating
 FROM crop_listings l JOIN users u ON u.user_id=l.farmer_id LEFT JOIN users q ON q.user_id=l.qa_officer_id`;
const contributionsSql = `SELECT c.*,u.full_name farmer,q.full_name officer,l.district FROM export_lot_contributions c JOIN users u ON u.user_id=c.farmer_id LEFT JOIN users q ON q.user_id=c.qa_officer_id JOIN export_hub_lots l USING(lot_id)`;
async function lots(code) {
  const { rows } = await pool.query(
    `SELECT l.*,COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.contribution_id) FROM (${contributionsSql}) c WHERE c.lot_id=l.lot_id AND c.verification_status='POOLED'),'[]') contributions FROM export_hub_lots l ${code === undefined ? "" : "WHERE upper(l.qr_certificate_code)=upper($1)"} ORDER BY l.created_at DESC`,
    code === undefined ? [] : [code],
  );
  return rows.map(withHubLocation);
}
async function lockPool(db, hub, crop) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    JSON.stringify([hub, crop]),
  ]);
}
async function collecting(db, hub, district, crop) {
  const {
    rows: [existing],
  } = await db.query(
    "SELECT * FROM export_hub_lots WHERE hub_name=$1 AND crop_type=$2 AND grade='A' AND status='COLLECTING' AND current_weight_kg<target_weight_kg ORDER BY created_at,lot_id LIMIT 1 FOR UPDATE",
    [hub, crop],
  );
  if (existing) return existing;
  return (
    await db.query(
      `INSERT INTO export_hub_lots(hub_name,district,crop_type,qr_certificate_code) VALUES($1,$2::text,$3,'GOVI-EXP-'||upper(substr($2::text,1,3))||'-'||upper(gen_random_uuid()::text)) RETURNING *`,
      [hub, district, crop],
    )
  ).rows[0];
}
module.exports = {
  fail,
  number,
  required,
  actor,
  listingsSql,
  contributionsSql,
  lots,
  lockPool,
  collecting,
};
