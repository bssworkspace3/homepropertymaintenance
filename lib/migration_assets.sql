-- Run this in Supabase SQL Editor to add Asset Lifecycle Tracker support

CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT,
  installed_year INTEGER,
  expected_life_years INTEGER,
  warranty_expiry DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON assets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON assets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON assets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON assets FOR DELETE USING (auth.uid() = user_id);
