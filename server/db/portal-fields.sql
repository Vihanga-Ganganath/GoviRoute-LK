-- Add the local inspection and harvest-location fields absent from the base schema.
ALTER TABLE crop_listings
  ADD COLUMN IF NOT EXISTS district varchar(80),
  ADD COLUMN IF NOT EXISTS moisture_pct numeric(5,2) CHECK (moisture_pct BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS verified_at timestamp;
