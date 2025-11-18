package database

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/lib/pq"
)

// Connect establishes a connection to PostgreSQL database
func Connect() (*sql.DB, error) {
	host := os.Getenv("DB_HOST")
	port := os.Getenv("DB_PORT")
	user := os.Getenv("DB_USER")
	password := os.Getenv("DB_PASSWORD")
	dbname := os.Getenv("DB_NAME")
	sslmode := os.Getenv("DB_SSLMODE")
	if sslmode == "" {
		sslmode = "disable"
	}

	dsn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		host, port, user, password, dbname, sslmode)

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	return db, nil
}

// RunMigrations executes SQL migration files
func RunMigrations(db *sql.DB) error {
	// Read migration file
	migrationSQL := `
	-- Users and Authentication
	CREATE TABLE IF NOT EXISTS users (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		email VARCHAR(255) UNIQUE NOT NULL,
		password_hash VARCHAR(255) NOT NULL,
		full_name VARCHAR(255) NOT NULL,
		phone VARCHAR(20),
		role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'driver')),
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
	CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

	-- Warehouses
	CREATE TABLE IF NOT EXISTS warehouses (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name VARCHAR(255) NOT NULL,
		code VARCHAR(50) UNIQUE NOT NULL,
		address TEXT NOT NULL,
		latitude DECIMAL(10, 8) NOT NULL,
		longitude DECIMAL(11, 8) NOT NULL,
		contact_person VARCHAR(255),
		contact_phone VARCHAR(20),
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_warehouses_code ON warehouses(code);

	-- Vehicles
	CREATE TABLE IF NOT EXISTS vehicles (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		license_plate VARCHAR(20) UNIQUE NOT NULL,
		vehicle_type VARCHAR(50) NOT NULL,
		payload_capacity DECIMAL(10, 2) NOT NULL,
		status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance', 'inactive')),
		current_driver_id UUID REFERENCES users(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_vehicles_license_plate ON vehicles(license_plate);
	CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
	CREATE INDEX IF NOT EXISTS idx_vehicles_driver ON vehicles(current_driver_id);

	-- Trips
	CREATE TABLE IF NOT EXISTS trips (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		trip_code VARCHAR(50) UNIQUE NOT NULL,
		vehicle_id UUID NOT NULL REFERENCES vehicles(id),
		driver_id UUID NOT NULL REFERENCES users(id),
		manager_id UUID REFERENCES users(id),
		origin_warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		destination_warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
		scheduled_start_time TIMESTAMP,
		actual_start_time TIMESTAMP,
		scheduled_end_time TIMESTAMP,
		actual_end_time TIMESTAMP,
		estimated_distance DECIMAL(10, 2),
		actual_distance DECIMAL(10, 2),
		estimated_duration INTEGER,
		actual_duration INTEGER,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_trips_code ON trips(trip_code);
	CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status);
	CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id);
	CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id);
	CREATE INDEX IF NOT EXISTS idx_trips_manager ON trips(manager_id);

	-- GPS Locations
	CREATE TABLE IF NOT EXISTS gps_locations (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		trip_id UUID NOT NULL REFERENCES trips(id),
		latitude DECIMAL(10, 8) NOT NULL,
		longitude DECIMAL(11, 8) NOT NULL,
		speed DECIMAL(5, 2),
		heading DECIMAL(5, 2),
		accuracy DECIMAL(5, 2),
		recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_gps_locations_trip ON gps_locations(trip_id);
	CREATE INDEX IF NOT EXISTS idx_gps_locations_recorded ON gps_locations(recorded_at);

	-- Incidents
	CREATE TABLE IF NOT EXISTS incidents (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		trip_id UUID NOT NULL REFERENCES trips(id),
		driver_id UUID NOT NULL REFERENCES users(id),
		incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN ('breakdown', 'traffic_jam', 'delay', 'accident', 'other')),
		description TEXT,
		image_urls TEXT[],
		latitude DECIMAL(10, 8),
		longitude DECIMAL(11, 8),
		status VARCHAR(20) DEFAULT 'reported' CHECK (status IN ('reported', 'acknowledged', 'resolved')),
		resolved_by UUID REFERENCES users(id),
		resolved_at TIMESTAMP,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_incidents_trip ON incidents(trip_id);
	CREATE INDEX IF NOT EXISTS idx_incidents_driver ON incidents(driver_id);
	CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);

	-- System Configuration
	CREATE TABLE IF NOT EXISTS system_config (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		config_key VARCHAR(100) UNIQUE NOT NULL,
		config_value TEXT NOT NULL,
		description TEXT,
		updated_by UUID REFERENCES users(id),
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Create updated_at trigger function
	CREATE OR REPLACE FUNCTION update_updated_at_column()
	RETURNS TRIGGER AS $$
	BEGIN
		NEW.updated_at = CURRENT_TIMESTAMP;
		RETURN NEW;
	END;
	$$ language 'plpgsql';

	-- Apply triggers
	DROP TRIGGER IF EXISTS update_users_updated_at ON users;
	CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_warehouses_updated_at ON warehouses;
	CREATE TRIGGER update_warehouses_updated_at BEFORE UPDATE ON warehouses
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_vehicles_updated_at ON vehicles;
	CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_trips_updated_at ON trips;
	CREATE TRIGGER update_trips_updated_at BEFORE UPDATE ON trips
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_incidents_updated_at ON incidents;
	CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON incidents
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Notifications
	CREATE TABLE IF NOT EXISTS notifications (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		user_id UUID NOT NULL REFERENCES users(id),
		type VARCHAR(50) NOT NULL,
		title VARCHAR(255) NOT NULL,
		message TEXT NOT NULL,
		data TEXT,
		read BOOLEAN DEFAULT false,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		read_at TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
	CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
	CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at);

	-- Routes
	CREATE TABLE IF NOT EXISTS routes (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		route_code VARCHAR(50) UNIQUE NOT NULL,
		name VARCHAR(255) NOT NULL,
		origin_warehouse_id UUID REFERENCES warehouses(id),
		destination_warehouse_id UUID REFERENCES warehouses(id),
		waypoints JSONB DEFAULT '[]'::jsonb,
		polyline TEXT,
		estimated_time INTEGER,
		distance DECIMAL(10,2),
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
		route_type VARCHAR(20) DEFAULT 'base' CHECK (route_type IN ('base', 'alternate')),
		base_route_id UUID REFERENCES routes(id),
		notes TEXT,
		created_by UUID REFERENCES users(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_routes_origin ON routes(origin_warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_routes_destination ON routes(destination_warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_routes_status ON routes(status);
	CREATE INDEX IF NOT EXISTS idx_routes_type ON routes(route_type);
	CREATE INDEX IF NOT EXISTS idx_routes_base_route ON routes(base_route_id);

	-- Add route columns to trips
	ALTER TABLE trips ADD COLUMN IF NOT EXISTS route_id UUID REFERENCES routes(id);
	ALTER TABLE trips ADD COLUMN IF NOT EXISTS alternate_route_id UUID REFERENCES routes(id);

	CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(route_id);
	CREATE INDEX IF NOT EXISTS idx_trips_alternate_route ON trips(alternate_route_id);

	-- Drop old incidents table if exists (old schema)
	DROP TABLE IF EXISTS incidents CASCADE;

	-- Recreate incidents with new schema
	CREATE TABLE incidents (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		incident_code VARCHAR(50) UNIQUE NOT NULL,
		trip_id UUID REFERENCES trips(id),
		driver_id UUID REFERENCES users(id),
		incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
			'accident', 'breakdown', 'traffic', 'weather', 
			'landslide', 'flood', 'road_closed', 'other'
		)),
		severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
		location JSONB NOT NULL,
		description TEXT,
		photo_urls JSONB DEFAULT '[]'::jsonb,
		status VARCHAR(20) DEFAULT 'reported' CHECK (status IN (
			'reported', 'acknowledged', 'in_progress', 'resolved', 'closed'
		)),
		resolved_at TIMESTAMP,
		resolved_by UUID REFERENCES users(id),
		resolution_notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_incidents_trip ON incidents(trip_id);
	CREATE INDEX IF NOT EXISTS idx_incidents_driver ON incidents(driver_id);
	CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
	CREATE INDEX IF NOT EXISTS idx_incidents_type ON incidents(incident_type);
	CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);

	-- Add triggers for new tables
	DROP TRIGGER IF EXISTS update_routes_updated_at ON routes;
	CREATE TRIGGER update_routes_updated_at BEFORE UPDATE ON routes
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_incidents_updated_at ON incidents;
	CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON incidents
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
	`

	_, err := db.Exec(migrationSQL)
	return err
}
