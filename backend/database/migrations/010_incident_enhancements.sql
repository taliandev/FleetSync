-- Migration 010: Incident Management Enhancements
-- Add SLA tracking, action log, resource dispatch, communication log

-- ============================================
-- 1. Enhance incidents table with SLA and impact tracking
-- ============================================

ALTER TABLE incidents ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id);
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledged_by UUID REFERENCES users(id);
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS in_progress_at TIMESTAMP;

-- SLA tracking
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledge_deadline TIMESTAMP;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS resolve_deadline TIMESTAMP;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS acknowledge_sla_met BOOLEAN;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS resolve_sla_met BOOLEAN;

-- Impact assessment
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS estimated_delay_minutes INT;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS actual_delay_minutes INT;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS cost_impact DECIMAL(10,2);
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS customer_notified BOOLEAN DEFAULT FALSE;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS insurance_claimed BOOLEAN DEFAULT FALSE;

-- Escalation tracking
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated BOOLEAN DEFAULT FALSE;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMP;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS escalated_to UUID REFERENCES users(id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_incidents_assigned_to ON incidents(assigned_to);
CREATE INDEX IF NOT EXISTS idx_incidents_acknowledged_at ON incidents(acknowledged_at);
CREATE INDEX IF NOT EXISTS idx_incidents_severity_status ON incidents(severity, status);
CREATE INDEX IF NOT EXISTS idx_incidents_escalated ON incidents(escalated) WHERE escalated = TRUE;

-- ============================================
-- 2. Incident Action Log
-- ============================================

CREATE TABLE IF NOT EXISTS incident_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL, -- 'status_change', 'comment', 'assignment', 'escalation', 'resource_dispatch', 'acknowledgement'
    action_by UUID NOT NULL REFERENCES users(id),
    description TEXT NOT NULL,
    metadata JSONB, -- Additional data like old_value, new_value, etc.
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_incident_actions_incident ON incident_actions(incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incident_actions_type ON incident_actions(action_type);

-- ============================================
-- 3. Resource Dispatch
-- ============================================

CREATE TABLE IF NOT EXISTS incident_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    resource_type VARCHAR(50) NOT NULL, -- 'tow_truck', 'replacement_vehicle', 'mechanic', 'medical', 'police', 'other'
    resource_name VARCHAR(255), -- Name/ID of the resource
    provider VARCHAR(255), -- Company/provider name
    contact_phone VARCHAR(20),
    dispatched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    arrived_at TIMESTAMP,
    completed_at TIMESTAMP,
    estimated_cost DECIMAL(10,2),
    actual_cost DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'dispatched', -- 'dispatched', 'en_route', 'arrived', 'completed', 'cancelled'
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_incident_resources_incident ON incident_resources(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_resources_status ON incident_resources(status);

-- ============================================
-- 4. Communication Log
-- ============================================

CREATE TABLE IF NOT EXISTS incident_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    communication_type VARCHAR(50) NOT NULL, -- 'call', 'sms', 'email', 'chat', 'internal_note'
    direction VARCHAR(20) NOT NULL, -- 'inbound', 'outbound'
    from_user_id UUID REFERENCES users(id),
    to_user_id UUID REFERENCES users(id),
    from_external VARCHAR(255), -- External phone/email if not a user
    to_external VARCHAR(255),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    duration_seconds INT, -- For calls
    attachments JSONB, -- Array of attachment URLs
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_incident_comms_incident ON incident_communications(incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incident_comms_type ON incident_communications(communication_type);

-- ============================================
-- 5. SLA Configuration Table
-- ============================================

CREATE TABLE IF NOT EXISTS incident_sla_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    severity VARCHAR(20) NOT NULL UNIQUE, -- 'low', 'medium', 'high', 'critical'
    acknowledge_minutes INT NOT NULL, -- Time to acknowledge
    resolve_minutes INT NOT NULL, -- Time to resolve
    escalate_after_minutes INT, -- Auto-escalate if not acknowledged
    notify_roles JSONB, -- Array of roles to notify ['manager', 'admin']
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default SLA configurations
INSERT INTO incident_sla_config (severity, acknowledge_minutes, resolve_minutes, escalate_after_minutes, notify_roles)
VALUES 
    ('critical', 5, 120, 5, '["manager", "admin"]'::jsonb),
    ('high', 15, 240, 15, '["manager"]'::jsonb),
    ('medium', 30, 480, 30, '["manager"]'::jsonb),
    ('low', 60, 1440, NULL, '["manager"]'::jsonb)
ON CONFLICT (severity) DO NOTHING;

-- ============================================
-- 6. Incident Escalation Log
-- ============================================

CREATE TABLE IF NOT EXISTS incident_escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    escalation_level INT NOT NULL, -- 1, 2, 3 (higher = more senior)
    escalated_from UUID REFERENCES users(id),
    escalated_to UUID NOT NULL REFERENCES users(id),
    reason TEXT NOT NULL,
    auto_escalated BOOLEAN DEFAULT FALSE,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_incident_escalations_incident ON incident_escalations(incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incident_escalations_to ON incident_escalations(escalated_to, acknowledged);

-- ============================================
-- 7. Update existing status constraint
-- ============================================

ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_status_check;
ALTER TABLE incidents ADD CONSTRAINT incidents_status_check 
CHECK (status IN ('reported', 'acknowledged', 'in_progress', 'resolved', 'closed'));

-- ============================================
-- 8. Functions for automatic SLA calculation
-- ============================================

-- Function to calculate SLA deadlines when incident is created
CREATE OR REPLACE FUNCTION set_incident_sla_deadlines()
RETURNS TRIGGER AS $$
DECLARE
    sla_config RECORD;
BEGIN
    -- Get SLA config for this severity
    SELECT acknowledge_minutes, resolve_minutes 
    INTO sla_config
    FROM incident_sla_config 
    WHERE severity = NEW.severity;
    
    IF FOUND THEN
        NEW.acknowledge_deadline := NEW.created_at + (sla_config.acknowledge_minutes || ' minutes')::INTERVAL;
        NEW.resolve_deadline := NEW.created_at + (sla_config.resolve_minutes || ' minutes')::INTERVAL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to set SLA deadlines on insert
DROP TRIGGER IF EXISTS trigger_set_incident_sla ON incidents;
CREATE TRIGGER trigger_set_incident_sla
    BEFORE INSERT ON incidents
    FOR EACH ROW
    EXECUTE FUNCTION set_incident_sla_deadlines();

-- Function to check SLA compliance when status changes
CREATE OR REPLACE FUNCTION check_incident_sla_compliance()
RETURNS TRIGGER AS $$
BEGIN
    -- Check acknowledge SLA when status changes to acknowledged
    IF NEW.status = 'acknowledged' AND OLD.status = 'reported' THEN
        NEW.acknowledged_at := CURRENT_TIMESTAMP;
        NEW.acknowledge_sla_met := (CURRENT_TIMESTAMP <= NEW.acknowledge_deadline);
    END IF;
    
    -- Check resolve SLA when status changes to resolved
    IF NEW.status = 'resolved' AND OLD.status != 'resolved' THEN
        NEW.resolved_at := CURRENT_TIMESTAMP;
        NEW.resolve_sla_met := (CURRENT_TIMESTAMP <= NEW.resolve_deadline);
    END IF;
    
    -- Set in_progress timestamp
    IF NEW.status = 'in_progress' AND OLD.status != 'in_progress' THEN
        NEW.in_progress_at := CURRENT_TIMESTAMP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to check SLA compliance on update
DROP TRIGGER IF EXISTS trigger_check_incident_sla ON incidents;
CREATE TRIGGER trigger_check_incident_sla
    BEFORE UPDATE ON incidents
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION check_incident_sla_compliance();

-- ============================================
-- 9. Function to auto-log status changes
-- ============================================

CREATE OR REPLACE FUNCTION log_incident_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO incident_actions (incident_id, action_type, action_by, description, metadata)
        VALUES (
            NEW.id,
            'status_change',
            COALESCE(NEW.resolved_by, NEW.acknowledged_by, NEW.driver_id),
            'Status changed from ' || OLD.status || ' to ' || NEW.status,
            jsonb_build_object(
                'old_status', OLD.status,
                'new_status', NEW.status,
                'timestamp', CURRENT_TIMESTAMP
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-log status changes
DROP TRIGGER IF EXISTS trigger_log_incident_status_change ON incidents;
CREATE TRIGGER trigger_log_incident_status_change
    AFTER UPDATE ON incidents
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION log_incident_status_change();

-- ============================================
-- 10. View for incident analytics
-- ============================================

CREATE OR REPLACE VIEW incident_analytics AS
SELECT 
    i.id,
    i.incident_code,
    i.incident_type,
    i.severity,
    i.status,
    i.created_at,
    i.acknowledged_at,
    i.in_progress_at,
    i.resolved_at,
    
    -- Time metrics (in minutes)
    EXTRACT(EPOCH FROM (i.acknowledged_at - i.created_at))/60 AS acknowledge_time_minutes,
    EXTRACT(EPOCH FROM (i.resolved_at - i.created_at))/60 AS total_resolution_time_minutes,
    EXTRACT(EPOCH FROM (i.resolved_at - i.in_progress_at))/60 AS active_work_time_minutes,
    
    -- SLA compliance
    i.acknowledge_sla_met,
    i.resolve_sla_met,
    
    -- Impact
    i.estimated_delay_minutes,
    i.actual_delay_minutes,
    i.cost_impact,
    
    -- Escalation
    i.escalated,
    i.escalated_at,
    
    -- Related entities
    i.trip_id,
    i.driver_id,
    i.assigned_to,
    
    -- Counts
    (SELECT COUNT(*) FROM incident_actions WHERE incident_id = i.id) AS action_count,
    (SELECT COUNT(*) FROM incident_resources WHERE incident_id = i.id) AS resource_count,
    (SELECT COUNT(*) FROM incident_communications WHERE incident_id = i.id) AS communication_count
    
FROM incidents i;

-- ============================================
-- 11. Comments
-- ============================================

COMMENT ON TABLE incident_actions IS 'Log of all actions taken on incidents';
COMMENT ON TABLE incident_resources IS 'Resources dispatched to handle incidents (tow trucks, mechanics, etc.)';
COMMENT ON TABLE incident_communications IS 'Communication log for incidents (calls, SMS, emails)';
COMMENT ON TABLE incident_sla_config IS 'SLA configuration by severity level';
COMMENT ON TABLE incident_escalations IS 'Escalation history for incidents';

COMMENT ON COLUMN incidents.acknowledge_deadline IS 'Deadline to acknowledge incident based on SLA';
COMMENT ON COLUMN incidents.resolve_deadline IS 'Deadline to resolve incident based on SLA';
COMMENT ON COLUMN incidents.acknowledge_sla_met IS 'Whether incident was acknowledged within SLA';
COMMENT ON COLUMN incidents.resolve_sla_met IS 'Whether incident was resolved within SLA';

