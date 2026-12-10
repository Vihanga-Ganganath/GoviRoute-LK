const { hubs, withHubLocation } = require("../services/hubLocations");
const districts = require("../../shared/districts.json");
const express = require("express");
const { pool, transaction } = require("../db/pool");
const {
  fail,
  number,
  required,
  listingsSql,
  contributionsSql,
  lots,
  lockPool,
  collecting,
} = require("../services/portalDb");
const router = express.Router();
const { requireAuth, requireRole } = require("../auth");
const { isNewsCurrent } = require("../services/newsFreshness");
const publicGet = (path, handler) =>
  router.get(path, async (req, res) => res.json(await handler(req)));
const get = (path, roles, handler) =>
  router.get(path, requireAuth, requireRole(...roles), async (req, res) =>
    res.json(await handler(req)),
  );
const post = (path, roles, handler) =>
  router.post(path, requireAuth, requireRole(...roles), async (req, res) =>
    res.json(
      await transaction((db) =>
        handler(db, req.body || {}, req.params, req.user),
      ),
    ),
  );
publicGet("/health", async () => {
  await pool.query("SELECT 1");
  return { status: "UP", database: "PostgreSQL" };
});
get(
  "/users",
  ["FARMER", "QA_OFFICER", "AGENT", "EXPORTER", "FOREIGN_BUYER"],
  async (req) =>
    (
      await pool.query(
        "SELECT user_id,full_name,role,district,organization_name,country,avg_rating FROM users WHERE ($1::text IS NULL OR role=$1) ORDER BY full_name",
        [req.query.role || null],
      )
    ).rows,
);
publicGet(
  "/market-prices",
  async () =>
    (
      await pool.query(
        "SELECT price_id,economic_center,crop_type,min_price_lkr,max_price_lkr,price_date::text AS price_date,source_url FROM market_prices m WHERE price_date=(SELECT max(price_date) FROM market_prices WHERE economic_center=m.economic_center) ORDER BY economic_center,crop_type",
      )
    ).rows,
);
publicGet(
  "/news",
  async () => {
    const { rows } = await pool.query(
      "SELECT news_id,title,source_url,ai_summaries,published_date::text,scraped_at::date::text AS checked_date FROM gov_agri_news WHERE published_date >= CURRENT_DATE - INTERVAL '3 months' OR ai_summaries ->> 'evergreen' = 'true' ORDER BY published_date DESC",
    );
    return rows.filter((article) => isNewsCurrent(article));
  },
);
get(
  "/listings",
  ["FARMER", "AGENT", "QA_OFFICER"],
  async (req) =>
    (
      await pool.query(
        listingsSql +
          " WHERE ($1::text='QA_OFFICER' OR ($1='FARMER' AND l.farmer_id=$2) OR ($1='AGENT' AND (l.status='AVAILABLE' OR l.booked_by_agent_id=$2))) ORDER BY l.created_at DESC",
        [req.user.role, req.user.id],
      )
    ).rows,
);
get("/qa/pending", ["QA_OFFICER"], async () => ({
  listings: (
    await pool.query(
      listingsSql + " WHERE l.status='PENDING_QA' ORDER BY l.created_at",
    )
  ).rows,
  contributions: (
    await pool.query(
      contributionsSql +
        " WHERE c.verification_status='PENDING_QA' ORDER BY c.submitted_at",
    )
  ).rows,
}));
get(
  "/exports/contributions",
  ["FARMER", "QA_OFFICER"],
  async (req) =>
    (
      await pool.query(
        contributionsSql +
          " WHERE ($1::text='QA_OFFICER' OR c.farmer_id=$2) ORDER BY c.submitted_at DESC",
        [req.user.role, req.user.id],
      )
    ).rows,
);
get("/exports/meta", ["FARMER", "QA_OFFICER", "AGENT", "EXPORTER", "FOREIGN_BUYER"], () => ({ hubs: hubs.map(withHubLocation) }));
get("/exports/lots", ["FARMER", "EXPORTER", "FOREIGN_BUYER"], () => lots());
publicGet("/exports/trace/:qrCode", async (req) => {
  const [lot] = await lots(req.params.qrCode);
  if (!lot) fail(404, "No certificate found for this code.");
  return lot;
});
post("/listings", ["FARMER"], async (db, b, params, user) => {
  const values = [
    user.id,
    required(b.crop_type, "crop", 80),
    number(b.quantity_kg, "weight", 0.01, 99999999),
    number(b.unit_price_lkr, "price", 0, 99999999),
    number(b.lng, "longitude", -180, 180, 8),
    number(b.lat, "latitude", -90, 90, 8),
    required(b.district, "district", 80),
  ];
  return (
    await db.query(
      "INSERT INTO crop_listings(farmer_id,crop_type,quantity_kg,unit_price_lkr,location,district) VALUES($1,$2,$3,$4,ST_SetSRID(ST_MakePoint($5,$6),4326),$7) RETURNING listing_id,status",
      values,
    )
  ).rows[0];
});
post("/listings/:id/price", ["FARMER"], async (db, body, { id }, user) => {
  const price = number(body.unit_price_lkr, "price per kg", 0.01, 99999999.99);
  const { rows } = await db.query(
    "UPDATE crop_listings SET unit_price_lkr=$3 WHERE listing_id=$1 AND farmer_id=$2 AND status=\'AVAILABLE\' AND unit_price_lkr=0 RETURNING listing_id,unit_price_lkr",
    [id, user.id, price],
  );
  if (!rows.length) fail(409, "This listing is unavailable for pricing.");
  return rows[0];
});
post("/listings/:id/book", ["AGENT"], async (db, b, { id }, user) => {
  const { rows } = await db.query(
    "SELECT unit_price_lkr FROM crop_listings WHERE listing_id=$1 AND status='AVAILABLE' FOR UPDATE SKIP LOCKED",
    [id],
  );
  if (!rows.length) fail(409, "This harvest is already reserved or unavailable.");
  if (Number(rows[0].unit_price_lkr) === 0) fail(409, "The farmer must set a price before booking.");
  return (
    await db.query(
      "UPDATE crop_listings SET status='BOOKED',booked_by_agent_id=$2,locked_at=NOW(),allocated_payout_lkr=round(quantity_kg * unit_price_lkr, 2) WHERE listing_id=$1 RETURNING listing_id,farmer_id,booked_by_agent_id,status,locked_at,allocated_payout_lkr",
      [id, user.id],
    )
  ).rows[0];
});
function inspection(b, user) {
  if (!["A", "B"].includes(b.grade)) fail(400, "Choose Grade A or B.");
  return [
    user.id,
    b.grade,
    number(b.verified_weight_kg, "verified weight", 0.01, 100000),
    number(b.moisture_pct, "moisture", 0, 100),
  ];
}
post("/qa/verify-listing/:id", ["QA_OFFICER"], async (db, b, { id }, user) => {
  const fields = inspection(b, user);
  const {
    rows: [row],
  } = await db.query(
    "UPDATE crop_listings SET qa_officer_id=$2,grade=$3,quantity_kg=$4,moisture_pct=$5,verified_at=NOW(),status='AVAILABLE' WHERE listing_id=$1 AND status='PENDING_QA' RETURNING listing_id,status",
    [id, ...fields],
  );
  if (!row) fail(409, "This harvest is no longer pending.");
  return row;
});
post("/exports/contributions", ["FARMER"], async (db, b, params, user) => {
  const crop = required(b.crop_type, "crop", 80),
    hub = required(b.hub_name, "hub"),
    district = required(b.district, "district", 80),
    kg = number(b.estimated_weight_kg, "weight", 0.01, 100000);
  await lockPool(db, hub, crop);
  const lot = await collecting(db, hub, district, crop);
  return (
    await db.query(
      "INSERT INTO export_lot_contributions(lot_id,farmer_id,hub_name,crop_type,estimated_weight_kg) VALUES($1,$2,$3,$4,$5) RETURNING contribution_id,verification_status",
      [lot.lot_id, user.id, hub, crop, kg],
    )
  ).rows[0];
});
post("/qa/verify-export/:id", ["QA_OFFICER"], async (db, b, { id }, user) => {
  const [qa, grade, kg, moisture] = inspection(b, user);
  const {
    rows: [c],
  } = await db.query(
    contributionsSql +
      " WHERE c.contribution_id=$1 AND c.verification_status='PENDING_QA' FOR UPDATE OF c",
    [id],
  );
  if (!c) fail(409, "This contribution is no longer pending.");
  if (grade === "B") {
    const lat = number(
        b.lat ?? districts[c.district]?.[0],
        "hub latitude",
        -90,
        90,
        8,
      ),
      lng = number(
        b.lng ?? districts[c.district]?.[1],
        "hub longitude",
        -180,
        180,
        8,
      );
    await db.query(
      "UPDATE export_lot_contributions SET qa_officer_id=$2,grade='B',verified_weight_kg=$3,moisture_pct=$4,verified_at=NOW(),verification_status='ROUTED_LOCAL' WHERE contribution_id=$1",
      [id, qa, kg, moisture],
    );
    return (
      await db.query(
        "INSERT INTO crop_listings(farmer_id,qa_officer_id,crop_type,quantity_kg,unit_price_lkr,grade,status,location,district,moisture_pct,verified_at) VALUES($1,$2,$3,$4,0,'B','AVAILABLE',ST_SetSRID(ST_MakePoint($5,$6),4326),$7,$8,NOW()) RETURNING listing_id,status",
        [c.farmer_id, qa, c.crop_type, kg, lng, lat, c.district, moisture],
      )
    ).rows[0];
  }
  await lockPool(db, c.hub_name, c.crop_type);
  let remaining = Math.round(kg * 100),
    first = true;
  while (remaining > 0) {
    const lot = await collecting(db, c.hub_name, c.district, c.crop_type);
    const part =
      Math.min(
        remaining,
        Math.round(Number(lot.target_weight_kg) * 100) -
          Math.round(Number(lot.current_weight_kg) * 100),
      ) / 100;
    if (first)
      await db.query(
        "UPDATE export_lot_contributions SET lot_id=$2,qa_officer_id=$3,verified_weight_kg=$4,moisture_pct=$5,grade='A',verification_status='POOLED',verified_at=NOW() WHERE contribution_id=$1",
        [id, lot.lot_id, qa, part, moisture],
      );
    else
      await db.query(
        "INSERT INTO export_lot_contributions(lot_id,farmer_id,qa_officer_id,hub_name,crop_type,estimated_weight_kg,verified_weight_kg,moisture_pct,grade,verification_status,verified_at) VALUES($1,$2,$3,$4,$5,$6,$6,$7,'A','POOLED',NOW())",
        [lot.lot_id, c.farmer_id, qa, c.hub_name, c.crop_type, part, moisture],
      );
    await db.query(
      "UPDATE export_hub_lots SET current_weight_kg=current_weight_kg+$2::numeric,status=CASE WHEN current_weight_kg+$2::numeric>=target_weight_kg THEN 'READY_FOR_SALE' ELSE 'COLLECTING' END WHERE lot_id=$1",
      [lot.lot_id, part],
    );
    remaining -= Math.round(part * 100);
    first = false;
  }
  return { contribution_id: id, verification_status: "POOLED" };
});
post(
  "/exports/lots/:id/acquire",
  ["EXPORTER", "FOREIGN_BUYER"],
  async (db, b, { id }, user) => {
    const foreign = b.buyer_type === "FOREIGN_BUYER";
    if (!foreign && b.buyer_type !== "LICENSED_EXPORTER")
      fail(400, "Choose a buyer pathway.");
    if (foreign !== (user.role === "FOREIGN_BUYER"))
      fail(403, "Buyer pathway must match the signed-in account.");
    const buyer = { user_id: user.id, full_name: user.full_name };
    const sale = number(
        b.total_sale_amount_lkr,
        "sale amount",
        0.01,
        999999999999,
      ),
      fee = number(b.hub_and_logistics_fee_lkr, "fee", 0, sale);
    const {
      rows: [lot],
    } = await db.query(
      "SELECT * FROM export_hub_lots WHERE lot_id=$1 AND status='READY_FOR_SALE' FOR UPDATE",
      [id],
    );
    if (!lot) fail(409, "This lot is no longer available for acquisition.");
    const {
      rows: [check],
    } = await db.query(
      "SELECT sum(verified_weight_kg) kg FROM export_lot_contributions WHERE lot_id=$1 AND verification_status='POOLED'",
      [id],
    );
    if (
      +check.kg !== +lot.current_weight_kg ||
      +check.kg < +lot.target_weight_kg
    )
      fail(409, "Verified contributions do not match the ready lot weight.");
    // Allocate net and fee in cents by cumulative weight; the last row receives the rounding balance.
    await db.query(
      `WITH weights AS (SELECT contribution_id,verified_weight_kg kg,sum(verified_weight_kg) OVER(ORDER BY contribution_id) running FROM export_lot_contributions WHERE lot_id=$1 AND verification_status='POOLED'),
 shares AS (SELECT contribution_id,round(100*kg/$4,2) pct,round(($2::numeric-$3::numeric)*running/$4,2)-round(($2::numeric-$3::numeric)*(running-kg)/$4,2) net,round($3::numeric*running/$4,2)-round($3::numeric*(running-kg)/$4,2) fee FROM weights)
 UPDATE export_lot_contributions c SET weight_share_pct=s.pct,net_payout_lkr=s.net,fee_deduction_lkr=s.fee,gross_share_lkr=s.net+s.fee,payout_status='CALCULATED' FROM shares s WHERE s.contribution_id=c.contribution_id`,
      [id, sale, fee, check.kg],
    );
    const reconciliation = await db.query(
      "SELECT sum(net_payout_lkr) = $2::numeric - $3::numeric AND sum(fee_deduction_lkr) = $3::numeric AND sum(gross_share_lkr) = $2::numeric AS balanced FROM export_lot_contributions WHERE lot_id=$1 AND verification_status='POOLED'",
      [id, sale, fee],
    );
    if (!reconciliation.rows[0].balanced)
      fail(
        409,
        "Farmer allocations do not balance with the sale. Acquisition cancelled.",
      );
    return (
      await db.query(
        "UPDATE export_hub_lots SET buyer_id=$2,buyer_name=$3,buyer_type=$4,total_sale_amount_lkr=$5,hub_and_logistics_fee_lkr=$6,status=$7,shipping_responsibility=$8,sold_at=NOW() WHERE lot_id=$1 RETURNING lot_id,status",
        [
          id,
          buyer.user_id,
          buyer.full_name,
          b.buyer_type,
          sale,
          fee,
          foreign ? "DIRECT_FOREIGN_EXPORT" : "SOLD_TO_EXPORTER",
          foreign ? "Buyer covers freight" : "Licensed exporter",
        ],
      )
    ).rows[0];
  },
);
// Retrieve resources and booking details based on user permissions
get(
  "/resources",
  ["FARMER"],
  async (req) =>
    (
      await pool.query(
        `SELECT r.*, COALESCE(
          (
            SELECT jsonb_agg(
              CASE
                WHEN r.owner_id = $1 OR b.farmer_id = $1
                THEN jsonb_build_object(
                  'booking_id', b.booking_id,
                  'start', b.start_date,
                  'end', b.end_date,
                  'farmer_id', b.farmer_id,
                  'farmer_name', u.full_name,
                  'cost', b.total_cost_lkr,
                  'status', b.booking_status
                )
                ELSE jsonb_build_object(
                  'start', b.start_date,
                  'end', b.end_date,
                  'status', b.booking_status
                )
              END
              ORDER BY b.start_date DESC
            )
            FROM resource_bookings b
            JOIN users u ON u.user_id = b.farmer_id
            WHERE b.resource_id = r.resource_id
              AND (
                r.owner_id = $1
                OR b.farmer_id = $1
                OR b.booking_status != 'CANCELLED'
              )
          ),
          '[]'::jsonb
        ) bookings
        FROM agri_resources r
        ORDER BY r.created_at DESC`,
        [req.user.id]
      )
    ).rows,
);
post("/resources", ["FARMER"], async (db, b, params, user) => {
  if (
    !["EQUIPMENT", "LABOUR"].includes(b.resource_type) ||
    !["PER_HOUR", "PER_DAY"].includes(b.rate_unit)
  )
    fail(400, "Invalid resource type or rate unit.");
  return (
    await db.query(
      "INSERT INTO agri_resources(owner_id,title,district,resource_type,rate_lkr,rate_unit) VALUES($1,$2,$3,$4,$5,$6) RETURNING resource_id",
      [
        user.id,
        required(b.title, "resource name"),
        required(b.district, "district", 80),
        b.resource_type,
        number(b.rate_lkr, "rate", 0, 99999999),
        b.rate_unit,
      ],
    )
  ).rows[0];
});
// Update the availability of a resource owned by the authenticated farmer
post("/resources/availability", ["FARMER"], async (db, b, params, user) => {
  if (!b.resource_id)
    fail(400, "Resource ID is required.");

  if (typeof b.is_available !== "boolean")
    fail(400, "Invalid availability status.");

  // Restrict availability updates to the resource owner
  const result = await db.query(
    `UPDATE agri_resources
     SET is_available = $1
     WHERE resource_id = $2
       AND owner_id = $3
     RETURNING resource_id, is_available`,
    [b.is_available, b.resource_id, user.id]
  );

  if (!result.rowCount)
    fail(403, "You can only manage your own resources.");

  return result.rows[0];
});

// Update an existing resource owned by the authenticated farmer
post("/resources/edit", ["FARMER"], async (db, b, params, user) => {
  // Validate the resource ID
  if (!b.resource_id)
    fail(400, "Resource ID is required.");

  // Validate resource type and rental rate unit
  if (
    !["EQUIPMENT", "LABOUR"].includes(b.resource_type) ||
    !["PER_HOUR", "PER_DAY"].includes(b.rate_unit)
  )
    fail(400, "Invalid resource type or rate unit.");

  // Validate resource details
  const title = required(b.title, "resource name");
  const district = required(b.district, "district", 80);
  const rate = number(b.rate_lkr, "rate", 0, 99999999);

  // Update only the resource belonging to the authenticated farmer
  const result = await db.query(
    `UPDATE agri_resources
     SET title = $1,
         resource_type = $2,
         district = $3,
         rate_lkr = $4,
         rate_unit = $5
     WHERE resource_id = $6
       AND owner_id = $7
     RETURNING *`,
    [
      title,
      b.resource_type,
      district,
      rate,
      b.rate_unit,
      b.resource_id,
      user.id
    ]
  );

  // Prevent farmers from editing resources owned by other users
  if (!result.rowCount)
    fail(403, "You can only edit your own resources.");

  return result.rows[0];
});
// Delete a resource owned by the authenticated farmer
post("/resources/delete", ["FARMER"], async (db, b, params, user) => {
  // Validate the resource ID
  if (!b.resource_id)
    fail(400, "Resource ID is required.");

  // Verify ownership and lock the resource during deletion
  const resource = await db.query(
    `SELECT resource_id
     FROM agri_resources
     WHERE resource_id = $1
       AND owner_id = $2
     FOR UPDATE`,
    [b.resource_id, user.id]
  );

  if (!resource.rowCount)
    fail(404, "Resource not found or access denied.");

  // Protect existing booking history from cascade deletion
  const bookings = await db.query(
    `SELECT 1
     FROM resource_bookings
     WHERE resource_id = $1
     LIMIT 1`,
    [b.resource_id]
  );

  if (bookings.rowCount)
    fail(
      409,
      "This resource has booking history and cannot be deleted. Mark it as unavailable instead."
    );

  // Delete the resource only when no booking records exist
  const result = await db.query(
    `DELETE FROM agri_resources
     WHERE resource_id = $1
       AND owner_id = $2
     RETURNING resource_id`,
    [b.resource_id, user.id]
  );

  return result.rows[0];
});
// Create a booking for an authenticated farmer
post("/resources/book", ["FARMER"], async (db, b, params, user) => {
  const {
    rows: [r],
  } = await db.query(
    "SELECT * FROM agri_resources WHERE resource_id=$1 AND is_available FOR UPDATE",
    [b.resource_id],
  );
  if (!r) fail(409, "This resource is unavailable.");
  if (
    ![b.start_date, b.end_date].every(
      (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d),
    ) ||
    b.end_date < b.start_date
  )
    fail(400, "Choose a valid booking period.");
  const {
    rows: [dates],
  } = await db.query(
    "SELECT $1::date >= (now() AT TIME ZONE 'Asia/Colombo')::date valid, $2::date-$1::date+1 days",
    [b.start_date, b.end_date],
  );
  if (!dates.valid) fail(400, "Choose today or a future booking date.");
  const overlap = await db.query(
    "SELECT 1 FROM resource_bookings WHERE resource_id=$1 AND booking_status!='CANCELLED' AND start_date<=$3 AND end_date>=$2",
    [b.resource_id, b.start_date, b.end_date],
  );
  if (overlap.rowCount) fail(409, "These dates are already booked.");
  const hours =
    r.rate_unit === "PER_HOUR"
      ? number(b.hours_per_day, "hours per day", 1, 24, 0)
      : 1;
  return (
    await db.query(
      "INSERT INTO resource_bookings(resource_id,farmer_id,start_date,end_date,total_cost_lkr,booking_status) VALUES($1,$2,$3,$4,$5::numeric*$6,'CONFIRMED') RETURNING booking_id,total_cost_lkr",
      [
        b.resource_id,
        user.id,
        b.start_date,
        b.end_date,
        r.rate_lkr,
        dates.days * hours,
      ],
    )
  ).rows[0];
});
// Cancel an upcoming booking owned by the authenticated farmer
post("/resources/cancel", ["FARMER"], async (db, b, params, user) => {
  // Validate the booking ID
  if (!b.booking_id)
    fail(400, "Booking ID is required.");

  // Cancel only eligible bookings belonging to the authenticated farmer
  const result = await db.query(
    `UPDATE resource_bookings
     SET booking_status = 'CANCELLED'
     WHERE booking_id = $1
       AND farmer_id = $2
       AND booking_status IN ('PENDING', 'CONFIRMED')
       AND start_date > (now() AT TIME ZONE 'Asia/Colombo')::date
     RETURNING booking_id, booking_status`,
    [b.booking_id, user.id]
  );

  // Prevent cancellation of ineligible bookings
  if (!result.rowCount)
    fail(409, "This booking cannot be cancelled.");

  return result.rows[0];
});

post("/ratings", ["AGENT"], async (db, b, params, user) => {
  const stars = number(b.stars, "rating", 1, 5, 0);
  const {
    rows: [l],
  } = await db.query(
    "SELECT farmer_id FROM crop_listings WHERE listing_id=$1 AND booked_by_agent_id=$2 AND status IN ('BOOKED','SOLD') FOR UPDATE",
    [b.reference_id, user.id],
  );
  if (!l) fail(403, "Select an order booked by this agent.");
  await db.query("SELECT user_id FROM users WHERE user_id=$1 FOR UPDATE", [
    l.farmer_id,
  ]);
  const edited = await db.query(
    "UPDATE user_ratings SET stars=$3 WHERE reference_id=$1 AND reviewer_id=$2",
    [b.reference_id, user.id, stars],
  );
  if (!edited.rowCount)
    await db.query(
      "INSERT INTO user_ratings(reference_id,reviewer_id,target_user_id,stars) VALUES($1,$2,$3,$4)",
      [b.reference_id, user.id, l.farmer_id, stars],
    );
  return (
    await db.query(
      "UPDATE users SET avg_rating=(SELECT avg(stars) FROM user_ratings WHERE target_user_id=$1) WHERE user_id=$1 RETURNING user_id,avg_rating",
      [l.farmer_id],
    )
  ).rows[0];
});
module.exports = router;
