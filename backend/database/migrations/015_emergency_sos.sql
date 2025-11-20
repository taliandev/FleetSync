-- Migration 015: Emergency SOS System
-- Created: 2024-11-21

-- Emergency SOS table
CREATE TABLE IF NOT EXISTS emergency_sos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
    
    -- Location data
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(10, 2), -- meters
    altitude DECIMAL(10, 2), -- meters
    speed DECIMAL(10, 2), -- km/h
    heading DECIMAL(5, 2), -- degrees
    
    -- SOS details
    sos_type VARCHAR(20) NOT NULL CHECK (sos_type IN ('manual', 'auto_crash', 'auto_timeout')),
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'responding', 'resolved', 'false_alarm')),
    
    -- Auto-detection data (for crashes)
    impact_g_force DECIMAL(5, 2), -- G-force detected
    speed_change DECIMAL(10, 2), -- km/h change in short time
    
    -- Response tracking
    acknowledged_at TIMESTAMP,
    acknowledged_by UUID REFERENCES users(id) ON DELETE SET NULL,
    responded_at TIMESTAMP,
    responded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMP,
    resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    
    -- Additional info
    driver_note TEXT,
    responder_note TEXT,
    media_urls TEXT[], -- photos/videos/audio
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SOS actions/timeline table
CREATE TABLE IF NOT EXISTS sos_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sos_id UUID NOT NULL REFERENCES emergency_sos(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    action_type VARCHAR(50) NOT NULL, -- 'created', 'acknowledged', 'called_driver', 'dispatched_help', 'resolved', 'note_added'
    action_data JSONB, -- flexible data storage
    note TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Emergency contacts table
CREATE TABLE IF NOT EXISTS emergency_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    contact_name VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    relationship VARCHAR(50), -- 'family', 'friend', 'company'
    priority INTEGER DEFAULT 1, -- 1 = primary, 2 = secondary, etc.
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(driver_id, contact_phone)
);

-- Indexes for performance
CREATE INDEX idx_sos_driver_id ON emergency_sos(driver_id);
CREATE INDEX idx_sos_trip_id ON emergency_sos(trip_id);
CREATE INDEX idx_sos_status ON emergency_sos(status);
CREATE INDEX idx_sos_created_at ON emergency_sos(created_at DESC);
CREATE INDEX idx_sos_severity ON emergency_sos(severity);
CREATE INDEX idx_sos_type ON emergency_sos(sos_type);

CREATE INDEX idx_sos_actions_sos_id ON sos_actions(sos_id);
CREATE INDEX idx_sos_actions_created_at ON sos_actions(created_at DESC);

CREATE INDEX idx_emergency_contacts_driver_id ON emergency_contacts(driver_id);
CREATE INDEX idx_emergency_contacts_priority ON emergency_contacts(priority);

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_sos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_sos_updated_at
    BEFORE UPDATE ON emergency_sos
    FOR EACH ROW
    EXECUTE FUNCTION update_sos_updated_at();

CREATE TRIGGER trigger_update_emergency_contacts_updated_at
    BEFORE UPDATE ON emergency_contacts
    FOR EACH ROW
    EXECUTE FUNCTION update_sos_updated_at();

-- View for active SOS with driver info
CREATE OR REPLACE VIEW active_sos_view AS
SELECT 
    s.id,
    s.driver_id,
    u.full_name as driver_name,
    u.phone as driver_phone,
    u.avatar_url as driver_avatar,
    s.trip_id,
    s.latitude,
    s.longitude,
    s.accuracy,
    s.speed,
    s.sos_type,
    s.severity,
    s.status,
    s.impact_g_force,
    s.driver_note,
    s.acknowledged_at,
    s.acknowledged_by,
    ack_user.full_name as acknowledged_by_name,
    s.created_at,
    s.updated_at,
    -- Calculate time elapsed
    EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - s.created_at)) as seconds_elapsed
FROM emergency_sos s
JOIN users u ON s.driver_id = u.id
LEFT JOIN users ack_user ON s.acknowledged_by = ack_user.id
WHERE s.status IN ('pending', 'acknowledged', 'responding')
ORDER BY s.created_at DESC;

COMMENT ON TABLE emergency_sos IS 'Emergency SOS alerts from drivers';
COMMENT ON TABLE sos_actions IS 'Timeline of actions taken on SOS alerts';
COMMENT ON TABLE emergency_contacts IS 'Emergency contacts for each driver';
