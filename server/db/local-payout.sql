ALTER TABLE crop_listings ADD COLUMN IF NOT EXISTS allocated_payout_lkr numeric(20,2) CHECK (allocated_payout_lkr >= 0);

UPDATE crop_listings
SET allocated_payout_lkr = round(quantity_kg * unit_price_lkr, 2)
WHERE status IN ('BOOKED', 'SOLD') AND allocated_payout_lkr IS NULL;
