const fs = require('fs');
const path = require('path');
const {
  SUBMISSION_STATUS,
  LOT_STATUS,
  CROP_GRADE,
  DEFAULT_LOT_TARGET_KG,
} = require('../constants/exportHubEnums');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'export_hub_db.json');

function createSeedData() {
  const now = new Date();
  const hoursAgo = (h) => new Date(now.getTime() - h * 3600 * 1000).toISOString();

  const users = [
    {
      user_id: '11111111-1111-4111-8111-111111111101',
      full_name: 'Kamal Perera',
      phone_number: '+94771001001',
      role: 'FARMER',
      district: 'Matale',
      preferred_lang: 'SI',
    },
    {
      user_id: '11111111-1111-4111-8111-111111111102',
      full_name: 'Nimali Jayawardena',
      phone_number: '+94771001002',
      role: 'FARMER',
      district: 'Matale',
      preferred_lang: 'SI',
    },
    {
      user_id: '11111111-1111-4111-8111-111111111103',
      full_name: 'Suresh Kumar',
      phone_number: '+94771001003',
      role: 'FARMER',
      district: 'Kandy',
      preferred_lang: 'TA',
    },
    {
      user_id: '11111111-1111-4111-8111-111111111104',
      full_name: 'Rohan Wijesinghe',
      phone_number: '+94771001004',
      role: 'FARMER',
      district: 'Galle',
      preferred_lang: 'SI',
    },
    {
      user_id: '22222222-2222-4222-8222-222222222201',
      full_name: 'Dr. Ruwan Bandara (Agri QA)',
      phone_number: '+94712002001',
      role: 'QA_OFFICER',
      district: 'Matale',
      preferred_lang: 'EN',
    },
    {
      user_id: '22222222-2222-4222-8222-222222222202',
      full_name: 'Anushka Silva (Agri QA)',
      phone_number: '+94712002002',
      role: 'QA_OFFICER',
      district: 'Galle',
      preferred_lang: 'SI',
    },
    {
      user_id: '33333333-3333-4333-8333-333333333301',
      full_name: 'Ceylon Spice Exports (Pvt) Ltd',
      phone_number: '+94112303001',
      role: 'EXPORT_CO',
      district: 'Colombo',
      preferred_lang: 'EN',
      license_no: 'EDB-SL-2026-0412',
    },
    {
      user_id: '33333333-3333-4333-8333-333333333302',
      full_name: 'Lanka Botanicals Export Corp',
      phone_number: '+94112303099',
      role: 'EXPORT_CO',
      district: 'Colombo',
      preferred_lang: 'EN',
      license_no: 'EDB-SL-2026-0889',
    },
    {
      user_id: '44444444-4444-4444-8444-444444444401',
      full_name: 'EuroSpice GmbH (Hamburg)',
      phone_number: '+49401234567',
      role: 'FOREIGN_BUYER',
      district: 'Hamburg, Germany',
      preferred_lang: 'EN',
    },
    {
      user_id: '44444444-4444-4444-8444-444444444402',
      full_name: 'Al-Noor Spice Trading LLC (Dubai)',
      phone_number: '+97142233445',
      role: 'FOREIGN_BUYER',
      district: 'Dubai, UAE',
      preferred_lang: 'EN',
    },
  ];

  // Seed submissions:
  // - Two already QA-verified Grade A Black Pepper submissions in Matale (total 850 kg -> 150 kg away from 1,000 kg!)
  // - One PENDING_QA Black Pepper submission of 220 kg ready for live demo QA verification (will push Matale lot > 1,000 kg!)
  // - Two verified Grade A Cinnamon submissions in Galle (total 1,050 kg -> already READY_FOR_SALE with QR token!)
  const submissions = [
    {
      submission_id: 'aaaa1111-1111-4111-8111-111111111101',
      farmer_id: '11111111-1111-4111-8111-111111111101',
      crop_type: 'Black Pepper',
      district: 'Matale',
      hub_name: 'Matale Spice Consolidation Hub',
      estimated_weight_kg: 500,
      actual_weight_kg: 490,
      grade: CROP_GRADE.A,
      status: SUBMISSION_STATUS.POOLED,
      qa_officer_id: '22222222-2222-4222-8222-222222222201',
      moisture_pct: 11.2,
      qa_notes: 'Clean bold berries, sun-dried to export moisture spec.',
      local_routing_ref: null,
      lot_id: 'bbbb1111-1111-4111-8111-111111111101',
      verified_at: hoursAgo(18),
      created_at: hoursAgo(22),
    },
    {
      submission_id: 'aaaa1111-1111-4111-8111-111111111102',
      farmer_id: '11111111-1111-4111-8111-111111111102',
      crop_type: 'Black Pepper',
      district: 'Matale',
      hub_name: 'Matale Spice Consolidation Hub',
      estimated_weight_kg: 370,
      actual_weight_kg: 360,
      grade: CROP_GRADE.A,
      status: SUBMISSION_STATUS.POOLED,
      qa_officer_id: '22222222-2222-4222-8222-222222222201',
      moisture_pct: 11.5,
      qa_notes: 'Uniform dark color, zero foreign matter.',
      local_routing_ref: null,
      lot_id: 'bbbb1111-1111-4111-8111-111111111101',
      verified_at: hoursAgo(12),
      created_at: hoursAgo(16),
    },
    {
      submission_id: 'aaaa1111-1111-4111-8111-111111111103',
      farmer_id: '11111111-1111-4111-8111-111111111103',
      crop_type: 'Black Pepper',
      district: 'Matale',
      hub_name: 'Matale Spice Consolidation Hub',
      estimated_weight_kg: 220,
      actual_weight_kg: null,
      grade: null,
      status: SUBMISSION_STATUS.PENDING_QA,
      qa_officer_id: null,
      moisture_pct: null,
      qa_notes: 'Awaiting regional QA officer inspection at Matale Hub.',
      local_routing_ref: null,
      lot_id: null,
      verified_at: null,
      created_at: hoursAgo(2),
    },
    {
      submission_id: 'aaaa1111-1111-4111-8111-111111111104',
      farmer_id: '11111111-1111-4111-8111-111111111104',
      crop_type: 'Cinnamon',
      district: 'Galle',
      hub_name: 'Galle Cinnamon & Spice Hub',
      estimated_weight_kg: 620,
      actual_weight_kg: 600,
      grade: CROP_GRADE.A,
      status: SUBMISSION_STATUS.POOLED,
      qa_officer_id: '22222222-2222-4222-8222-222222222202',
      moisture_pct: 10.4,
      qa_notes: 'Ceylon Alba grade quills, certified aroma & moisture.',
      local_routing_ref: null,
      lot_id: 'bbbb1111-1111-4111-8111-111111111102',
      verified_at: hoursAgo(30),
      created_at: hoursAgo(36),
    },
    {
      submission_id: 'aaaa1111-1111-4111-8111-111111111105',
      farmer_id: '11111111-1111-4111-8111-111111111101',
      crop_type: 'Cinnamon',
      district: 'Galle',
      hub_name: 'Galle Cinnamon & Spice Hub',
      estimated_weight_kg: 450,
      actual_weight_kg: 450,
      grade: CROP_GRADE.A,
      status: SUBMISSION_STATUS.POOLED,
      qa_officer_id: '22222222-2222-4222-8222-222222222202',
      moisture_pct: 10.8,
      qa_notes: 'C5 Special quills, export compliant.',
      local_routing_ref: null,
      lot_id: 'bbbb1111-1111-4111-8111-111111111102',
      verified_at: hoursAgo(26),
      created_at: hoursAgo(28),
    },
  ];

  const lots = [
    {
      lot_id: 'bbbb1111-1111-4111-8111-111111111101',
      hub_name: 'Matale Spice Consolidation Hub',
      district: 'Matale',
      crop_type: 'Black Pepper',
      grade: CROP_GRADE.A,
      target_weight_kg: DEFAULT_LOT_TARGET_KG,
      current_weight_kg: 850,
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
      created_at: hoursAgo(18),
    },
    {
      lot_id: 'bbbb1111-1111-4111-8111-111111111102',
      hub_name: 'Galle Cinnamon & Spice Hub',
      district: 'Galle',
      crop_type: 'Cinnamon',
      grade: CROP_GRADE.A,
      target_weight_kg: DEFAULT_LOT_TARGET_KG,
      current_weight_kg: 1050,
      status: LOT_STATUS.READY_FOR_SALE,
      qr_code_token: 'GOVI-EXP-GAL-CINN-2026A1',
      buyer_type: null,
      buyer_id: null,
      buyer_name: null,
      shipping_freight_covered: false,
      destination_country: null,
      total_sale_amount_lkr: 0,
      hub_and_logistics_fee_lkr: 0,
      net_distributable_lkr: 0,
      ready_at: hoursAgo(26),
      sold_at: null,
      created_at: hoursAgo(30),
    },
  ];

  const contributions = [
    {
      contribution_id: 'cccc1111-1111-4111-8111-111111111101',
      lot_id: 'bbbb1111-1111-4111-8111-111111111101',
      submission_id: 'aaaa1111-1111-4111-8111-111111111101',
      farmer_id: '11111111-1111-4111-8111-111111111101',
      qa_officer_id: '22222222-2222-4222-8222-222222222201',
      verified_weight_kg: 490,
      weight_share_pct: 57.65,
      farmer_payout_lkr: 0,
      verified_at: hoursAgo(18),
    },
    {
      contribution_id: 'cccc1111-1111-4111-8111-111111111102',
      lot_id: 'bbbb1111-1111-4111-8111-111111111101',
      submission_id: 'aaaa1111-1111-4111-8111-111111111102',
      farmer_id: '11111111-1111-4111-8111-111111111102',
      qa_officer_id: '22222222-2222-4222-8222-222222222201',
      verified_weight_kg: 360,
      weight_share_pct: 42.35,
      farmer_payout_lkr: 0,
      verified_at: hoursAgo(12),
    },
    {
      contribution_id: 'cccc1111-1111-4111-8111-111111111103',
      lot_id: 'bbbb1111-1111-4111-8111-111111111102',
      submission_id: 'aaaa1111-1111-4111-8111-111111111104',
      farmer_id: '11111111-1111-4111-8111-111111111104',
      qa_officer_id: '22222222-2222-4222-8222-222222222202',
      verified_weight_kg: 600,
      weight_share_pct: 57.14,
      farmer_payout_lkr: 0,
      verified_at: hoursAgo(30),
    },
    {
      contribution_id: 'cccc1111-1111-4111-8111-111111111104',
      lot_id: 'bbbb1111-1111-4111-8111-111111111102',
      submission_id: 'aaaa1111-1111-4111-8111-111111111105',
      farmer_id: '11111111-1111-4111-8111-111111111101',
      qa_officer_id: '22222222-2222-4222-8222-222222222202',
      verified_weight_kg: 450,
      weight_share_pct: 42.86,
      farmer_payout_lkr: 0,
      verified_at: hoursAgo(26),
    },
  ];

  return {
    users,
    submissions,
    lots,
    contributions,
    local_distribution_queue: [],
  };
}

function ensureStoreInitialized() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
  }
}

function readDb() {
  ensureStoreInitialized();
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function resetAndSeedDb() {
  const seed = createSeedData();
  writeDb(seed);
  return seed;
}

module.exports = {
  DB_FILE,
  readDb,
  writeDb,
  resetAndSeedDb,
};
