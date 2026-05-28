-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- Safe to run multiple times — all statements use IF NOT EXISTS

-- ─── repairs ───────────────────────────────────────────────────────────────
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS repair_type   TEXT    DEFAULT 'repair';
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS vendor_name   TEXT;
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS vendor_id     UUID    REFERENCES vendors(id) ON DELETE SET NULL;
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS vendor_type   TEXT    DEFAULT 'self';
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS category_id   UUID    REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE repairs ADD COLUMN IF NOT EXISTS notes         TEXT;

-- ─── recurring_bills ───────────────────────────────────────────────────────
ALTER TABLE recurring_bills ADD COLUMN IF NOT EXISTS vendor_name  TEXT;
ALTER TABLE recurring_bills ADD COLUMN IF NOT EXISTS frequency    TEXT DEFAULT 'monthly';
ALTER TABLE recurring_bills ADD COLUMN IF NOT EXISTS notes        TEXT;

-- Migrate any notes previously stored in payment_method → notes
UPDATE recurring_bills
SET notes = payment_method
WHERE payment_method IS NOT NULL AND notes IS NULL;

-- ─── Refresh PostgREST schema cache ────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
