/**
 * Shared Status Enums & Configuration for the Export Hub Module.
 * Exported cleanly so other GoviRoute-LK modules can import or align with these contracts.
 */

const SUBMISSION_STATUS = Object.freeze({
  PENDING_QA: 'PENDING_QA',
  VERIFIED: 'VERIFIED',
  ROUTED_LOCAL: 'ROUTED_LOCAL',
  POOLED: 'POOLED',
});

const LOT_STATUS = Object.freeze({
  COLLECTING: 'COLLECTING',
  READY_FOR_SALE: 'READY_FOR_SALE',
  SOLD_TO_EXPORTER: 'SOLD_TO_EXPORTER',
  DIRECT_FOREIGN_EXPORT: 'DIRECT_FOREIGN_EXPORT',
});

const BUYER_TYPE = Object.freeze({
  LICENSED_EXPORTER: 'LICENSED_EXPORTER',
  FOREIGN_BUYER: 'FOREIGN_BUYER',
});

const CROP_GRADE = Object.freeze({
  A: 'A',
  B: 'B',
});

const USER_ROLE = Object.freeze({
  FARMER: 'FARMER',
  QA_OFFICER: 'QA_OFFICER',
  EXPORT_CO: 'EXPORT_CO',
  FOREIGN_BUYER: 'FOREIGN_BUYER',
});

const DEFAULT_LOT_TARGET_KG = Number(process.env.EXPORT_LOT_TARGET_KG) || 1000;

const SRI_LANKAN_HUBS = [
  { id: 'hub-matale', name: 'Matale Spice Consolidation Hub', district: 'Matale', code: 'MTL' },
  { id: 'hub-kandy', name: 'Kandy Govijana Export Hub', district: 'Kandy', code: 'KDY' },
  { id: 'hub-galle', name: 'Galle Cinnamon & Spice Hub', district: 'Galle', code: 'GAL' },
  { id: 'hub-kurunegala', name: 'Kurunegala Agri Export Center', district: 'Kurunegala', code: 'KUR' },
];

const SUPPORTED_CROPS = [
  { name: 'Black Pepper', code: 'PEPPER', shelfLifeNote: 'Dry-cured export grade, ideal for 1,000 kg pooling' },
  { name: 'Cinnamon', code: 'CINNAMON', shelfLifeNote: 'Ceylon Alba / C5 quills, high export demand' },
  { name: 'Cloves', code: 'CLOVES', shelfLifeNote: 'Sun-dried whole cloves, long storage stability' },
  { name: 'Nutmeg', code: 'NUTMEG', shelfLifeNote: 'Whole nutmeg & mace, Grade A export specification' },
];

module.exports = {
  SUBMISSION_STATUS,
  LOT_STATUS,
  BUYER_TYPE,
  CROP_GRADE,
  USER_ROLE,
  DEFAULT_LOT_TARGET_KG,
  SRI_LANKAN_HUBS,
  SUPPORTED_CROPS,
};
