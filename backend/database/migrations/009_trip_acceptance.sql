-- Migration 009: Trip Acceptance Flow
-- Add pending_acceptance status and rejection tracking

-- Drop existing constraint
ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_status_check;

-- Add new constraint with pending_acceptance, pending_rejection and rejected
ALTER TABLE trips ADD CONSTRAINT trips_status_check 
CHECK (status IN ('pending_acceptance', 'assigned', 'in_progress', 'completed', 'cancelled', 'pending_rejection', 'rejected'));

-- Add new columns for acceptance/rejection tracking
ALTER TABLE trips ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rejection_category VARCHAR(50);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rejection_requested_at TIMESTAMP;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rejection_approved_by UUID REFERENCES users(id);

-- Create index for pending trips
CREATE INDEX IF NOT EXISTS idx_trips_pending ON trips(status) WHERE status = 'pending_acceptance';

-- Update existing 'assigned' trips to 'pending_acceptance' if they haven't started
UPDATE trips 
SET status = 'pending_acceptance' 
WHERE status = 'assigned' 
AND actual_start_time IS NULL;

