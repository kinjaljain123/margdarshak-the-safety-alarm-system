-- Margdarshak: GPS Road Safety Alert System
-- Database Schema

-- Drop existing table if it exists (for clean re-runs)
DROP TABLE IF EXISTS accident_zones;

-- Create the accident_zones table
CREATE TABLE accident_zones (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  latitude    DOUBLE PRECISION NOT NULL,
  longitude   DOUBLE PRECISION NOT NULL,
  severity    VARCHAR(10) NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  description TEXT,
  created_at  TIMESTAMP DEFAULT NOW()
);
