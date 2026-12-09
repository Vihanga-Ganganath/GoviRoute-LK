ALTER TABLE market_prices
ADD COLUMN IF NOT EXISTS source_url TEXT;

UPDATE market_prices
SET source_url = 'https://www.harti.gov.lk/assets/pdf/food_price/daily/eng/2026/December/Vegetable%20Pricenew%20ex1%282026.12.09%29.pdf'
WHERE price_date = DATE '2026-12-09'
  AND source_url IS NULL;
