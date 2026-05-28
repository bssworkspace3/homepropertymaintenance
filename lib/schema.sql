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
