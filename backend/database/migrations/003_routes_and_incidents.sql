-- Migration 003: Routes and Incidents Management
-- Add route management and incident tracking capabilities

-- Routes table
CREATE TABLE IF NOT EXISTS routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    origin_warehouse_id UUID REFERENCES warehouses(id),
    destination_warehouse_id UUID REFERENCES warehouses(id),
    waypoints JSONB DEFAULT '[]'::jsonb, -- Array of {lat, lng, name}
    polyline TEXT, -- Encoded polyline string
    estimated_time INTEGER, -- Minutes
    distance DECIMAL(10,2), -- Kilometers
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
    route_type VARCHAR(20) DEFAULT 'base' CHECK (route_type IN ('base', 'alternate')),
    base_route_id UUID REFERENCES routes(id), -- Reference to base route if this is alternate
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add route_id to trips table
ALTER TABLE trips ADD COLUMN IF NOT EXISTS route_id UUID REFERENCES routes(id);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS alternate_route_id UUID REFERENCES routes(id);

-- Incidents table
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_code VARCHAR(50) UNIQUE NOT NULL,
    trip_id UUID REFERENCES trips(id),
    driver_id UUID REFERENCES users(id),
    incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
        'accident', 'breakdown', 'traffic', 'weather', 
        'landslide', 'flood', 'road_closed', 'other'
    )),
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    location JSONB NOT NULL, -- {lat, lng, address}
    description TEXT,
    photo_urls JSONB DEFAULT '[]'::jsonb, -- Array of photo URLs
    status VARCHAR(20) DEFAULT 'reported' CHECK (status IN (
        'reported', 'acknowledged', 'in_progress', 'resolved', 'closed'
    )),
    resolved_at TIMESTAMP,
    resolved_by UUID REFERENCES users(id),
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_routes_origin ON routes(origin_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_routes_destination ON routes(destination_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_routes_status ON routes(status);
CREATE INDEX IF NOT EXISTS idx_routes_type ON routes(route_type);
CREATE INDEX IF NOT EXISTS idx_routes_base_route ON routes(base_route_id);

CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(route_id);
CREATE INDEX IF NOT EXISTS idx_trips_alternate_route ON trips(alternate_route_id);

CREATE INDEX IF NOT EXISTS idx_incidents_trip ON incidents(trip_id);
CREATE INDEX IF NOT EXISTS idx_incidents_driver ON incidents(driver_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_type ON incidents(incident_type);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_routes_updated_at BEFORE UPDATE ON routes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON incidents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE routes IS 'Stores route information with waypoints and polylines';
COMMENT ON TABLE incidents IS 'Tracks incidents reported by drivers during trips';
COMMENT ON COLUMN routes.waypoints IS 'JSON array of waypoint objects with lat, lng, and optional name';
COMMENT ON COLUMN routes.polyline IS 'Encoded polyline string for map rendering';
COMMENT ON COLUMN routes.route_type IS 'base for primary routes, alternate for emergency routes';
COMMENT ON COLUMN incidents.location IS 'JSON object with lat, lng, and optional address';
COMMENT ON COLUMN incidents.photo_urls IS 'JSON array of photo URLs uploaded by driver';
