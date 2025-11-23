-- +goose Up
-- POD (Proof of Delivery) System

-- POD Records Table
CREATE TABLE proof_of_delivery (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    
    -- Before Loading (At Warehouse)
    loading_photos TEXT[], -- Array of image URLs
    loading_timestamp TIMESTAMP,
    loading_location_lat DECIMAL(10, 8),
    loading_location_lng DECIMAL(11, 8),
    loading_notes TEXT,
    
    -- After Delivery
    delivery_photos TEXT[], -- Array of image URLs
    delivery_timestamp TIMESTAMP,
    delivery_location_lat DECIMAL(10, 8),
    delivery_location_lng DECIMAL(11, 8),
    
    -- Recipient Information
    recipient_name VARCHAR(255),
    recipient_position VARCHAR(255),
    recipient_id_photo TEXT, -- CCCD photo URL
    recipient_signature TEXT, -- Signature image URL (base64 or URL)
    delivery_notes TEXT,
    
    -- Metadata
    driver_id UUID REFERENCES drivers(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- PDF
    pod_pdf_url TEXT,
    pdf_generated_at TIMESTAMP,
    
    -- Constraints
    UNIQUE(trip_id)
);

-- Cargo Items Verification (QR/Barcode Scanning)
CREATE TABLE pod_cargo_verification (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pod_id UUID REFERENCES proof_of_delivery(id) ON DELETE CASCADE,
    cargo_id UUID REFERENCES trip_cargo(id),
    
    -- Scanning Info
    scan_type VARCHAR(20) NOT NULL CHECK (scan_type IN ('loading', 'delivery')),
    barcode VARCHAR(255) NOT NULL,
    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scanned_location_lat DECIMAL(10, 8),
    scanned_location_lng DECIMAL(11, 8),
    
    -- Verification
    is_verified BOOLEAN DEFAULT TRUE,
    verification_notes TEXT
);

-- Indexes for performance
CREATE INDEX idx_pod_trip_id ON proof_of_delivery(trip_id);
CREATE INDEX idx_pod_driver_id ON proof_of_delivery(driver_id);
CREATE INDEX idx_pod_created_at ON proof_of_delivery(created_at);
CREATE INDEX idx_pod_cargo_verification_pod_id ON pod_cargo_verification(pod_id);
CREATE INDEX idx_pod_cargo_verification_cargo_id ON pod_cargo_verification(cargo_id);
CREATE INDEX idx_pod_cargo_verification_scan_type ON pod_cargo_verification(scan_type);

-- Trigger for updated_at
CREATE TRIGGER update_pod_updated_at
    BEFORE UPDATE ON proof_of_delivery
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE proof_of_delivery IS 'Proof of Delivery records with photos, signatures, and GPS';
COMMENT ON TABLE pod_cargo_verification IS 'QR/Barcode scanning verification for cargo items';
COMMENT ON COLUMN proof_of_delivery.loading_photos IS 'Photos taken at warehouse before loading';
COMMENT ON COLUMN proof_of_delivery.delivery_photos IS 'Photos taken at delivery location';
COMMENT ON COLUMN proof_of_delivery.recipient_signature IS 'Digital signature from recipient';

-- +goose Down
DROP TRIGGER IF EXISTS update_pod_updated_at ON proof_of_delivery;
DROP TABLE IF EXISTS pod_cargo_verification;
DROP TABLE IF EXISTS proof_of_delivery;
