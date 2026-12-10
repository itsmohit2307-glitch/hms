-- MediSync HMS — Production PostgreSQL & Supabase Realtime Schema
-- Run this script in your Supabase SQL Editor to enable multi-device cloud sync.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Patients Directory
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0 AND age <= 130),
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  phone TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  abha_id TEXT,
  is_senior_citizen BOOLEAN DEFAULT FALSE,
  city TEXT DEFAULT 'Bengaluru',
  allergies TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Doctors & Schedules
CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience_years INTEGER NOT NULL,
  consultation_fee INTEGER NOT NULL,
  rating NUMERIC(2,1) NOT NULL,
  room_number TEXT NOT NULL,
  available_slots TEXT[] NOT NULL,
  status TEXT DEFAULT 'Available' CHECK (status IN ('Available', 'In OPD', 'On Break')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Unified OPD Queue & Appointments (Online + Walk-In)
CREATE TABLE IF NOT EXISTS opd_queue (
  id TEXT PRIMARY KEY,
  token_number INTEGER NOT NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  booking_source TEXT NOT NULL CHECK (booking_source IN ('Online', 'Walk-In')),
  consultation_mode TEXT NOT NULL CHECK (consultation_mode IN ('In-Person OPD', 'Online Video Meet')),
  priority TEXT NOT NULL CHECK (priority IN ('Normal', 'Senior Citizen', 'Emergency')),
  status TEXT NOT NULL CHECK (status IN ('Waiting', 'In Consultation', 'Completed', 'Cancelled')),
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  symptoms TEXT NOT NULL,
  video_meet_link TEXT,
  vitals JSONB DEFAULT '{"bp":"120/80","pulse":"76","temp":"98.6°F","spo2":"98%"}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Digital Prescriptions & QR Records
CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  rx_code TEXT UNIQUE NOT NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  queue_id TEXT REFERENCES opd_queue(id) ON DELETE SET NULL,
  diagnosis TEXT NOT NULL,
  clinical_notes TEXT,
  medicines JSONB NOT NULL DEFAULT '[]',
  ordered_tests TEXT[] DEFAULT '{}',
  follow_up_days INTEGER DEFAULT 7,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Laboratory Test Orders & Published Reports
CREATE TABLE IF NOT EXISTS lab_orders (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id TEXT REFERENCES doctors(id) ON DELETE SET NULL,
  prescription_id TEXT REFERENCES prescriptions(id) ON DELETE SET NULL,
  test_name TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Normal', 'Senior Citizen', 'Emergency')),
  status TEXT NOT NULL CHECK (status IN ('Sample Pending', 'Processing', 'Report Ready')),
  source TEXT NOT NULL DEFAULT 'Doctor Order' CHECK (source IN ('Doctor Order', 'Walk-In Lab')),
  parameters JSONB DEFAULT '[]',
  technician_name TEXT,
  remarks TEXT,
  ordered_at TIMESTAMPTZ DEFAULT NOW(),
  reported_at TIMESTAMPTZ
);

-- 6. Nearby Medical Stores & Inventory
CREATE TABLE IF NOT EXISTS pharmacies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  distance_km NUMERIC(4,1) NOT NULL,
  is_open BOOLEAN DEFAULT TRUE,
  timings TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  rating NUMERIC(2,1) NOT NULL,
  delivery_eta_mins INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pharmacy_inventory (
  id TEXT PRIMARY KEY,
  pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  medicine_name TEXT NOT NULL,
  generic_salt TEXT NOT NULL,
  brand_price INTEGER NOT NULL,
  generic_price INTEGER NOT NULL,
  stock_status TEXT NOT NULL CHECK (stock_status IN ('In Stock', 'Low Stock', 'Out of Stock')),
  quantity INTEGER NOT NULL DEFAULT 0
);

-- 7. Pharmacy Fulfillment Orders (Pickup / Delivery)
CREATE TABLE IF NOT EXISTS pharmacy_orders (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  prescription_id TEXT NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  pharmacy_id TEXT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  fulfillment_mode TEXT NOT NULL CHECK (fulfillment_mode IN ('Store Pickup', 'Home Delivery')),
  use_generic BOOLEAN DEFAULT FALSE,
  total_amount INTEGER NOT NULL,
  savings_amount INTEGER NOT NULL DEFAULT 0,
  delivery_address TEXT,
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Packed', 'Out for Delivery', 'Ready for Pickup')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_opd_queue_status ON opd_queue(status);
CREATE INDEX IF NOT EXISTS idx_opd_queue_doctor ON opd_queue(doctor_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_status ON lab_orders(status);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions(patient_id);

-- Row Level Security (Permissive Demo Policies — restrict with auth.uid() in production)
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE opd_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacies ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_orders ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'patients', 'doctors', 'opd_queue', 'prescriptions',
    'lab_orders', 'pharmacies', 'pharmacy_inventory', 'pharmacy_orders'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Allow public read/write demo" ON %I;', tbl);
    EXECUTE format('CREATE POLICY "Allow public read/write demo" ON %I FOR ALL USING (true) WITH CHECK (true);', tbl);
  END LOOP;
END $$;

-- Enable Supabase Realtime Publication
ALTER PUBLICATION supabase_realtime ADD TABLE opd_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE prescriptions;
ALTER PUBLICATION supabase_realtime ADD TABLE lab_orders;
ALTER PUBLICATION supabase_realtime ADD TABLE pharmacy_orders;
ALTER PUBLICATION supabase_realtime ADD TABLE pharmacy_inventory;
