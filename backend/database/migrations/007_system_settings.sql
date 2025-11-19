-- System Settings Table
CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(255) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(50) NOT NULL, -- string, boolean, number, json
    category VARCHAR(100) NOT NULL, -- general, notifications, security, integrations, backup
    description TEXT,
    updated_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, category, description) VALUES
-- General Settings
('company_name', 'Fleet Management System', 'string', 'general', 'Company name'),
('system_email', 'admin@fleetmanagement.com', 'string', 'general', 'System email address'),
('timezone', 'Asia/Ho_Chi_Minh', 'string', 'general', 'System timezone'),
('language', 'vi', 'string', 'general', 'Default language'),

-- Notification Settings
('email_notifications', 'true', 'boolean', 'notifications', 'Enable email notifications'),
('push_notifications', 'true', 'boolean', 'notifications', 'Enable push notifications'),
('sms_notifications', 'false', 'boolean', 'notifications', 'Enable SMS notifications'),
('low_fuel_alerts', 'true', 'boolean', 'notifications', 'Alert when fuel is low'),
('incident_alerts', 'true', 'boolean', 'notifications', 'Alert for incidents'),

-- Security Settings
('two_factor_auth', 'false', 'boolean', 'security', 'Enable 2FA'),
('session_timeout', '30', 'number', 'security', 'Session timeout in minutes'),
('password_min_length', '8', 'number', 'security', 'Minimum password length'),
('max_login_attempts', '5', 'number', 'security', 'Maximum login attempts'),

-- Integration Settings
('google_maps_api_key', '', 'string', 'integrations', 'Google Maps API key'),
('sms_gateway_enabled', 'false', 'boolean', 'integrations', 'SMS gateway enabled'),
('email_service_enabled', 'true', 'boolean', 'integrations', 'Email service enabled'),
('payment_gateway_enabled', 'false', 'boolean', 'integrations', 'Payment gateway enabled'),

-- Backup Settings
('auto_backup_enabled', 'true', 'boolean', 'backup', 'Enable automatic backup'),
('backup_frequency', 'daily', 'string', 'backup', 'Backup frequency: daily, weekly, monthly'),
('backup_time', '02:00', 'string', 'backup', 'Backup time (HH:MM)'),
('backup_retention_days', '30', 'number', 'backup', 'Number of days to retain backups')
ON CONFLICT (setting_key) DO NOTHING;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_settings_category ON system_settings(category);
CREATE INDEX IF NOT EXISTS idx_settings_key ON system_settings(setting_key);
