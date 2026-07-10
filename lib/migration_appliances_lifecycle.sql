-- Run this in Supabase SQL Editor to add expected life years tracking to appliances

ALTER TABLE appliances ADD COLUMN IF NOT EXISTS expected_life_years INTEGER;
