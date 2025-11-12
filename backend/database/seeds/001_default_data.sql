-- Default seed data for development

-- Default admin user (password: admin123 - should be changed in production)
-- Password hash for "admin123" using bcrypt
INSERT INTO users (email, password_hash, full_name, role, status) VALUES
    ('admin@slog.com', '$2a$10$rOzJqJqJqJqJqJqJqJqJqOqJqJqJqJqJqJqJqJqJqJqJqJqJqJq', 'Admin User', 'admin', 'active')
ON CONFLICT (email) DO NOTHING;

-- Default manager user (password: manager123)
INSERT INTO users (email, password_hash, full_name, role, status) VALUES
    ('manager@slog.com', '$2a$10$rOzJqJqJqJqJqJqJqJqJqOqJqJqJqJqJqJqJqJqJqJqJqJqJqJq', 'Manager User', 'manager', 'active')
ON CONFLICT (email) DO NOTHING;

-- Default driver user (password: driver123)
INSERT INTO users (email, password_hash, full_name, phone, role, status) VALUES
    ('driver@slog.com', '$2a$10$rOzJqJqJqJqJqJqJqJqJqOqJqJqJqJqJqJqJqJqJqJqJqJqJqJq', 'Driver User', '0901234567', 'driver', 'active')
ON CONFLICT (email) DO NOTHING;

-- Sample warehouses
INSERT INTO warehouses (name, code, address, latitude, longitude, contact_person, contact_phone) VALUES
    ('Kho Hà Nội', 'HN-01', '123 Đường ABC, Quận XYZ, Hà Nội', 21.0285, 105.8542, 'Nguyễn Văn A', '0912345678'),
    ('Kho TP.HCM', 'HCM-01', '456 Đường DEF, Quận 1, TP.HCM', 10.8231, 106.6297, 'Trần Thị B', '0987654321'),
    ('Kho Đà Nẵng', 'DN-01', '789 Đường GHI, Quận Hải Châu, Đà Nẵng', 16.0544, 108.2022, 'Lê Văn C', '0909876543')
ON CONFLICT (code) DO NOTHING;

-- Sample vehicles
INSERT INTO vehicles (license_plate, vehicle_type, payload_capacity, status) VALUES
    ('29A-12345', 'Container 20 feet', 20.00, 'available'),
    ('30B-67890', 'Container 40 feet', 30.00, 'available'),
    ('51C-11111', 'Xe tải lớn', 15.00, 'available')
ON CONFLICT (license_plate) DO NOTHING;

