-- Run this in Supabase SQL Editor to add new vehicle columns and tables.
-- Safe to run multiple times — all statements use IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.

-- ── Extend vehicles table ─────────────────────────────────────────────────────
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS trim TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS color TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS assigned_driver TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS odometer INTEGER DEFAULT 0;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS emoji TEXT DEFAULT '🚗';
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS warranty_expiry DATE;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS warranty_mileage INTEGER;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- ── vehicle_insurance ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_insurance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  provider TEXT,
  policy_number TEXT,
  coverage_type TEXT,
  monthly_cost NUMERIC(10,2),
  annual_cost NUMERIC(10,2),
  deductible NUMERIC(10,2),
  renewal_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_insurance ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_insurance' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_insurance FOR SELECT USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_insurance' AND policyname='insert_own') THEN
    CREATE POLICY "insert_own" ON vehicle_insurance FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_insurance' AND policyname='update_own') THEN
    CREATE POLICY "update_own" ON vehicle_insurance FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_insurance' AND policyname='delete_own') THEN
    CREATE POLICY "delete_own" ON vehicle_insurance FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_loans ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_loans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  lender TEXT,
  loan_amount NUMERIC(10,2),
  apr NUMERIC(5,2),
  term_months INTEGER,
  monthly_payment NUMERIC(10,2),
  remaining_balance NUMERIC(10,2),
  payoff_date DATE,
  account_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_loans ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_loans' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_loans FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_loans FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_loans FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_loans FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_registrations ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  state TEXT,
  plate_number TEXT,
  expiry_date DATE,
  fee NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_registrations ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_registrations' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_registrations FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_registrations FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_registrations FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_tax ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_tax (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  jurisdiction TEXT,
  amount_due NUMERIC(10,2),
  due_date DATE,
  status TEXT DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_tax ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_tax' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_tax FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_tax FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_tax FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_tax FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_fuel_logs ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_fuel_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  fill_date DATE NOT NULL,
  gallons NUMERIC(8,3),
  cost NUMERIC(10,2),
  odometer INTEGER,
  mpg NUMERIC(6,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_fuel_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_fuel_logs' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_fuel_logs FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_fuel_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_fuel_logs FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_fuel_logs FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_service_logs ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_service_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  service_date DATE NOT NULL,
  shop TEXT,
  odometer INTEGER,
  cost NUMERIC(10,2),
  interval_type TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_service_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_service_logs' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_service_logs FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_service_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_service_logs FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_service_logs FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_service_intervals ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_service_intervals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  interval_miles INTEGER,
  interval_months INTEGER,
  last_service_date DATE,
  last_service_odometer INTEGER,
  next_due_date DATE,
  next_due_odometer INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_service_intervals ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_service_intervals' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_service_intervals FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_service_intervals FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_service_intervals FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_service_intervals FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_repairs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_repairs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  repair_type TEXT DEFAULT 'Repair',
  repair_date DATE,
  shop TEXT,
  odometer INTEGER,
  cost NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_repairs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_repairs' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_repairs FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_repairs FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_repairs FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_repairs FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_inspections ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_inspections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  inspection_type TEXT,
  inspection_date DATE,
  result TEXT DEFAULT 'Pass',
  station TEXT,
  sticker_expiry DATE,
  fee NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_inspections ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_inspections' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_inspections FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_inspections FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_inspections FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_inspections FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ── vehicle_emergency_contacts ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicle_emergency_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vehicle_emergency_contacts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='vehicle_emergency_contacts' AND policyname='select_own') THEN
    CREATE POLICY "select_own" ON vehicle_emergency_contacts FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "insert_own" ON vehicle_emergency_contacts FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "update_own" ON vehicle_emergency_contacts FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "delete_own" ON vehicle_emergency_contacts FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
