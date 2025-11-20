-- Migration 011: Fuel Tracking in Trips
-- Add fuel tracking capabilities to trip lifecycle

-- ============================================
-- 1. Enhance fuel_records table with new record types
-- ============================================

-- Update record_type constraint to include new types
ALTER TABLE fuel_records DROP CONSTRAINT IF EXISTS fuel_records_record_type_check;
ALTER TABLE fuel_records ADD CONSTRAINT fuel_records_record_type_check 
CHECK (record_type IN ('refuel', 'consumption', 'start', 'end'));

-- Add photo URL column if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'fuel_records' AND column_name = 'photo_url'
    ) THEN
        ALTER TABLE fuel_records ADD COLUMN photo_url TEXT;
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_fuel_records_trip_type ON fuel_records(trip_id, record_type);
CREATE INDEX IF NOT EXISTS idx_fuel_records_recorded_at ON fuel_records(recorded_at);

-- ============================================
-- 2. Create trip_fuel_summary table
-- ============================================

CREATE TABLE IF NOT EXISTS trip_fuel_summary (
    trip_id UUID PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id),
    driver_id UUID NOT NULL REFERENCES users(id),
    
    -- Start
    fuel_start DECIMAL(10, 2),
    fuel_start_photo_url TEXT,
    fuel_start_odometer DECIMAL(10, 2),
    fuel_start_time TIMESTAMP,
    
    -- End
    fuel_end DECIMAL(10, 2),
    fuel_end_photo_url TEXT,
    fuel_end_odometer DECIMAL(10, 2),
    fuel_end_time TIMESTAMP,
    
    -- Refueling
    total_refueled DECIMAL(10, 2) DEFAULT 0,
    refuel_count INT DEFAULT 0,
    total_refuel_cost DECIMAL(10, 2) DEFAULT 0,
    
    -- Calculated
    fuel_consumed DECIMAL(10, 2),
    distance_traveled DECIMAL(10, 2),
    fuel_efficiency DECIMAL(10, 2),
    cost_per_km DECIMAL(10, 2),
    
    -- Flags
    anomaly_detected BOOLEAN DEFAULT FALSE,
    anomaly_reason TEXT,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trip_fuel_summary_vehicle ON trip_fuel_summary(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_trip_fuel_summary_driver ON trip_fuel_summary(driver_id);
CREATE INDEX IF NOT EXISTS idx_trip_fuel_summary_anomaly ON trip_fuel_summary(anomaly_detected) WHERE anomaly_detected = TRUE;
