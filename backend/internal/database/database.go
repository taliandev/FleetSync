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
		payload_capacity DECIMAL(10, 2) NOT NULL, -- Payload capacity in tons (tấn)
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
		status VARCHAR(20) DEFAULT 'pending_acceptance' CHECK (status IN ('pending_acceptance', 'assigned', 'in_progress', 'completed', 'cancelled', 'pending_rejection', 'rejected')),
		accepted_at TIMESTAMP,
		rejected_at TIMESTAMP,
		rejection_reason TEXT,
		rejection_category VARCHAR(50),
		rejection_requested_at TIMESTAMP,
		rejection_approved_by UUID REFERENCES users(id),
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

	-- Add missing columns for trip acceptance/rejection flow (if not exists)
	DO $$ 
	BEGIN
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'accepted_at') THEN
			ALTER TABLE trips ADD COLUMN accepted_at TIMESTAMP;
		END IF;
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rejected_at') THEN
			ALTER TABLE trips ADD COLUMN rejected_at TIMESTAMP;
		END IF;
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rejection_reason') THEN
			ALTER TABLE trips ADD COLUMN rejection_reason TEXT;
		END IF;
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rejection_category') THEN
			ALTER TABLE trips ADD COLUMN rejection_category VARCHAR(50);
		END IF;
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rejection_requested_at') THEN
			ALTER TABLE trips ADD COLUMN rejection_requested_at TIMESTAMP;
		END IF;
		IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rejection_approved_by') THEN
			ALTER TABLE trips ADD COLUMN rejection_approved_by UUID REFERENCES users(id);
		END IF;
	END $$;

	-- Fix trips status constraint (ensure it includes all statuses)
	ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_status_check;
	ALTER TABLE trips ADD CONSTRAINT trips_status_check 
	CHECK (status IN ('pending_acceptance', 'assigned', 'in_progress', 'completed', 'cancelled', 'pending_rejection', 'rejected'));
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
		driver_id UUID REFERENCES users(id) ON DELETE SET NULL,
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

	-- Products/Items for Inventory
	CREATE TABLE IF NOT EXISTS products (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name VARCHAR(255) NOT NULL,
		code VARCHAR(100) UNIQUE NOT NULL,
		description TEXT,
		category VARCHAR(100),
		unit VARCHAR(50) NOT NULL, -- 'piece', 'kg', 'liter', 'box', 'pallet'
		unit_price DECIMAL(10,2),
		min_stock_level INTEGER DEFAULT 0,
		max_stock_level INTEGER,
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'discontinued')),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_products_code ON products(code);
	CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
	CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

	DROP TRIGGER IF EXISTS update_products_updated_at ON products;
	CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Inventory Items (Stock per Warehouse)
	CREATE TABLE IF NOT EXISTS inventory_items (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
		product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
		quantity INTEGER NOT NULL DEFAULT 0,
		reserved_quantity INTEGER NOT NULL DEFAULT 0, -- Reserved for trips
		available_quantity INTEGER GENERATED ALWAYS AS (quantity - reserved_quantity) STORED,
		location VARCHAR(100), -- Shelf/bin location in warehouse
		last_counted_at TIMESTAMP,
		last_counted_by UUID REFERENCES users(id),
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UNIQUE(warehouse_id, product_id)
	);

	CREATE INDEX IF NOT EXISTS idx_inventory_warehouse ON inventory_items(warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_items(product_id);
	CREATE INDEX IF NOT EXISTS idx_inventory_quantity ON inventory_items(quantity);

	DROP TRIGGER IF EXISTS update_inventory_items_updated_at ON inventory_items;
	CREATE TRIGGER update_inventory_items_updated_at BEFORE UPDATE ON inventory_items
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Stock Movements (Transactions)
	CREATE TABLE IF NOT EXISTS stock_movements (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		product_id UUID NOT NULL REFERENCES products(id),
		movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'transfer', 'adjustment', 'return')),
		quantity INTEGER NOT NULL,
		from_warehouse_id UUID REFERENCES warehouses(id),
		to_warehouse_id UUID REFERENCES warehouses(id),
		trip_id UUID REFERENCES trips(id),
		reference_number VARCHAR(100),
		unit_cost DECIMAL(10,2),
		total_cost DECIMAL(10,2),
		reason TEXT,
		notes TEXT,
		created_by UUID NOT NULL REFERENCES users(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse ON stock_movements(warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);
	CREATE INDEX IF NOT EXISTS idx_stock_movements_type ON stock_movements(movement_type);
	CREATE INDEX IF NOT EXISTS idx_stock_movements_trip ON stock_movements(trip_id);
	CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(created_at);

	-- Warehouse Capacity
	DO $$
	BEGIN
		IF NOT EXISTS (
			SELECT 1 FROM information_schema.columns 
			WHERE table_name = 'warehouses' 
			AND column_name = 'total_capacity'
		) THEN
			ALTER TABLE warehouses ADD COLUMN total_capacity DECIMAL(10,2);
			ALTER TABLE warehouses ADD COLUMN capacity_unit VARCHAR(20) DEFAULT 'm3';
			ALTER TABLE warehouses ADD COLUMN current_utilization DECIMAL(5,2) DEFAULT 0;
		END IF;
	END $$;

	-- Warehouse Zones
	CREATE TABLE IF NOT EXISTS warehouse_zones (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
		zone_name VARCHAR(100) NOT NULL,
		zone_code VARCHAR(50) NOT NULL,
		zone_type VARCHAR(50) NOT NULL, -- 'storage', 'loading', 'receiving', 'shipping', 'office'
		capacity DECIMAL(10,2),
		current_usage DECIMAL(10,2) DEFAULT 0,
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UNIQUE(warehouse_id, zone_code)
	);

	CREATE INDEX IF NOT EXISTS idx_warehouse_zones_warehouse ON warehouse_zones(warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_warehouse_zones_type ON warehouse_zones(zone_type);

	DROP TRIGGER IF EXISTS update_warehouse_zones_updated_at ON warehouse_zones;
	CREATE TRIGGER update_warehouse_zones_updated_at BEFORE UPDATE ON warehouse_zones
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Warehouse Operations
	CREATE TABLE IF NOT EXISTS warehouse_operations (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		operation_type VARCHAR(50) NOT NULL, -- 'receiving', 'picking', 'packing', 'shipping', 'counting'
		status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
		trip_id UUID REFERENCES trips(id),
		assigned_to UUID REFERENCES users(id),
		priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
		started_at TIMESTAMP,
		completed_at TIMESTAMP,
		notes TEXT,
		created_by UUID NOT NULL REFERENCES users(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_warehouse_operations_warehouse ON warehouse_operations(warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_warehouse_operations_type ON warehouse_operations(operation_type);
	CREATE INDEX IF NOT EXISTS idx_warehouse_operations_status ON warehouse_operations(status);
	CREATE INDEX IF NOT EXISTS idx_warehouse_operations_trip ON warehouse_operations(trip_id);

	DROP TRIGGER IF EXISTS update_warehouse_operations_updated_at ON warehouse_operations;
	CREATE TRIGGER update_warehouse_operations_updated_at BEFORE UPDATE ON warehouse_operations
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Operation Items
	CREATE TABLE IF NOT EXISTS operation_items (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		operation_id UUID NOT NULL REFERENCES warehouse_operations(id) ON DELETE CASCADE,
		product_id UUID NOT NULL REFERENCES products(id),
		quantity INTEGER NOT NULL,
		location VARCHAR(100),
		status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'picked', 'packed', 'shipped', 'received')),
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_operation_items_operation ON operation_items(operation_id);
	CREATE INDEX IF NOT EXISTS idx_operation_items_product ON operation_items(product_id);

	-- Warehouse Transfers
	CREATE TABLE IF NOT EXISTS warehouse_transfers (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		transfer_number VARCHAR(100) UNIQUE NOT NULL,
		from_warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		to_warehouse_id UUID NOT NULL REFERENCES warehouses(id),
		status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'in_transit', 'completed', 'cancelled')),
		trip_id UUID REFERENCES trips(id),
		requested_by UUID NOT NULL REFERENCES users(id),
		approved_by UUID REFERENCES users(id),
		requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		approved_at TIMESTAMP,
		shipped_at TIMESTAMP,
		completed_at TIMESTAMP,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_from ON warehouse_transfers(from_warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_to ON warehouse_transfers(to_warehouse_id);
	CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_status ON warehouse_transfers(status);
	CREATE INDEX IF NOT EXISTS idx_warehouse_transfers_trip ON warehouse_transfers(trip_id);

	DROP TRIGGER IF EXISTS update_warehouse_transfers_updated_at ON warehouse_transfers;
	CREATE TRIGGER update_warehouse_transfers_updated_at BEFORE UPDATE ON warehouse_transfers
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Transfer Items
	CREATE TABLE IF NOT EXISTS transfer_items (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		transfer_id UUID NOT NULL REFERENCES warehouse_transfers(id) ON DELETE CASCADE,
		product_id UUID NOT NULL REFERENCES products(id),
		quantity INTEGER NOT NULL,
		received_quantity INTEGER DEFAULT 0,
		status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'shipped', 'received', 'damaged')),
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_transfer_items_transfer ON transfer_items(transfer_id);
	CREATE INDEX IF NOT EXISTS idx_transfer_items_product ON transfer_items(product_id);

	-- Trip Cargo (Link between Trips and Products)
	CREATE TABLE IF NOT EXISTS trip_cargo (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
		product_id UUID NOT NULL REFERENCES products(id),
		quantity DECIMAL(10,2) NOT NULL,
		unit VARCHAR(50) NOT NULL,
		weight DECIMAL(10,2), -- Total weight in kg
		volume DECIMAL(10,2), -- Total volume in m3
		status VARCHAR(20) DEFAULT 'planned' CHECK (status IN ('planned', 'loaded', 'in_transit', 'delivered', 'cancelled')),
		loaded_at TIMESTAMP,
		delivered_at TIMESTAMP,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_trip_cargo_trip ON trip_cargo(trip_id);
	CREATE INDEX IF NOT EXISTS idx_trip_cargo_product ON trip_cargo(product_id);
	CREATE INDEX IF NOT EXISTS idx_trip_cargo_status ON trip_cargo(status);

	DROP TRIGGER IF EXISTS update_trip_cargo_updated_at ON trip_cargo;
	CREATE TRIGGER update_trip_cargo_updated_at BEFORE UPDATE ON trip_cargo
		FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

	-- Add weight and volume to products for load calculation
	DO $$
	BEGIN
		IF NOT EXISTS (
			SELECT 1 FROM information_schema.columns 
			WHERE table_name = 'products' 
			AND column_name = 'weight_per_unit'
		) THEN
			ALTER TABLE products ADD COLUMN weight_per_unit DECIMAL(10,2); -- Weight in kg per unit
			ALTER TABLE products ADD COLUMN volume_per_unit DECIMAL(10,2); -- Volume in m³ per unit
		END IF;
	END $$;

	-- ============================================
	-- Migration 010: Incident Management Enhancements
	-- ============================================
	
	-- Enhance incidents table
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id);
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledged_by UUID REFERENCES users(id);
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS in_progress_at TIMESTAMP;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledge_deadline TIMESTAMP;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS resolve_deadline TIMESTAMP;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledge_sla_met BOOLEAN;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS resolve_sla_met BOOLEAN;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS estimated_delay_minutes INT;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS actual_delay_minutes INT;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS cost_impact DECIMAL(10,2);
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS customer_notified BOOLEAN DEFAULT FALSE;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS insurance_claimed BOOLEAN DEFAULT FALSE;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated BOOLEAN DEFAULT FALSE;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMP;
	ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated_to UUID REFERENCES users(id);
	
	CREATE INDEX IF NOT EXISTS idx_incidents_assigned_to ON incidents(assigned_to);
	CREATE INDEX IF NOT EXISTS idx_incidents_acknowledged_at ON incidents(acknowledged_at);
	CREATE INDEX IF NOT EXISTS idx_incidents_severity_status ON incidents(severity, status);
	
	-- Incident Action Log
	CREATE TABLE IF NOT EXISTS incident_actions (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
		action_type VARCHAR(50) NOT NULL,
		action_by UUID NOT NULL REFERENCES users(id),
		description TEXT NOT NULL,
		metadata JSONB,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	CREATE INDEX IF NOT EXISTS idx_incident_actions_incident ON incident_actions(incident_id, created_at DESC);
	
	-- Resource Dispatch
	CREATE TABLE IF NOT EXISTS incident_resources (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
		resource_type VARCHAR(50) NOT NULL,
		resource_name VARCHAR(255),
		provider VARCHAR(255),
		contact_phone VARCHAR(20),
		dispatched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		arrived_at TIMESTAMP,
		completed_at TIMESTAMP,
		estimated_cost DECIMAL(10,2),
		actual_cost DECIMAL(10,2),
		status VARCHAR(50) DEFAULT 'dispatched',
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	CREATE INDEX IF NOT EXISTS idx_incident_resources_incident ON incident_resources(incident_id);
	
	-- Communication Log
	CREATE TABLE IF NOT EXISTS incident_communications (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
		communication_type VARCHAR(50) NOT NULL,
		direction VARCHAR(20) NOT NULL,
		from_user_id UUID REFERENCES users(id),
		to_user_id UUID REFERENCES users(id),
		from_external VARCHAR(255),
		to_external VARCHAR(255),
		subject VARCHAR(255),
		message TEXT NOT NULL,
		duration_seconds INT,
		attachments JSONB,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	CREATE INDEX IF NOT EXISTS idx_incident_comms_incident ON incident_communications(incident_id, created_at DESC);
	
	-- SLA Configuration
	CREATE TABLE IF NOT EXISTS incident_sla_config (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		severity VARCHAR(20) NOT NULL UNIQUE,
		acknowledge_minutes INT NOT NULL,
		resolve_minutes INT NOT NULL,
		escalate_after_minutes INT,
		notify_roles JSONB,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	INSERT INTO incident_sla_config (severity, acknowledge_minutes, resolve_minutes, escalate_after_minutes, notify_roles)
	VALUES 
		('critical', 5, 120, 5, '["manager", "admin"]'::jsonb),
		('high', 15, 240, 15, '["manager"]'::jsonb),
		('medium', 30, 480, 30, '["manager"]'::jsonb),
		('low', 60, 1440, NULL, '["manager"]'::jsonb)
	ON CONFLICT (severity) DO NOTHING;
	
	-- Escalation Log
	CREATE TABLE IF NOT EXISTS incident_escalations (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
		escalation_level INT NOT NULL,
		escalated_from UUID REFERENCES users(id),
		escalated_to UUID NOT NULL REFERENCES users(id),
		reason TEXT NOT NULL,
		auto_escalated BOOLEAN DEFAULT FALSE,
		acknowledged BOOLEAN DEFAULT FALSE,
		acknowledged_at TIMESTAMP,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	CREATE INDEX IF NOT EXISTS idx_incident_escalations_incident ON incident_escalations(incident_id, created_at DESC);

	-- ============================================
	-- Migration 011: Fuel Tracking in Trips
	-- ============================================
	
	-- Update fuel_records record_type constraint
	ALTER TABLE fuel_records DROP CONSTRAINT IF EXISTS fuel_records_record_type_check;
	ALTER TABLE fuel_records ADD CONSTRAINT fuel_records_record_type_check 
	CHECK (record_type IN ('refuel', 'consumption', 'start', 'end'));
	
	ALTER TABLE fuel_records ADD COLUMN IF NOT EXISTS photo_url TEXT;
	
	CREATE INDEX IF NOT EXISTS idx_fuel_records_trip_type ON fuel_records(trip_id, record_type);
	
	-- Create trip_fuel_summary table
	CREATE TABLE IF NOT EXISTS trip_fuel_summary (
		trip_id UUID PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
		vehicle_id UUID NOT NULL REFERENCES vehicles(id),
		driver_id UUID NOT NULL REFERENCES users(id),
		fuel_start DECIMAL(10, 2),
		fuel_start_photo_url TEXT,
		fuel_start_odometer DECIMAL(10, 2),
		fuel_start_time TIMESTAMP,
		fuel_end DECIMAL(10, 2),
		fuel_end_photo_url TEXT,
		fuel_end_odometer DECIMAL(10, 2),
		fuel_end_time TIMESTAMP,
		total_refueled DECIMAL(10, 2) DEFAULT 0,
		refuel_count INT DEFAULT 0,
		total_refuel_cost DECIMAL(10, 2) DEFAULT 0,
		fuel_consumed DECIMAL(10, 2),
		distance_traveled DECIMAL(10, 2),
		fuel_efficiency DECIMAL(10, 2),
		cost_per_km DECIMAL(10, 2),
		anomaly_detected BOOLEAN DEFAULT FALSE,
		anomaly_reason TEXT,
		reviewed_by UUID REFERENCES users(id),
		reviewed_at TIMESTAMP,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	CREATE INDEX IF NOT EXISTS idx_trip_fuel_summary_vehicle ON trip_fuel_summary(vehicle_id);
	CREATE INDEX IF NOT EXISTS idx_trip_fuel_summary_driver ON trip_fuel_summary(driver_id);
	
	-- Function to auto-calculate fuel metrics
	CREATE OR REPLACE FUNCTION calculate_trip_fuel_metrics()
	RETURNS TRIGGER AS $$
	BEGIN
		IF NEW.fuel_start IS NOT NULL AND NEW.fuel_end IS NOT NULL THEN
			NEW.fuel_consumed := (NEW.fuel_start + COALESCE(NEW.total_refueled, 0)) - NEW.fuel_end;
		END IF;
		
		IF NEW.fuel_start_odometer IS NOT NULL AND NEW.fuel_end_odometer IS NOT NULL THEN
			NEW.distance_traveled := NEW.fuel_end_odometer - NEW.fuel_start_odometer;
		END IF;
		
		IF NEW.fuel_consumed > 0 AND NEW.distance_traveled > 0 THEN
			NEW.fuel_efficiency := NEW.distance_traveled / NEW.fuel_consumed;
		END IF;
		
		IF NEW.total_refuel_cost > 0 AND NEW.distance_traveled > 0 THEN
			NEW.cost_per_km := NEW.total_refuel_cost / NEW.distance_traveled;
		END IF;
		
		RETURN NEW;
	END;
	$$ LANGUAGE plpgsql;
	
	DROP TRIGGER IF EXISTS trigger_calculate_fuel_metrics ON trip_fuel_summary;
	CREATE TRIGGER trigger_calculate_fuel_metrics
		BEFORE INSERT OR UPDATE ON trip_fuel_summary
		FOR EACH ROW
		EXECUTE FUNCTION calculate_trip_fuel_metrics();
	
	-- Function to detect fuel anomalies
	CREATE OR REPLACE FUNCTION detect_fuel_anomalies()
	RETURNS TRIGGER AS $$
	DECLARE
		vehicle_tank_capacity DECIMAL(10, 2);
		vehicle_avg_efficiency DECIMAL(10, 2);
	BEGIN
		-- Get vehicle tank capacity (assume 100L if not set)
		SELECT COALESCE(tank_capacity, 100) INTO vehicle_tank_capacity
		FROM vehicle_fuel_status
		WHERE vehicle_id = NEW.vehicle_id;
		
		IF vehicle_tank_capacity IS NULL THEN
			vehicle_tank_capacity := 100;
		END IF;
		
		-- Get vehicle average efficiency
		SELECT COALESCE(average_fuel_efficiency, 8.0) INTO vehicle_avg_efficiency
		FROM vehicle_fuel_status
		WHERE vehicle_id = NEW.vehicle_id;
		
		IF vehicle_avg_efficiency IS NULL THEN
			vehicle_avg_efficiency := 8.0;
		END IF;
		
		-- Reset anomaly
		NEW.anomaly_detected := FALSE;
		NEW.anomaly_reason := NULL;
		
		-- Check 1: Excessive consumption (efficiency < 70% of average)
		IF NEW.fuel_efficiency IS NOT NULL AND vehicle_avg_efficiency > 0 THEN
			IF NEW.fuel_efficiency < (vehicle_avg_efficiency * 0.7) THEN
				NEW.anomaly_detected := TRUE;
				NEW.anomaly_reason := 'Tiêu thụ nhiên liệu cao bất thường (hiệu suất thấp hơn 30% so với trung bình)';
			END IF;
		END IF;
		
		-- Check 2: Impossible refuel (total > tank capacity * 1.1)
		IF NEW.fuel_start IS NOT NULL AND NEW.total_refueled IS NOT NULL THEN
			IF (NEW.fuel_start + NEW.total_refueled) > (vehicle_tank_capacity * 1.1) THEN
				NEW.anomaly_detected := TRUE;
				NEW.anomaly_reason := COALESCE(NEW.anomaly_reason || ' | ', '') || 
					'Tổng nhiên liệu vượt quá dung tích bình';
			END IF;
		END IF;
		
		-- Check 3: Negative consumption
		IF NEW.fuel_consumed IS NOT NULL AND NEW.fuel_consumed < 0 THEN
			NEW.anomaly_detected := TRUE;
			NEW.anomaly_reason := COALESCE(NEW.anomaly_reason || ' | ', '') || 
				'Nhiên liệu còn lại nhiều hơn ban đầu (không hợp lý)';
		END IF;
		
		-- Check 4: Missing refuel (consumed > start and no refuel)
		IF NEW.fuel_consumed IS NOT NULL AND NEW.fuel_start IS NOT NULL THEN
			IF NEW.fuel_consumed > NEW.fuel_start AND COALESCE(NEW.refuel_count, 0) = 0 THEN
				NEW.anomaly_detected := TRUE;
				NEW.anomaly_reason := COALESCE(NEW.anomaly_reason || ' | ', '') || 
					'Tiêu thụ nhiều hơn nhiên liệu ban đầu nhưng không có ghi nhận đổ xăng';
			END IF;
		END IF;
		
		RETURN NEW;
	END;
	$$ LANGUAGE plpgsql;
	
	DROP TRIGGER IF EXISTS trigger_detect_fuel_anomalies ON trip_fuel_summary;
	CREATE TRIGGER trigger_detect_fuel_anomalies
		BEFORE INSERT OR UPDATE ON trip_fuel_summary
		FOR EACH ROW
		EXECUTE FUNCTION detect_fuel_anomalies();
	
	DROP TRIGGER IF EXISTS update_trip_fuel_summary_updated_at ON trip_fuel_summary;
	CREATE TRIGGER update_trip_fuel_summary_updated_at 
		BEFORE UPDATE ON trip_fuel_summary
		FOR EACH ROW 
		EXECUTE FUNCTION update_updated_at_column();

	-- ============================================
	-- Migration 014: User Avatar
	-- ============================================
	
	-- Add avatar_url column to users table
	ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
	
	CREATE INDEX IF NOT EXISTS idx_users_avatar_url ON users(avatar_url) WHERE avatar_url IS NOT NULL;

	-- ============================================
	-- Migration 015: Emergency SOS System
	-- ============================================
	
	-- Emergency SOS table
	CREATE TABLE IF NOT EXISTS emergency_sos (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
		
		-- Location data
		latitude DECIMAL(10, 8) NOT NULL,
		longitude DECIMAL(11, 8) NOT NULL,
		accuracy DECIMAL(10, 2),
		altitude DECIMAL(10, 2),
		speed DECIMAL(10, 2),
		heading DECIMAL(5, 2),
		
		-- SOS details
		sos_type VARCHAR(20) NOT NULL CHECK (sos_type IN ('manual', 'auto_crash', 'auto_timeout')),
		severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
		status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'responding', 'resolved', 'false_alarm')),
		
		-- Auto-detection data
		impact_g_force DECIMAL(5, 2),
		speed_change DECIMAL(10, 2),
		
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
		media_urls TEXT[],
		
		-- Metadata
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	-- SOS actions/timeline table
	CREATE TABLE IF NOT EXISTS sos_actions (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		sos_id UUID NOT NULL REFERENCES emergency_sos(id) ON DELETE CASCADE,
		user_id UUID REFERENCES users(id) ON DELETE SET NULL,
		
		action_type VARCHAR(50) NOT NULL,
		action_data JSONB,
		note TEXT,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	-- Emergency contacts table
	CREATE TABLE IF NOT EXISTS emergency_contacts (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		
		contact_name VARCHAR(100) NOT NULL,
		contact_phone VARCHAR(20) NOT NULL,
		relationship VARCHAR(50),
		priority INTEGER DEFAULT 1,
		
		is_active BOOLEAN DEFAULT true,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		
		UNIQUE(driver_id, contact_phone)
	);
	
	-- Indexes for performance
	CREATE INDEX IF NOT EXISTS idx_sos_driver_id ON emergency_sos(driver_id);
	CREATE INDEX IF NOT EXISTS idx_sos_trip_id ON emergency_sos(trip_id);
	CREATE INDEX IF NOT EXISTS idx_sos_status ON emergency_sos(status);
	CREATE INDEX IF NOT EXISTS idx_sos_created_at ON emergency_sos(created_at DESC);
	CREATE INDEX IF NOT EXISTS idx_sos_severity ON emergency_sos(severity);
	CREATE INDEX IF NOT EXISTS idx_sos_type ON emergency_sos(sos_type);
	
	CREATE INDEX IF NOT EXISTS idx_sos_actions_sos_id ON sos_actions(sos_id);
	CREATE INDEX IF NOT EXISTS idx_sos_actions_created_at ON sos_actions(created_at DESC);
	
	CREATE INDEX IF NOT EXISTS idx_emergency_contacts_driver_id ON emergency_contacts(driver_id);
	CREATE INDEX IF NOT EXISTS idx_emergency_contacts_priority ON emergency_contacts(priority);
	
	-- Trigger for emergency_sos updated_at
	DROP TRIGGER IF EXISTS trigger_update_sos_updated_at ON emergency_sos;
	CREATE TRIGGER trigger_update_sos_updated_at
		BEFORE UPDATE ON emergency_sos
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	
	-- Trigger for emergency_contacts updated_at
	DROP TRIGGER IF EXISTS trigger_update_emergency_contacts_updated_at ON emergency_contacts;
	CREATE TRIGGER trigger_update_emergency_contacts_updated_at
		BEFORE UPDATE ON emergency_contacts
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	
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
		EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - s.created_at)) as seconds_elapsed
	FROM emergency_sos s
	JOIN users u ON s.driver_id = u.id
	LEFT JOIN users ack_user ON s.acknowledged_by = ack_user.id
	WHERE s.status IN ('pending', 'acknowledged', 'responding')
	ORDER BY s.created_at DESC;

	-- ============================================
	-- Migration 016: Chat System
	-- ============================================
	
	-- Chat rooms table (one room per trip)
	CREATE TABLE IF NOT EXISTS chat_rooms (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
		driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		
		-- Room metadata
		name VARCHAR(255),
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'closed')),
		
		-- Participants (JSON array of user IDs)
		participants JSONB DEFAULT '[]',
		
		-- Last activity
		last_message_at TIMESTAMP,
		last_message_preview TEXT,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		
		UNIQUE(trip_id)
	);
	
	-- Chat messages table
	CREATE TABLE IF NOT EXISTS chat_messages (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
		sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		
		-- Message content
		message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'video', 'audio', 'file', 'location', 'system')),
		content TEXT,
		
		-- File attachments
		file_url TEXT,
		file_name TEXT,
		file_size INTEGER,
		file_type VARCHAR(100),
		
		-- Location data
		latitude DECIMAL(10, 8),
		longitude DECIMAL(11, 8),
		
		-- Message metadata
		reply_to_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
		edited_at TIMESTAMP,
		deleted_at TIMESTAMP,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	
	-- Message read status
	CREATE TABLE IF NOT EXISTS message_read_status (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
		user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		
		UNIQUE(message_id, user_id)
	);
	
	-- Chat templates (OLD - will be recreated below with proper structure)
	-- CREATE TABLE IF NOT EXISTS chat_templates (
	-- 	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	-- 	user_id UUID REFERENCES users(id) ON DELETE CASCADE,
	-- 	
	-- 	title VARCHAR(100) NOT NULL,
	-- 	content TEXT NOT NULL,
	-- 	category VARCHAR(50),
	-- 	
	-- 	is_global BOOLEAN DEFAULT false,
	-- 	is_active BOOLEAN DEFAULT true,
	-- 	
	-- 	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	-- 	updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	-- );
	
	-- Indexes
	CREATE INDEX IF NOT EXISTS idx_chat_rooms_trip_id ON chat_rooms(trip_id);
	CREATE INDEX IF NOT EXISTS idx_chat_rooms_driver_id ON chat_rooms(driver_id);
	CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id ON chat_messages(room_id);
	CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_id ON chat_messages(sender_id);
	CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at DESC);
	CREATE INDEX IF NOT EXISTS idx_message_read_status_message_id ON message_read_status(message_id);
	CREATE INDEX IF NOT EXISTS idx_message_read_status_user_id ON message_read_status(user_id);
	
	-- Triggers
	DROP TRIGGER IF EXISTS trigger_update_chat_rooms_updated_at ON chat_rooms;
	CREATE TRIGGER trigger_update_chat_rooms_updated_at
		BEFORE UPDATE ON chat_rooms
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	
	DROP TRIGGER IF EXISTS trigger_update_chat_messages_updated_at ON chat_messages;
	CREATE TRIGGER trigger_update_chat_messages_updated_at
		BEFORE UPDATE ON chat_messages
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	
	-- Function to update room's last message info
	CREATE OR REPLACE FUNCTION update_room_last_message()
	RETURNS TRIGGER AS $$
	BEGIN
		-- Update room's last message info when new message is added
		IF TG_OP = 'INSERT' THEN
			UPDATE chat_rooms 
			SET 
				last_message_at = NEW.created_at,
				last_message_preview = CASE 
					WHEN NEW.message_type = 'text' THEN LEFT(NEW.content, 100)
					WHEN NEW.message_type = 'image' THEN '📷 Image'
					WHEN NEW.message_type = 'video' THEN '🎥 Video'
					WHEN NEW.message_type = 'audio' THEN '🎵 Audio'
					WHEN NEW.message_type = 'file' THEN '📎 File'
					WHEN NEW.message_type = 'location' THEN '📍 Location'
					ELSE '💬 Message'
				END,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = NEW.room_id;
			
			RETURN NEW;
		END IF;
		
		RETURN NULL;
	END;
	$$ LANGUAGE plpgsql;
	
	DROP TRIGGER IF EXISTS trigger_update_room_last_message ON chat_messages;
	CREATE TRIGGER trigger_update_room_last_message
		AFTER INSERT ON chat_messages
		FOR EACH ROW
		EXECUTE FUNCTION update_room_last_message();
	
	-- Note: Default templates will be inserted in the chat templates migration below
	-- This section is kept for reference but not executed

	-- ============================================
	-- Migration 017: POD (Proof of Delivery) System
	-- ============================================
	
	-- POD Records Table
	CREATE TABLE IF NOT EXISTS proof_of_delivery (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
		
		-- Before Loading (At Warehouse Export)
		loading_photos TEXT[], -- Array of image URLs
		loading_timestamp TIMESTAMP,
		loading_location_lat DECIMAL(10, 8),
		loading_location_lng DECIMAL(11, 8),
		loading_notes TEXT,
		
		-- Sender (Warehouse Export Staff) Information
		sender_name VARCHAR(255),
		sender_position VARCHAR(255),
		sender_id_photo TEXT, -- CCCD photo URL
		sender_signature TEXT, -- Signature from warehouse/sender staff
		
		-- Driver (Receiving Cargo) Information
		driver_id_photo TEXT, -- Driver CCCD when receiving cargo
		driver_signature TEXT, -- Driver signature when receiving cargo
		
		-- After Delivery (At Warehouse Import)
		delivery_photos TEXT[], -- Array of image URLs
		delivery_timestamp TIMESTAMP,
		delivery_location_lat DECIMAL(10, 8),
		delivery_location_lng DECIMAL(11, 8),
		
		-- Recipient (Warehouse Import Staff) Information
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
	
	-- Add new columns if not exists (for existing databases)
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_name VARCHAR(255);
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_position VARCHAR(255);
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_id_photo TEXT;
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_signature TEXT;
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS driver_id_photo TEXT;
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS driver_signature TEXT;
	
	-- Cargo Items Verification (QR/Barcode Scanning)
	CREATE TABLE IF NOT EXISTS pod_cargo_verification (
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
	
	-- POD Indexes for performance
	CREATE INDEX IF NOT EXISTS idx_pod_trip_id ON proof_of_delivery(trip_id);
	CREATE INDEX IF NOT EXISTS idx_pod_driver_id ON proof_of_delivery(driver_id);
	CREATE INDEX IF NOT EXISTS idx_pod_created_at ON proof_of_delivery(created_at);
	CREATE INDEX IF NOT EXISTS idx_pod_cargo_verification_pod_id ON pod_cargo_verification(pod_id);
	CREATE INDEX IF NOT EXISTS idx_pod_cargo_verification_cargo_id ON pod_cargo_verification(cargo_id);
	CREATE INDEX IF NOT EXISTS idx_pod_cargo_verification_scan_type ON pod_cargo_verification(scan_type);
	
	-- POD Trigger for updated_at
	DROP TRIGGER IF EXISTS trigger_update_pod_updated_at ON proof_of_delivery;
	CREATE TRIGGER trigger_update_pod_updated_at
		BEFORE UPDATE ON proof_of_delivery
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	
	-- POD Comments
	COMMENT ON TABLE proof_of_delivery IS 'Proof of Delivery records with photos, signatures, and GPS';
	COMMENT ON TABLE pod_cargo_verification IS 'QR/Barcode scanning verification for cargo items';
	COMMENT ON COLUMN proof_of_delivery.loading_photos IS 'Photos taken at warehouse before loading';
	COMMENT ON COLUMN proof_of_delivery.sender_name IS 'Name of warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.sender_position IS 'Position of warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.sender_id_photo IS 'ID photo of warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.sender_signature IS 'Digital signature from warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.driver_id_photo IS 'Driver ID photo when receiving cargo';
	COMMENT ON COLUMN proof_of_delivery.driver_signature IS 'Driver signature when receiving cargo';
	COMMENT ON COLUMN proof_of_delivery.delivery_photos IS 'Photos taken at delivery location';
	COMMENT ON COLUMN proof_of_delivery.recipient_name IS 'Name of warehouse import staff';
	COMMENT ON COLUMN proof_of_delivery.recipient_position IS 'Position of warehouse import staff';
	COMMENT ON COLUMN proof_of_delivery.recipient_id_photo IS 'ID photo of warehouse import staff';
	COMMENT ON COLUMN proof_of_delivery.recipient_signature IS 'Digital signature from warehouse import staff';

	-- ============================================
	-- Migration 018: Route Optimization System
	-- ============================================

	-- Route Waypoints (Multi-stop support)
	CREATE TABLE IF NOT EXISTS route_waypoints (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
		
		-- Waypoint details
		sequence_order INTEGER NOT NULL,
		location_name VARCHAR(255) NOT NULL,
		latitude DECIMAL(10, 8) NOT NULL,
		longitude DECIMAL(11, 8) NOT NULL,
		
		-- Stop details
		stop_type VARCHAR(20) NOT NULL CHECK (stop_type IN ('pickup', 'delivery', 'rest', 'fuel', 'checkpoint')),
		estimated_duration INTEGER,
		notes TEXT,
		
		-- Constraints
		arrival_time_window_start TIMESTAMP,
		arrival_time_window_end TIMESTAMP,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Route Optimization Results
	CREATE TABLE IF NOT EXISTS route_optimizations (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
		
		-- Optimization parameters
		optimization_type VARCHAR(20) NOT NULL CHECK (optimization_type IN ('fastest', 'shortest', 'cheapest', 'balanced')),
		
		-- Results
		total_distance DECIMAL(10, 2) NOT NULL,
		total_duration INTEGER NOT NULL,
		estimated_fuel_cost DECIMAL(10, 2),
		estimated_toll_cost DECIMAL(10, 2),
		total_cost DECIMAL(10, 2),
		
		-- Route data
		polyline TEXT NOT NULL,
		waypoints_order JSONB NOT NULL,
		
		-- Traffic data
		traffic_level VARCHAR(20),
		traffic_delay_minutes INTEGER DEFAULT 0,
		
		-- Metadata
		calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		is_active BOOLEAN DEFAULT FALSE,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Alternative Routes
	CREATE TABLE IF NOT EXISTS alternative_routes (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		original_route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
		optimization_id UUID REFERENCES route_optimizations(id) ON DELETE CASCADE,
		
		-- Alternative route details
		route_name VARCHAR(255) NOT NULL,
		description TEXT,
		
		-- Metrics
		distance DECIMAL(10, 2) NOT NULL,
		duration INTEGER NOT NULL,
		estimated_cost DECIMAL(10, 2),
		
		-- Comparison with original
		distance_difference DECIMAL(10, 2),
		duration_difference INTEGER,
		cost_difference DECIMAL(10, 2),
		
		-- Route data
		polyline TEXT NOT NULL,
		waypoints JSONB,
		
		-- Advantages/Disadvantages
		advantages TEXT[],
		disadvantages TEXT[],
		
		-- Ranking
		rank INTEGER,
		score DECIMAL(5, 2),
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Traffic Incidents (for dynamic re-routing)
	CREATE TABLE IF NOT EXISTS traffic_incidents (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		
		-- Location
		latitude DECIMAL(10, 8) NOT NULL,
		longitude DECIMAL(11, 8) NOT NULL,
		location_description TEXT,
		
		-- Incident details
		incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
			'accident', 'construction', 'road_closure', 'heavy_traffic', 
			'weather', 'event', 'other'
		)),
		severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
		
		-- Impact
		affected_routes UUID[],
		estimated_delay_minutes INTEGER,
		
		-- Status
		status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'expired')),
		
		-- Time
		start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		end_time TIMESTAMP,
		
		-- Source
		source VARCHAR(50),
		reported_by UUID REFERENCES users(id),
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Route Re-routing History
	CREATE TABLE IF NOT EXISTS route_rerouting_history (
		id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
		original_route_id UUID REFERENCES routes(id),
		new_route_id UUID REFERENCES routes(id),
		
		-- Reason for re-routing
		reason VARCHAR(50) NOT NULL CHECK (reason IN (
			'traffic', 'incident', 'driver_request', 'optimization', 
			'emergency', 'customer_request', 'other'
		)),
		reason_details TEXT,
		
		-- Related incident
		incident_id UUID REFERENCES traffic_incidents(id),
		
		-- Metrics comparison
		original_distance DECIMAL(10, 2),
		new_distance DECIMAL(10, 2),
		original_duration INTEGER,
		new_duration INTEGER,
		time_saved INTEGER,
		
		-- Decision
		decided_by UUID REFERENCES users(id),
		auto_rerouted BOOLEAN DEFAULT FALSE,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Route Optimization Indexes
	CREATE INDEX IF NOT EXISTS idx_route_waypoints_route ON route_waypoints(route_id, sequence_order);
	CREATE INDEX IF NOT EXISTS idx_route_optimizations_route ON route_optimizations(route_id);
	CREATE INDEX IF NOT EXISTS idx_route_optimizations_active ON route_optimizations(is_active) WHERE is_active = TRUE;
	CREATE INDEX IF NOT EXISTS idx_alternative_routes_original ON alternative_routes(original_route_id);
	CREATE INDEX IF NOT EXISTS idx_alternative_routes_rank ON alternative_routes(rank);
	CREATE INDEX IF NOT EXISTS idx_traffic_incidents_status ON traffic_incidents(status);
	CREATE INDEX IF NOT EXISTS idx_traffic_incidents_location ON traffic_incidents(latitude, longitude);
	CREATE INDEX IF NOT EXISTS idx_traffic_incidents_time ON traffic_incidents(start_time, end_time);
	CREATE INDEX IF NOT EXISTS idx_rerouting_history_trip ON route_rerouting_history(trip_id);

	-- Route Optimization Triggers
	DROP TRIGGER IF EXISTS trigger_update_route_waypoints_updated_at ON route_waypoints;
	CREATE TRIGGER trigger_update_route_waypoints_updated_at
		BEFORE UPDATE ON route_waypoints
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();

	DROP TRIGGER IF EXISTS trigger_update_traffic_incidents_updated_at ON traffic_incidents;
	CREATE TRIGGER trigger_update_traffic_incidents_updated_at
		BEFORE UPDATE ON traffic_incidents
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();

	-- Route Optimization Comments
	COMMENT ON TABLE route_waypoints IS 'Multi-stop waypoints for routes';
	COMMENT ON TABLE route_optimizations IS 'Route optimization results with different strategies';
	COMMENT ON TABLE alternative_routes IS 'Alternative route suggestions for comparison';
	COMMENT ON TABLE traffic_incidents IS 'Traffic incidents for dynamic re-routing';
	COMMENT ON TABLE route_rerouting_history IS 'History of route changes during trips';

	-- ============================================
	-- Migration 021: Enhanced POD with Full Sender and Driver Information
	-- ============================================
	
	-- Add sender (warehouse export staff) information fields
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_name VARCHAR(255);
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_position VARCHAR(255);
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_id_photo TEXT;
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS sender_signature TEXT;
	
	-- Add driver (receiving cargo) information fields
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS driver_id_photo TEXT;
	ALTER TABLE proof_of_delivery ADD COLUMN IF NOT EXISTS driver_signature TEXT;
	
	-- Update comments for new fields
	COMMENT ON COLUMN proof_of_delivery.sender_name IS 'Name of warehouse export staff who hands over cargo';
	COMMENT ON COLUMN proof_of_delivery.sender_position IS 'Position of warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.sender_id_photo IS 'ID photo of warehouse export staff';
	COMMENT ON COLUMN proof_of_delivery.sender_signature IS 'Digital signature from warehouse export staff at loading';
	COMMENT ON COLUMN proof_of_delivery.driver_id_photo IS 'Driver ID photo when receiving cargo';
	COMMENT ON COLUMN proof_of_delivery.driver_signature IS 'Driver signature when receiving cargo';

	-- ============================================
	-- Migration 017: Invoice OCR System
	-- ============================================
	
	-- Fuel invoices table
	CREATE TABLE IF NOT EXISTS fuel_invoices (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		fuel_record_id UUID REFERENCES fuel_records(id) ON DELETE CASCADE,
		trip_id UUID REFERENCES trips(id),
		
		-- Image storage
		image_url TEXT NOT NULL,
		image_s3_key TEXT,
		image_size INTEGER,
		
		-- OCR extracted data
		invoice_number VARCHAR(100),
		invoice_date DATE,
		tax_code VARCHAR(50),
		total_amount DECIMAL(12,2),
		fuel_quantity DECIMAL(10,2),
		unit_price DECIMAL(10,2),
		
		-- OCR metadata
		ocr_confidence DECIMAL(3,2),
		ocr_raw_text TEXT,
		ocr_processed_at TIMESTAMP,
		ocr_processing_time INTEGER,
		
		-- Verification
		is_verified BOOLEAN DEFAULT FALSE,
		verified_by UUID REFERENCES users(id),
		verified_at TIMESTAMP,
		verification_notes TEXT,
		
		-- Status workflow
		status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
			'pending', 'processing', 'extracted', 'verified', 'rejected', 'failed'
		)),
		
		-- Error handling
		error_message TEXT,
		retry_count INTEGER DEFAULT 0,
		
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_fuel_invoices_fuel_record ON fuel_invoices(fuel_record_id);
	CREATE INDEX IF NOT EXISTS idx_fuel_invoices_trip ON fuel_invoices(trip_id);
	CREATE INDEX IF NOT EXISTS idx_fuel_invoices_status ON fuel_invoices(status);
	CREATE INDEX IF NOT EXISTS idx_fuel_invoices_verified ON fuel_invoices(is_verified);
	CREATE INDEX IF NOT EXISTS idx_fuel_invoices_created ON fuel_invoices(created_at DESC);

	-- Invoice verification history
	CREATE TABLE IF NOT EXISTS invoice_verification_history (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		invoice_id UUID NOT NULL REFERENCES fuel_invoices(id) ON DELETE CASCADE,
		user_id UUID NOT NULL REFERENCES users(id),
		action VARCHAR(20) NOT NULL CHECK (action IN ('verify', 'reject', 'edit')),
		field_name VARCHAR(50),
		old_value TEXT,
		new_value TEXT,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_invoice_history_invoice ON invoice_verification_history(invoice_id);
	CREATE INDEX IF NOT EXISTS idx_invoice_history_user ON invoice_verification_history(user_id);

	DROP TRIGGER IF EXISTS update_fuel_invoices_updated_at ON fuel_invoices;
	CREATE TRIGGER update_fuel_invoices_updated_at 
		BEFORE UPDATE ON fuel_invoices
		FOR EACH ROW 
		EXECUTE FUNCTION update_updated_at_column();

	COMMENT ON TABLE fuel_invoices IS 'Stores fuel invoice images and OCR extracted data';
	COMMENT ON COLUMN fuel_invoices.ocr_confidence IS 'OCR confidence score from 0.00 to 1.00';
	COMMENT ON TABLE invoice_verification_history IS 'Audit trail for invoice verification changes';

	-- ============================================
	-- Migration 020: Chat Templates System
	-- ============================================
	
	-- Drop old chat_templates if exists (from chat migration)
	DROP TABLE IF EXISTS chat_templates CASCADE;
	
	-- Create new chat_templates table with proper structure
	CREATE TABLE chat_templates (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name VARCHAR(100) NOT NULL,
		content TEXT NOT NULL,
		category VARCHAR(50) NOT NULL CHECK (category IN ('confirmation', 'incident', 'request', 'notification', 'safety', 'delivery', 'general')),
		variables JSONB DEFAULT '[]'::jsonb,
		created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		is_active BOOLEAN DEFAULT true,
		usage_count INTEGER DEFAULT 0,
		created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	
	-- Indexes for better query performance
	CREATE INDEX idx_chat_templates_category ON chat_templates(category);
	CREATE INDEX idx_chat_templates_created_by ON chat_templates(created_by);
	CREATE INDEX idx_chat_templates_is_active ON chat_templates(is_active);
	CREATE INDEX idx_chat_templates_usage_count ON chat_templates(usage_count DESC);
	CREATE INDEX idx_chat_templates_name ON chat_templates(name);
	
	-- Full-text search index for name and content
	CREATE INDEX idx_chat_templates_search ON chat_templates USING gin(to_tsvector('english', name || ' ' || content));
	
	-- Trigger for updated_at
	DROP TRIGGER IF EXISTS update_chat_templates_updated_at ON chat_templates;
	CREATE TRIGGER update_chat_templates_updated_at 
		BEFORE UPDATE ON chat_templates
		FOR EACH ROW 
		EXECUTE FUNCTION update_updated_at_column();
	
	-- Comments
	COMMENT ON TABLE chat_templates IS 'Chat message templates for quick replies';
	COMMENT ON COLUMN chat_templates.name IS 'Template name/title';
	COMMENT ON COLUMN chat_templates.content IS 'Template content with optional variables like {time}, {location}';
	COMMENT ON COLUMN chat_templates.category IS 'Template category: confirmation, incident, request, notification, safety, delivery, general';
	COMMENT ON COLUMN chat_templates.variables IS 'Array of variable names extracted from content';
	COMMENT ON COLUMN chat_templates.created_by IS 'User who created this template (usually manager/admin)';
	COMMENT ON COLUMN chat_templates.is_active IS 'Whether template is active and visible';
	COMMENT ON COLUMN chat_templates.usage_count IS 'Number of times this template has been used';
	
	-- Insert default templates (only if admin user exists)
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Đã nhận thông tin',
		'Đã nhận thông tin của bạn. Chúng tôi sẽ xử lý ngay.',
		'confirmation',
		'[]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Hỗ trợ đang đến',
		'Xe cứu hộ đang trên đường đến vị trí của bạn. Dự kiến {time} phút nữa sẽ đến.',
		'incident',
		'["time"]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Cần thêm thông tin',
		'Vui lòng cung cấp thêm thông tin về: {details}',
		'request',
		'["details"]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Chờ phê duyệt',
		'Yêu cầu từ chối chuyến hàng của bạn đang chờ phê duyệt từ quản lý.',
		'notification',
		'[]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Đã giải quyết',
		'Sự cố đã được giải quyết. Bạn có thể tiếp tục hành trình. Chúc bạn lái xe an toàn!',
		'incident',
		'[]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Nhắc nhở an toàn',
		'Vui lòng lái xe cẩn thận và tuân thủ luật giao thông. Hãy nghỉ ngơi nếu cảm thấy mệt.',
		'safety',
		'[]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Xác nhận giao hàng',
		'Đã nhận xác nhận giao hàng thành công tại {location}. Cảm ơn bạn!',
		'delivery',
		'["location"]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Đang xử lý yêu cầu',
		'Yêu cầu của bạn đang được xử lý. Chúng tôi sẽ phản hồi trong vòng {time} phút.',
		'notification',
		'["time"]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Thay đổi lịch trình',
		'Lịch trình chuyến hàng đã được thay đổi. Thời gian mới: {new_time}. Vui lòng xác nhận.',
		'notification',
		'["new_time"]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	
	INSERT INTO chat_templates (name, content, category, variables, created_by, is_active, usage_count)
	SELECT 
		'Hoàn thành xuất sắc',
		'Chúc mừng! Bạn đã hoàn thành chuyến hàng xuất sắc. Cảm ơn sự cống hiến của bạn!',
		'general',
		'[]'::jsonb,
		id,
		true,
		0
	FROM users WHERE role = 'admin' LIMIT 1
	ON CONFLICT DO NOTHING;
	`

	_, err := db.Exec(migrationSQL)
	return err
}

