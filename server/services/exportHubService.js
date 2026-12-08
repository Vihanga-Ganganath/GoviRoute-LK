const { randomUUID } = require('crypto');
const {
  SUBMISSION_STATUS,
  LOT_STATUS,
  BUYER_TYPE,
  CROP_GRADE,
  DEFAULT_LOT_TARGET_KG,
  SRI_LANKAN_HUBS,
  SUPPORTED_CROPS,
} = require('../constants/exportHubEnums');
const {
  routeGradeBToLocalMarketplace,
  resolveUserProfile,
  emitExportHubEvent,
} = require('../adapters/integrationHooks');
const { readDb, writeDb, resetAndSeedDb } = require('./exportHubStore');

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateQrToken(hubName, cropType) {
  const hubInfo = SRI_LANKAN_HUBS.find((h) => h.name === hubName);
  const cropInfo = SUPPORTED_CROPS.find((c) => c.name.toLowerCase() === cropType.toLowerCase());
  const hubCode = hubInfo ? hubInfo.code : 'HUB';
  const cropCode = cropInfo ? cropInfo.code.slice(0, 4) : cropType.slice(0, 4).toUpperCase();
  const suffix = randomUUID().slice(0, 6).toUpperCase();
  return `GOVI-EXP-${hubCode}-${cropCode}-${suffix}`;
}

function enrichSubmission(submission, db) {
  const farmer = resolveUserProfile(submission.farmer_id, db.users);
  const qaOfficer = submission.qa_officer_id
    ? resolveUserProfile(submission.qa_officer_id, db.users)
    : null;

  return {
    ...submission,
    farmer_name: farmer.full_name,
    farmer_phone: farmer.phone_number,
    farmer_district: farmer.district,
    qa_officer_name: qaOfficer ? qaOfficer.full_name : null,
  };
}

function enrichLot(lot, db) {
  const lotContributions = db.contributions
    .filter((c) => c.lot_id === lot.lot_id)
    .map((c) => {
      const farmer = resolveUserProfile(c.farmer_id, db.users);
      const qaOfficer = c.qa_officer_id ? resolveUserProfile(c.qa_officer_id, db.users) : null;
      return {
        ...c,
        farmer_name: farmer.full_name,
        farmer_district: farmer.district,
        qa_officer_name: qaOfficer ? qaOfficer.full_name : null,
      };
    });

  const progressPct = Math.min(
    100,
    Number(((lot.current_weight_kg / lot.target_weight_kg) * 100).toFixed(1))
  );

  return {
    ...lot,
    progress_pct: progressPct,
    remaining_kg: Math.max(0, Number((lot.target_weight_kg - lot.current_weight_kg).toFixed(2))),
    contributions: lotContributions,
  };
}

function recalculateWeightShares(db, lotId) {
  const lotContribs = db.contributions.filter((c) => c.lot_id === lotId);
  const totalWeight = lotContribs.reduce((sum, c) => sum + Number(c.verified_weight_kg), 0);
  if (totalWeight <= 0) return;

  for (const c of lotContribs) {
    c.weight_share_pct = Number(((Number(c.verified_weight_kg) / totalWeight) * 100).toFixed(2));
  }
}

function getMetadata() {
  const db = readDb();
  return {
    enums: {
      SUBMISSION_STATUS,
      LOT_STATUS,
      BUYER_TYPE,
      CROP_GRADE,
    },
    default_target_weight_kg: DEFAULT_LOT_TARGET_KG,
    hubs: SRI_LANKAN_HUBS,
    crops: SUPPORTED_CROPS,
    farmers: db.users.filter((u) => u.role === 'FARMER'),
    qa_officers: db.users.filter((u) => u.role === 'QA_OFFICER'),
    exporters: db.users.filter((u) => u.role === 'EXPORT_CO'),
    foreign_buyers: db.users.filter((u) => u.role === 'FOREIGN_BUYER'),
  };
}

function listSubmissions(filters = {}) {
  const db = readDb();
  let items = db.submissions;

  if (filters.status) {
    items = items.filter((s) => s.status === filters.status);
  }
  if (filters.hub_name) {
    items = items.filter((s) => s.hub_name === filters.hub_name);
  }
  if (filters.crop_type) {
    items = items.filter((s) => s.crop_type.toLowerCase() === filters.crop_type.toLowerCase());
  }

  return items
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((s) => enrichSubmission(s, db));
}

/**
 * Step 1: Farmer Crop Registration
 */
async function registerCropSubmission(payload) {
  const { farmer_id, crop_type, estimated_weight_kg, district, hub_name, notes } = payload;

  if (!farmer_id || !crop_type || !estimated_weight_kg || !district) {
    throw createHttpError(
      400,
      'farmer_id, crop_type, estimated_weight_kg, and district are required.'
    );
  }

  const weight = Number(estimated_weight_kg);
  if (!Number.isFinite(weight) || weight <= 0) {
    throw createHttpError(400, 'estimated_weight_kg must be a positive number.');
  }

  const db = readDb();
  const matchedHub =
    hub_name ||
    SRI_LANKAN_HUBS.find((h) => h.district.toLowerCase() === district.toLowerCase())?.name ||
    `${district} Consolidation Hub`;

  const submission = {
    submission_id: randomUUID(),
    farmer_id,
    crop_type: crop_type.trim(),
    district: district.trim(),
    hub_name: matchedHub,
    estimated_weight_kg: Number(weight.toFixed(2)),
    actual_weight_kg: null,
    grade: null,
    status: SUBMISSION_STATUS.PENDING_QA,
    qa_officer_id: null,
    moisture_pct: null,
    qa_notes: notes ? String(notes).trim() : null,
    local_routing_ref: null,
    lot_id: null,
    verified_at: null,
    created_at: new Date().toISOString(),
  };

  db.submissions.push(submission);
  writeDb(db);

  await emitExportHubEvent('SUBMISSION_REGISTERED', {
    submission_id: submission.submission_id,
    crop_type: submission.crop_type,
    hub_name: submission.hub_name,
  });

  return enrichSubmission(submission, db);
}

/**
 * Step 2 & Step 3: QA Verification, Grading, and 1,000 kg Auto-Pooling
 */
async function verifyAndRouteSubmission(submissionId, payload) {
  const { qa_officer_id, actual_weight_kg, grade, moisture_pct, qa_notes, target_weight_kg } =
    payload;

  if (!qa_officer_id || !actual_weight_kg || !grade) {
    throw createHttpError(400, 'qa_officer_id, actual_weight_kg, and grade (A or B) are required.');
  }

  const normalizedGrade = String(grade).toUpperCase();
  if (normalizedGrade !== CROP_GRADE.A && normalizedGrade !== CROP_GRADE.B) {
    throw createHttpError(400, 'grade must be "A" or "B".');
  }

  const actualWeight = Number(actual_weight_kg);
  if (!Number.isFinite(actualWeight) || actualWeight <= 0) {
    throw createHttpError(400, 'actual_weight_kg must be a positive number.');
  }

  const db = readDb();
  const submission = db.submissions.find((s) => s.submission_id === submissionId);
  if (!submission) {
    throw createHttpError(404, `Submission ${submissionId} not found.`);
  }
  if (submission.status !== SUBMISSION_STATUS.PENDING_QA) {
    throw createHttpError(
      409,
      `Submission is already processed (current status: ${submission.status}).`
    );
  }

  const nowIso = new Date().toISOString();
  submission.qa_officer_id = qa_officer_id;
  submission.actual_weight_kg = Number(actualWeight.toFixed(2));
  submission.grade = normalizedGrade;
  submission.moisture_pct = moisture_pct !== undefined && moisture_pct !== '' ? Number(moisture_pct) : null;
  submission.qa_notes = qa_notes ? String(qa_notes).trim() : submission.qa_notes;
  submission.verified_at = nowIso;
  submission.status = SUBMISSION_STATUS.VERIFIED;

  let routingResult = null;
  let updatedLot = null;

  if (normalizedGrade === CROP_GRADE.B) {
    // Route Grade B to Local Distribution via pluggable adapter
    const qaOfficer = resolveUserProfile(qa_officer_id, db.users);
    routingResult = await routeGradeBToLocalMarketplace(submission, qaOfficer);
    submission.status = SUBMISSION_STATUS.ROUTED_LOCAL;
    submission.local_routing_ref = routingResult.local_routing_ref;
    db.local_distribution_queue.push(routingResult.payload);
  } else {
    // Grade A -> Export Hub Auto-Pooling (1,000 kg configurable threshold)
    const lotTarget = Number(target_weight_kg) > 0 ? Number(target_weight_kg) : DEFAULT_LOT_TARGET_KG;

    let lot = db.lots.find(
      (l) =>
        l.status === LOT_STATUS.COLLECTING &&
        l.hub_name === submission.hub_name &&
        l.crop_type.toLowerCase() === submission.crop_type.toLowerCase()
    );

    if (!lot) {
      lot = {
        lot_id: randomUUID(),
        hub_name: submission.hub_name,
        district: submission.district,
        crop_type: submission.crop_type,
        grade: CROP_GRADE.A,
        target_weight_kg: lotTarget,
        current_weight_kg: 0,
        status: LOT_STATUS.COLLECTING,
        qr_code_token: null,
        buyer_type: null,
        buyer_id: null,
        buyer_name: null,
        shipping_freight_covered: false,
        destination_country: null,
        total_sale_amount_lkr: 0,
        hub_and_logistics_fee_lkr: 0,
        net_distributable_lkr: 0,
        ready_at: null,
        sold_at: null,
        created_at: nowIso,
      };
      db.lots.push(lot);
    }

    const contribution = {
      contribution_id: randomUUID(),
      lot_id: lot.lot_id,
      submission_id: submission.submission_id,
      farmer_id: submission.farmer_id,
      qa_officer_id,
      verified_weight_kg: submission.actual_weight_kg,
      weight_share_pct: 0,
      farmer_payout_lkr: 0,
      verified_at: nowIso,
    };

    db.contributions.push(contribution);
    lot.current_weight_kg = Number((Number(lot.current_weight_kg) + submission.actual_weight_kg).toFixed(2));
    recalculateWeightShares(db, lot.lot_id);

    submission.status = SUBMISSION_STATUS.POOLED;
    submission.lot_id = lot.lot_id;

    // Check 1,000 kg Auto-Pooling Threshold
    if (lot.current_weight_kg >= lot.target_weight_kg && lot.status === LOT_STATUS.COLLECTING) {
      lot.status = LOT_STATUS.READY_FOR_SALE;
      lot.qr_code_token = lot.qr_code_token || generateQrToken(lot.hub_name, lot.crop_type);
      lot.ready_at = nowIso;

      await emitExportHubEvent('LOT_READY_FOR_SALE', {
        lot_id: lot.lot_id,
        hub_name: lot.hub_name,
        crop_type: lot.crop_type,
        current_weight_kg: lot.current_weight_kg,
        qr_code_token: lot.qr_code_token,
      });
    }

    updatedLot = enrichLot(lot, db);
  }

  writeDb(db);

  return {
    submission: enrichSubmission(submission, db),
    routing: normalizedGrade === CROP_GRADE.B ? 'LOCAL_DISTRIBUTION' : 'EXPORT_HUB_POOL',
    local_distribution_handoff: routingResult,
    lot: updatedLot,
  };
}

function listLots() {
  const db = readDb();
  return db.lots
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((lot) => enrichLot(lot, db));
}

function getLotById(lotId) {
  const db = readDb();
  const lot = db.lots.find((l) => l.lot_id === lotId);
  if (!lot) {
    throw createHttpError(404, `Export lot ${lotId} not found.`);
  }
  return enrichLot(lot, db);
}

/**
 * Step 4: Buyer Paths & Transparent Payout Split
 */
async function sellExportLot(lotId, payload) {
  const {
    buyer_type,
    buyer_id,
    buyer_name,
    total_sale_amount_lkr,
    hub_and_logistics_fee_lkr = 0,
    shipping_freight_covered = false,
    destination_country = null,
  } = payload;

  if (!buyer_type || !total_sale_amount_lkr) {
    throw createHttpError(400, 'buyer_type and total_sale_amount_lkr are required.');
  }

  if (
    buyer_type !== BUYER_TYPE.LICENSED_EXPORTER &&
    buyer_type !== BUYER_TYPE.FOREIGN_BUYER
  ) {
    throw createHttpError(
      400,
      `buyer_type must be ${BUYER_TYPE.LICENSED_EXPORTER} or ${BUYER_TYPE.FOREIGN_BUYER}.`
    );
  }

  if (buyer_type === BUYER_TYPE.FOREIGN_BUYER && !shipping_freight_covered) {
    throw createHttpError(
      400,
      'Direct Foreign Buyer path requires confirmation that shipping/freight is covered by the buyer.'
    );
  }

  const grossSale = Number(total_sale_amount_lkr);
  const fee = Number(hub_and_logistics_fee_lkr) || 0;
  if (!Number.isFinite(grossSale) || grossSale <= 0) {
    throw createHttpError(400, 'total_sale_amount_lkr must be a positive number.');
  }
  if (fee < 0 || fee >= grossSale) {
    throw createHttpError(400, 'hub_and_logistics_fee_lkr must be >= 0 and less than total_sale_amount_lkr.');
  }

  const db = readDb();
  const lot = db.lots.find((l) => l.lot_id === lotId);
  if (!lot) {
    throw createHttpError(404, `Export lot ${lotId} not found.`);
  }
  if (lot.status !== LOT_STATUS.READY_FOR_SALE) {
    throw createHttpError(
      409,
      `Lot must be READY_FOR_SALE before selling (current status: ${lot.status}).`
    );
  }

  const buyerProfile = buyer_id ? resolveUserProfile(buyer_id, db.users) : null;
  const resolvedBuyerName = buyer_name || buyerProfile?.full_name || 'Verified Buyer';

  const netDistributable = Number((grossSale - fee).toFixed(2));
  const lotContribs = db.contributions.filter((c) => c.lot_id === lot.lot_id);
  const totalVerifiedWeight = lotContribs.reduce((sum, c) => sum + Number(c.verified_weight_kg), 0);

  if (totalVerifiedWeight <= 0) {
    throw createHttpError(400, 'Cannot split payout for a lot with zero verified weight.');
  }

  // Transparent proportional split with exact rounding reconciliation on the last contributor
  let allocatedPayout = 0;
  lotContribs.forEach((c, idx) => {
    const exactRatio = Number(c.verified_weight_kg) / totalVerifiedWeight;
    c.weight_share_pct = Number((exactRatio * 100).toFixed(2));

    if (idx === lotContribs.length - 1) {
      c.farmer_payout_lkr = Number((netDistributable - allocatedPayout).toFixed(2));
    } else {
      const share = Number((netDistributable * exactRatio).toFixed(2));
      c.farmer_payout_lkr = share;
      allocatedPayout += share;
    }
  });

  lot.buyer_type = buyer_type;
  lot.buyer_id = buyer_id || null;
  lot.buyer_name = resolvedBuyerName;
  lot.shipping_freight_covered = Boolean(shipping_freight_covered);
  lot.destination_country = destination_country || (buyer_type === BUYER_TYPE.FOREIGN_BUYER ? 'Germany / EU' : 'Sri Lanka (Export)');
  lot.total_sale_amount_lkr = Number(grossSale.toFixed(2));
  lot.hub_and_logistics_fee_lkr = Number(fee.toFixed(2));
  lot.net_distributable_lkr = netDistributable;
  lot.status =
    buyer_type === BUYER_TYPE.LICENSED_EXPORTER
      ? LOT_STATUS.SOLD_TO_EXPORTER
      : LOT_STATUS.DIRECT_FOREIGN_EXPORT;
  lot.sold_at = new Date().toISOString();

  writeDb(db);

  await emitExportHubEvent('LOT_SOLD_AND_PAYOUT_SPLIT', {
    lot_id: lot.lot_id,
    status: lot.status,
    buyer_name: lot.buyer_name,
    net_distributable_lkr: netDistributable,
  });

  return enrichLot(lot, db);
}

/**
 * QR Traceability View
 */
function getTraceabilityByQr(qrToken) {
  const db = readDb();
  const lot = db.lots.find(
    (l) => l.qr_code_token && l.qr_code_token.toLowerCase() === String(qrToken).trim().toLowerCase()
  );

  if (!lot) {
    throw createHttpError(404, `No export lot found for QR code "${qrToken}".`);
  }

  const enriched = enrichLot(lot, db);
  const hubInfo = SRI_LANKAN_HUBS.find((h) => h.name === lot.hub_name) || {
    name: lot.hub_name,
    district: lot.district,
  };

  return {
    qr_code_token: enriched.qr_code_token,
    lot_id: enriched.lot_id,
    status: enriched.status,
    crop_type: enriched.crop_type,
    grade: enriched.grade,
    hub: hubInfo,
    weight_summary: {
      target_weight_kg: enriched.target_weight_kg,
      verified_total_kg: enriched.current_weight_kg,
      farmer_count: new Set(enriched.contributions.map((c) => c.farmer_id)).size,
    },
    qa_verification: {
      verified_grade: `Grade ${enriched.grade}`,
      officers: [...new Set(enriched.contributions.map((c) => c.qa_officer_name).filter(Boolean))],
      ready_at: enriched.ready_at,
    },
    buyer_and_export: {
      buyer_type: enriched.buyer_type,
      buyer_name: enriched.buyer_name,
      shipping_freight_covered: enriched.shipping_freight_covered,
      destination_country: enriched.destination_country,
      sold_at: enriched.sold_at,
    },
    payout_summary: {
      total_sale_amount_lkr: enriched.total_sale_amount_lkr,
      hub_and_logistics_fee_lkr: enriched.hub_and_logistics_fee_lkr,
      net_distributable_lkr: enriched.net_distributable_lkr,
    },
    contributions: enriched.contributions,
  };
}

function resetDemoData() {
  return resetAndSeedDb();
}

module.exports = {
  getMetadata,
  listSubmissions,
  registerCropSubmission,
  verifyAndRouteSubmission,
  listLots,
  getLotById,
  sellExportLot,
  getTraceabilityByQr,
  resetDemoData,
};
