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
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_vehicles_license_plate ON vehicles(license_plate);
	CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);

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

	-- Drivers
	CREATE TABLE IF NOT EXISTS drivers (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		full_name VARCHAR(255) NOT NULL,
		phone VARCHAR(20) NOT NULL UNIQUE,
		license_number VARCHAR(50) NOT NULL UNIQUE,
		license_type VARCHAR(10) NOT NULL,
		status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'on_leave', 'inactive')),
		date_of_birth DATE,
		address TEXT,
		emergency_contact VARCHAR(20),
		hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Add user_id column if not exists
	DO $$ 
	BEGIN
		IF NOT EXISTS (
			SELECT 1 FROM information_schema.columns 
			WHERE table_name = 'drivers' 
			AND column_name = 'user_id'
		) THEN
			ALTER TABLE drivers ADD COLUMN user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL;
		END IF;
	END $$;

	CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
	CREATE INDEX IF NOT EXISTS idx_drivers_phone ON drivers(phone);
	CREATE INDEX IF NOT EXISTS idx_drivers_user ON drivers(user_id);

	-- Vehicle Drivers (junction table for 2 drivers per vehicle)
	CREATE TABLE IF NOT EXISTS vehicle_drivers (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
		driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
		role VARCHAR(20) NOT NULL CHECK (role IN ('primary', 'secondary')),
		assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UNIQUE(vehicle_id, driver_id),
		UNIQUE(vehicle_id, role)
	);

	CREATE INDEX IF NOT EXISTS idx_vehicle_drivers_vehicle ON vehicle_drivers(vehicle_id);
	CREATE INDEX IF NOT EXISTS idx_vehicle_drivers_driver ON vehicle_drivers(driver_id);

	-- Add trigger for drivers
	DROP TRIGGER IF EXISTS update_drivers_updated_at ON drivers;
	CREATE TRIGGER update_drivers_updated_at BEFORE UPDATE ON drivers
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Insert sample drivers (without user accounts)
	INSERT INTO drivers (user_id, full_name, phone, license_number, license_type, status, date_of_birth, address, emergency_contact) 
	VALUES
		(NULL, 'Nguyễn Văn An', '0901234567', 'DL001234', 'C', 'available', '1985-03-15', 'Hà Nội', '0912345678'),
		(NULL, 'Trần Văn Bình', '0902345678', 'DL002345', 'C', 'available', '1987-05-20', 'Hà Nội', '0923456789'),
		(NULL, 'Lê Văn Cường', '0903456789', 'DL003456', 'D', 'available', '1990-07-10', 'Hải Phòng', '0934567890'),
		(NULL, 'Phạm Văn Dũng', '0904567890', 'DL004567', 'C', 'available', '1988-09-25', 'Đà Nẵng', '0945678901'),
		(NULL, 'Hoàng Văn Em', '0905678901', 'DL005678', 'E', 'available', '1986-11-30', 'TP.HCM', '0956789012'),
		(NULL, 'Vũ Văn Phúc', '0906789012', 'DL006789', 'C', 'available', '1992-01-18', 'Hà Nội', '0967890123')
	ON CONFLICT (phone) DO NOTHING;

	-- Fuel Records
	CREATE TABLE IF NOT EXISTS fuel_records (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
		driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
		trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
		record_type VARCHAR(20) NOT NULL CHECK (record_type IN ('refuel', 'consumption')),
		
		-- Refueling info
		fuel_amount DECIMAL(10, 2),
		fuel_cost DECIMAL(10, 2),
		price_per_liter DECIMAL(10, 2),
		station_name VARCHAR(255),
		station_location JSONB,
		receipt_url TEXT,
		odometer_reading DECIMAL(10, 2),
		
		-- Consumption info
		distance_traveled DECIMAL(10, 2),
		fuel_efficiency DECIMAL(10, 2),
		
		notes TEXT,
		recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_fuel_records_vehicle ON fuel_records(vehicle_id);
	CREATE INDEX IF NOT EXISTS idx_fuel_records_driver ON fuel_records(driver_id);
	CREATE INDEX IF NOT EXISTS idx_fuel_records_trip ON fuel_records(trip_id);
	CREATE INDEX IF NOT EXISTS idx_fuel_records_type ON fuel_records(record_type);
	CREATE INDEX IF NOT EXISTS idx_fuel_records_date ON fuel_records(recorded_at);

	-- Vehicle Fuel Status
	CREATE TABLE IF NOT EXISTS vehicle_fuel_status (
		vehicle_id UUID PRIMARY KEY REFERENCES vehicles(id) ON DELETE CASCADE,
		current_fuel_level DECIMAL(10, 2) DEFAULT 0,
		tank_capacity DECIMAL(10, 2) DEFAULT 100,
		last_refuel_date TIMESTAMP,
		last_odometer_reading DECIMAL(10, 2) DEFAULT 0,
		average_fuel_efficiency DECIMAL(10, 2),
		total_fuel_cost DECIMAL(12, 2) DEFAULT 0,
		total_fuel_amount DECIMAL(12, 2) DEFAULT 0,
		total_distance DECIMAL(12, 2) DEFAULT 0,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Add trigger for fuel_records
	DROP TRIGGER IF EXISTS update_fuel_records_updated_at ON fuel_records;
	CREATE TRIGGER update_fuel_records_updated_at BEFORE UPDATE ON fuel_records
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS update_vehicle_fuel_status_updated_at ON vehicle_fuel_status;
	CREATE TRIGGER update_vehicle_fuel_status_updated_at BEFORE UPDATE ON vehicle_fuel_status
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- System Settings
	CREATE TABLE IF NOT EXISTS system_settings (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		setting_key VARCHAR(255) UNIQUE NOT NULL,
		setting_value TEXT NOT NULL,
		setting_type VARCHAR(50) NOT NULL,
		category VARCHAR(100) NOT NULL,
		description TEXT,
		updated_by UUID REFERENCES users(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_settings_category ON system_settings(category);
	CREATE INDEX IF NOT EXISTS idx_settings_key ON system_settings(setting_key);

	-- Insert default settings
	INSERT INTO system_settings (setting_key, setting_value, setting_type, category, description) VALUES
	('company_name', 'Fleet Management System', 'string', 'general', 'Company name'),
	('system_email', 'admin@fleetmanagement.com', 'string', 'general', 'System email address'),
	('timezone', 'Asia/Ho_Chi_Minh', 'string', 'general', 'System timezone'),
	('language', 'vi', 'string', 'general', 'Default language'),
	('email_notifications', 'true', 'boolean', 'notifications', 'Enable email notifications'),
	('push_notifications', 'true', 'boolean', 'notifications', 'Enable push notifications'),
	('sms_notifications', 'false', 'boolean', 'notifications', 'Enable SMS notifications'),
	('low_fuel_alerts', 'true', 'boolean', 'notifications', 'Alert when fuel is low'),
	('incident_alerts', 'true', 'boolean', 'notifications', 'Alert for incidents'),
	('two_factor_auth', 'false', 'boolean', 'security', 'Enable 2FA'),
	('session_timeout', '30', 'number', 'security', 'Session timeout in minutes'),
	('password_min_length', '8', 'number', 'security', 'Minimum password length'),
	('max_login_attempts', '5', 'number', 'security', 'Maximum login attempts'),
	('google_maps_api_key', '', 'string', 'integrations', 'Google Maps API key'),
	('sms_gateway_enabled', 'false', 'boolean', 'integrations', 'SMS gateway enabled'),
	('email_service_enabled', 'true', 'boolean', 'integrations', 'Email service enabled'),
	('payment_gateway_enabled', 'false', 'boolean', 'integrations', 'Payment gateway enabled'),
	('auto_backup_enabled', 'true', 'boolean', 'backup', 'Enable automatic backup'),
	('backup_frequency', 'daily', 'string', 'backup', 'Backup frequency'),
	('backup_time', '02:00', 'string', 'backup', 'Backup time (HH:MM)'),
	('backup_retention_days', '30', 'number', 'backup', 'Number of days to retain backups')
	ON CONFLICT (setting_key) DO NOTHING;

	DROP TRIGGER IF EXISTS update_system_settings_updated_at ON system_settings;
	CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
	`

	_, err := db.Exec(migrationSQL)
	return err
}
