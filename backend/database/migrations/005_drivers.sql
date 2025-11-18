-- Create drivers table
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    license_type VARCHAR(10) NOT NULL, -- B1, B2, C, D, E, etc.
    status VARCHAR(20) NOT NULL DEFAULT 'available', -- available, assigned, on_leave, inactive
    date_of_birth DATE,
    address TEXT,
    emergency_contact VARCHAR(20),
    hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create vehicle_drivers junction table (for 2 drivers per vehicle)
CREATE TABLE IF NOT EXISTS vehicle_drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL, -- primary, secondary
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(vehicle_id, driver_id),
    UNIQUE(vehicle_id, role) -- Each vehicle can only have one primary and one secondary
);

-- Add indexes
CREATE INDEX idx_drivers_status ON drivers(status);
CREATE INDEX idx_drivers_phone ON drivers(phone);
CREATE INDEX idx_vehicle_drivers_vehicle ON vehicle_drivers(vehicle_id);
CREATE INDEX idx_vehicle_drivers_driver ON vehicle_drivers(driver_id);



-- Insert sample drivers
INSERT INTO drivers (full_name, phone, license_number, license_type, status, date_of_birth, address, emergency_contact) VALUES
('Nguyễn Văn An', '0901234567', 'DL001234', 'C', 'available', '1985-03-15', 'Hà Nội', '0912345678'),
('Trần Văn Bình', '0902345678', 'DL002345', 'C', 'available', '1987-05-20', 'Hà Nội', '0923456789'),
('Lê Văn Cường', '0903456789', 'DL003456', 'D', 'available', '1990-07-10', 'Hải Phòng', '0934567890'),
('Phạm Văn Dũng', '0904567890', 'DL004567', 'C', 'available', '1988-09-25', 'Đà Nẵng', '0945678901'),
('Hoàng Văn Em', '0905678901', 'DL005678', 'E', 'available', '1986-11-30', 'TP.HCM', '0956789012'),
('Vũ Văn Phúc', '0906789012', 'DL006789', 'C', 'available', '1992-01-18', 'Hà Nội', '0967890123');
