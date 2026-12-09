-- ============================================================================
-- FULL SYSTEM POSTGRESQL + POSTGIS SCHEMA
-- Modules:
--   1. Users & Trust Ratings
--   2. Local Crop Marketplace + PostGIS Live Map + Atomic Booking Lock
--   3. Public-Private Export Hub (1,000 kg Auto-Pool, QR Traceability, Payouts)
--   4. Agri-Resource Sharing Hub (Equipment & Labour Rentals)
--   5. Gov Agri News AI Summarizer & Economic Center Market Prices
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. USERS (Farmers, QA Officers, Agents/Buyers, Exporters, Foreign Buyers, Admin)
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    phone_number VARCHAR(25) NOT NULL UNIQUE,
    email VARCHAR(120),
    role VARCHAR(25) NOT NULL
        CHECK (role IN ('FARMER', 'QA_OFFICER', 'AGENT', 'EXPORTER', 'FOREIGN_BUYER', 'ADMIN')),
    district VARCHAR(80) NOT NULL,
    organization_name VARCHAR(150),
    country VARCHAR(80) NOT NULL DEFAULT 'Sri Lanka',
    preferred_lang VARCHAR(5) NOT NULL DEFAULT 'SI'
        CHECK (preferred_lang IN ('SI', 'TA', 'EN')),
    avg_rating DECIMAL(2,1) NOT NULL DEFAULT 5.0
        CHECK (avg_rating >= 0.0 AND avg_rating <= 5.0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. CROP_LISTINGS (Local Marketplace + Live Map + Double-Booking Atomic Lock)
CREATE TABLE crop_listings (
    listing_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    qa_officer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    booked_by_agent_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    crop_type VARCHAR(80) NOT NULL,
    quantity_kg DECIMAL(10,2) NOT NULL CHECK (quantity_kg > 0),
    unit_price_lkr DECIMAL(10,2) NOT NULL CHECK (unit_price_lkr >= 0),
    grade VARCHAR(15) NOT NULL DEFAULT 'PENDING'
        CHECK (grade IN ('PENDING', 'A', 'B')),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING_QA'
        CHECK (status IN ('PENDING_QA', 'AVAILABLE', 'BOOKED', 'SOLD', 'ROUTED_EXPORT_HUB')),
    location GEOMETRY(Point, 4326) NOT NULL,
    allocated_payout_lkr NUMERIC(20,2) CHECK (allocated_payout_lkr >= 0),
    locked_at TIMESTAMP,
    sold_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_crop_listings_status ON crop_listings(status);
CREATE INDEX idx_crop_listings_farmer ON crop_listings(farmer_id);
CREATE INDEX idx_crop_listings_location ON crop_listings USING GIST(location);

-- 3. EXPORT_HUB_LOTS (1,000 kg Auto-Pooling, QR Certificate & Buyer Sale)
CREATE TABLE export_hub_lots (
    lot_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_name VARCHAR(140) NOT NULL,
    district VARCHAR(80) NOT NULL,
    crop_type VARCHAR(80) NOT NULL,
    grade VARCHAR(10) NOT NULL DEFAULT 'A' CHECK (grade IN ('A', 'B')),
    target_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 1000.00 CHECK (target_weight_kg > 0),
    current_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (current_weight_kg >= 0),
    status VARCHAR(25) NOT NULL DEFAULT 'COLLECTING'
        CHECK (status IN ('COLLECTING', 'READY_FOR_SALE', 'SOLD_TO_EXPORTER', 'DIRECT_FOREIGN_EXPORT')),
    qr_certificate_code VARCHAR(120) UNIQUE NOT NULL,
    buyer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    buyer_type VARCHAR(25) CHECK (buyer_type IN ('LICENSED_EXPORTER', 'FOREIGN_BUYER')),
    buyer_name VARCHAR(150),
    shipping_responsibility VARCHAR(120),
    total_sale_amount_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (total_sale_amount_lkr >= 0),
    hub_and_logistics_fee_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00 CHECK (hub_and_logistics_fee_lkr >= 0),
    sold_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_export_hub_lots_pool ON export_hub_lots(hub_name, crop_type, grade, status);

-- 4. EXPORT_LOT_CONTRIBUTIONS (QA-Verified Farmer Quotas & Transparent Payout Split)
CREATE TABLE export_lot_contributions (
    contribution_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lot_id UUID NOT NULL REFERENCES export_hub_lots(lot_id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    qa_officer_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    hub_name VARCHAR(140) NOT NULL,
    crop_type VARCHAR(80) NOT NULL,
    estimated_weight_kg DECIMAL(10,2) NOT NULL CHECK (estimated_weight_kg > 0),
    verified_weight_kg DECIMAL(10,2) CHECK (verified_weight_kg > 0),
    moisture_pct DECIMAL(5,2),
    grade VARCHAR(10) CHECK (grade IN ('A', 'B')),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING_QA'
        CHECK (verification_status IN ('PENDING_QA', 'POOLED', 'ROUTED_LOCAL', 'REJECTED')),
    harvest_notes TEXT,
    weight_share_pct DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    gross_share_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    fee_deduction_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    net_payout_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    payout_status VARCHAR(15) NOT NULL DEFAULT 'PENDING_SALE'
        CHECK (payout_status IN ('PENDING_SALE', 'CALCULATED', 'PAID')),
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMP
);

CREATE INDEX idx_export_contributions_lot ON export_lot_contributions(lot_id);
CREATE INDEX idx_export_contributions_farmer ON export_lot_contributions(farmer_id);
CREATE INDEX idx_export_contributions_status ON export_lot_contributions(verification_status);

-- 5. AGRI_RESOURCES (Equipment Rental & Harvesting Labour Market)
CREATE TABLE agri_resources (
    resource_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    resource_type VARCHAR(15) NOT NULL CHECK (resource_type IN ('EQUIPMENT', 'LABOUR')),
    title VARCHAR(140) NOT NULL,
    district VARCHAR(80) NOT NULL,
    rate_lkr DECIMAL(10,2) NOT NULL CHECK (rate_lkr >= 0),
    rate_unit VARCHAR(15) NOT NULL CHECK (rate_unit IN ('PER_HOUR', 'PER_DAY')),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. RESOURCE_BOOKINGS (Equipment & Labour Reservations)
CREATE TABLE resource_bookings (
    booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES agri_resources(resource_id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL CHECK (end_date >= start_date),
    total_cost_lkr DECIMAL(12,2) NOT NULL CHECK (total_cost_lkr >= 0),
    booking_status VARCHAR(15) NOT NULL DEFAULT 'PENDING'
        CHECK (booking_status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. USER_RATINGS (5-Star Trust System Across Marketplace, Exports & Rentals)
CREATE TABLE user_ratings (
    rating_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reviewer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    target_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    reference_id UUID,
    stars INT NOT NULL CHECK (stars >= 1 AND stars <= 5),
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_no_self_rating CHECK (reviewer_id <> target_user_id)
);

-- 8. GOV_AGRI_NEWS (Scraped Gov Agri Updates + Gemini SI/TA/EN AI Summaries)
CREATE TABLE gov_agri_news (
    news_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    source_url TEXT NOT NULL,
    raw_content TEXT NOT NULL,
    ai_summaries JSONB NOT NULL DEFAULT '{}'::jsonb,
    published_date DATE NOT NULL,
    scraped_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 9. MARKET_PRICES (Daily Economic Center Wholesale Price Widget)
CREATE TABLE market_prices (
    price_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    economic_center VARCHAR(80) NOT NULL,
    crop_type VARCHAR(80) NOT NULL,
    min_price_lkr DECIMAL(10,2) NOT NULL CHECK (min_price_lkr >= 0),
    max_price_lkr DECIMAL(10,2) NOT NULL CHECK (max_price_lkr >= min_price_lkr),
    price_date DATE NOT NULL DEFAULT CURRENT_DATE,
    source_url TEXT
);