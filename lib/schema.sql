-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Properties
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  type TEXT DEFAULT 'primary',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categories (HVAC, Appliances, etc.)
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks within categories
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT,
  due_date DATE,
  status TEXT DEFAULT 'pending',
  image_url TEXT,
  notes TEXT,
  recurrence TEXT DEFAULT 'none',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reminders
CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  status TEXT DEFAULT 'pending',
  recurrence TEXT DEFAULT 'none',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recurring Bills
CREATE TABLE recurring_bills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  last_paid_date DATE,
  next_due_date DATE,
  amount NUMERIC(10,2),
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vendors
CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  trade TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  notes TEXT,
  avatar_url TEXT,
  rating NUMERIC(2,1),
  category TEXT DEFAULT 'home',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Repairs & Projects
CREATE TABLE repairs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  date DATE,
  vendor_name TEXT,
  vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  vendor_type TEXT DEFAULT 'self',
  repair_type TEXT DEFAULT 'repair',
  cost NUMERIC(10,2),
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vehicles
CREATE TABLE vehicles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER,
  license_plate TEXT,
  vin TEXT,
  image_url TEXT,
  insurance_expiry DATE,
  registration_expiry DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sub-categories (appliance groups within a category e.g. Kitchen → Refrigerator)
CREATE TABLE subcategories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Appliances (individual items within a sub-category)
CREATE TABLE appliances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subcategory_id UUID REFERENCES subcategories(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand TEXT,
  model_number TEXT,
  serial_number TEXT,
  manufacturer TEXT,
  purchase_date DATE,
  purchase_price NUMERIC(10,2),
  location TEXT,
  warranty_expiry DATE,
  warranty_document_url TEXT,
  last_service_date DATE,
  status TEXT DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Appliance maintenance tasks
CREATE TABLE appliance_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appliance_id UUID REFERENCES appliances(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  task_name TEXT NOT NULL,
  frequency TEXT DEFAULT 'yearly',
  next_due_date DATE,
  vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Appliance media (photos, receipts, manuals, videos)
CREATE TABLE appliance_media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appliance_id UUID REFERENCES appliances(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  url TEXT NOT NULL,
  filename TEXT,
  file_size INTEGER,
  amount NUMERIC(10,2),
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: Enable on all tables
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE repairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE appliances ENABLE ROW LEVEL SECURITY;
ALTER TABLE appliance_tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies (repeat pattern for each table)
CREATE POLICY "select_own" ON properties FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON properties FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON properties FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON properties FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON categories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON categories FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON tasks FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON reminders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON reminders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON reminders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON reminders FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON recurring_bills FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON recurring_bills FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON recurring_bills FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON recurring_bills FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON vendors FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vendors FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vendors FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vendors FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON repairs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON repairs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON repairs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON repairs FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON vehicles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicles FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON subcategories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON subcategories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON subcategories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON subcategories FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON appliances FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON appliances FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON appliances FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON appliances FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON appliance_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON appliance_tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON appliance_tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON appliance_tasks FOR DELETE USING (auth.uid() = user_id);

-- Bill Payments (payment history per recurring bill)
CREATE TABLE bill_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID REFERENCES recurring_bills(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  paid_date DATE NOT NULL,
  amount_paid NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Paid', 'Late', 'Missed')),
  receipt_photo_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE bill_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON bill_payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON bill_payments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON bill_payments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON bill_payments FOR DELETE USING (auth.uid() = user_id);

-- ── Vehicle Supplementary Tables ──────────────────────────────────────────────
-- Run migration_vehicles.sql to apply new columns to an existing vehicles table.

CREATE TABLE vehicle_insurance (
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
CREATE POLICY "select_own" ON vehicle_insurance FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_insurance FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_insurance FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_insurance FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_loans (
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
CREATE POLICY "select_own" ON vehicle_loans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_loans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_loans FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_loans FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_registrations (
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
CREATE POLICY "select_own" ON vehicle_registrations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_registrations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_registrations FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_tax (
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
CREATE POLICY "select_own" ON vehicle_tax FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_tax FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_tax FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_tax FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_fuel_logs (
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
CREATE POLICY "select_own" ON vehicle_fuel_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_fuel_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_fuel_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_fuel_logs FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_service_logs (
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
CREATE POLICY "select_own" ON vehicle_service_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_service_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_service_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_service_logs FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_service_intervals (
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
CREATE POLICY "select_own" ON vehicle_service_intervals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_service_intervals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_service_intervals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_service_intervals FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_repairs (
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
CREATE POLICY "select_own" ON vehicle_repairs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_repairs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_repairs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_repairs FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_inspections (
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
CREATE POLICY "select_own" ON vehicle_inspections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_inspections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_inspections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_inspections FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE vehicle_emergency_contacts (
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
CREATE POLICY "select_own" ON vehicle_emergency_contacts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON vehicle_emergency_contacts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON vehicle_emergency_contacts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON vehicle_emergency_contacts FOR DELETE USING (auth.uid() = user_id);
