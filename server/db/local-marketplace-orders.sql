-- 1. Add Local Marketplace channel, farm address, and remaining stock to crop_listings
ALTER TABLE crop_listings
  ADD COLUMN IF NOT EXISTS source_channel VARCHAR(30) NOT NULL DEFAULT 'LOCAL_MARKETPLACE',
  ADD COLUMN IF NOT EXISTS farm_address TEXT,
  ADD COLUMN IF NOT EXISTS remaining_weight_kg DECIMAL(10, 2);

-- 2. Backfill remaining_weight_kg safely using existing quantity_kg column
UPDATE crop_listings
SET remaining_weight_kg = CASE
  WHEN status IN ('BOOKED', 'SOLD', 'ROUTED_EXPORT_HUB') THEN 0.00
  ELSE quantity_kg
END
WHERE remaining_weight_kg IS NULL;

-- 3. Create local_orders table matching existing UUID primary key convention
CREATE TABLE IF NOT EXISTS local_orders (
  order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES crop_listings(listing_id) ON DELETE CASCADE,
  agent_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  ordered_weight_kg DECIMAL(10, 2) NOT NULL CHECK (ordered_weight_kg > 0),
  unit_price_lkr DECIMAL(10, 2) NOT NULL CHECK (unit_price_lkr >= 0),
  total_price_lkr DECIMAL(12, 2) NOT NULL CHECK (total_price_lkr >= 0),
  status VARCHAR(25) NOT NULL DEFAULT 'CONFIRMED'
    CHECK (status IN ('CONFIRMED', 'COMPLETED', 'CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Indexes for faster map filtering and agent order history queries
CREATE INDEX IF NOT EXISTS idx_crop_listings_local_available
  ON crop_listings (source_channel, status);

CREATE INDEX IF NOT EXISTS idx_local_orders_listing_id
  ON local_orders (listing_id);

CREATE INDEX IF NOT EXISTS idx_local_orders_agent_id
  ON local_orders (agent_id);

-- 5. Enable Row Level Security (Node.js Postgres pool bypasses RLS)
ALTER TABLE local_orders ENABLE ROW LEVEL SECURITY;