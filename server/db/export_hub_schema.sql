-- ============================================================================
-- GoviRoute LK — Export Hub Model (Standalone & Integrable SQL Schema)
-- Compatible with PostgreSQL 14+ (and easily adaptable to MySQL 8+)
-- Aligns with root schema_agri.sql (users, export_hub_lots, export_lot_contributions)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Reference Users Table (Owned by Auth/User module; included for standalone runs)
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('FARMER', 'QA_OFFICER', 'AGENT', 'EXPORT_CO', 'FOREIGN_BUYER', 'ADMIN')),
    district VARCHAR(60) NOT NULL,
    preferred_lang VARCHAR(5) NOT NULL DEFAULT 'SI' CHECK (preferred_lang IN ('SI', 'TA', 'EN')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Farmer Crop Submissions (Step 1: Registration & Step 2: QA Verification)
CREATE TABLE IF NOT EXISTS export_hub_submissions (
    submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    crop_type VARCHAR(80) NOT NULL,
    district VARCHAR(60) NOT NULL,
    hub_name VARCHAR(120) NOT NULL,
    estimated_weight_kg DECIMAL(10,2) NOT NULL CHECK (estimated_weight_kg > 0),
    actual_weight_kg DECIMAL(10,2) CHECK (actual_weight_kg > 0),
    grade VARCHAR(10) CHECK (grade IN ('A', 'B')),
    status VARCHAR(25) NOT NULL DEFAULT 'PENDING_QA'
        CHECK (status IN ('PENDING_QA', 'VERIFIED', 'ROUTED_LOCAL', 'POOLED')),
    qa_officer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    moisture_pct DECIMAL(5,2),
    qa_notes TEXT,
    local_routing_ref VARCHAR(120),
    verified_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_submissions_status ON export_hub_submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_hub_crop ON export_hub_submissions(hub_name, crop_type);

-- 3. Export Hub Container Lots (Step 3: 1,000 kg Auto-Pooling & QR Generation)
CREATE TABLE IF NOT EXISTS export_hub_lots (
    lot_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_name VARCHAR(120) NOT NULL,
    district VARCHAR(60) NOT NULL,
    crop_type VARCHAR(80) NOT NULL,
    grade VARCHAR(10) NOT NULL DEFAULT 'A',
    target_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 1000.00 CHECK (target_weight_kg > 0),
    current_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (current_weight_kg >= 0),
    status VARCHAR(25) NOT NULL DEFAULT 'COLLECTING'
        CHECK (status IN ('COLLECTING', 'READY_FOR_SALE', 'SOLD_TO_EXPORTER', 'DIRECT_FOREIGN_EXPORT')),
    qr_code_token VARCHAR(120) UNIQUE,
    buyer_type VARCHAR(25) CHECK (buyer_type IN ('LICENSED_EXPORTER', 'FOREIGN_BUYER')),
    buyer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    buyer_name VARCHAR(150),
    shipping_freight_covered BOOLEAN DEFAULT FALSE,
    destination_country VARCHAR(80),
    total_sale_amount_lkr DECIMAL(12,2) DEFAULT 0.00,
    hub_and_logistics_fee_lkr DECIMAL(12,2) DEFAULT 0.00,
    net_distributable_lkr DECIMAL(12,2) DEFAULT 0.00,
    ready_at TIMESTAMP,
    sold_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Farmer Contributions & Transparent Payout Split per Export Lot (Step 4)
CREATE TABLE IF NOT EXISTS export_lot_contributions (
    contribution_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lot_id UUID NOT NULL REFERENCES export_hub_lots(lot_id) ON DELETE CASCADE,
    submission_id UUID REFERENCES export_hub_submissions(submission_id) ON DELETE SET NULL,
    farmer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    qa_officer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    verified_weight_kg DECIMAL(10,2) NOT NULL CHECK (verified_weight_kg > 0),
    weight_share_pct DECIMAL(6,2) DEFAULT 0.00,
    farmer_payout_lkr DECIMAL(12,2) DEFAULT 0.00,
    verified_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
