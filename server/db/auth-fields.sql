ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS users_login_email_unique
ON users (lower(btrim(email))) WHERE password_hash IS NOT NULL;