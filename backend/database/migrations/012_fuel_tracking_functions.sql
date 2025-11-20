-- Migration 012: Fuel Tracking Functions and Triggers
-- Create functions and triggers for automatic fuel calculations

-- ============================================
-- 1. Function to auto-calculate fuel metrics
-- ============================================

CREATE OR REPLACE FUNCTION calculate_trip_fuel_metrics()
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate fuel consumed
    IF NEW.fuel_start IS NOT NULL AND NEW.fuel_end IS NOT NULL THEN
        NEW.fuel_consumed := (NEW.fuel_start + COALESCE(NEW.total_refueled, 0)) - NEW.fuel_end;
    END IF;
    
    -- Calculate distance from odometer if available
    IF NEW.fuel_start_odometer IS NOT NULL AND NEW.fuel_end_odometer IS NOT NULL THEN
        NEW.distance_traveled := NEW.fuel_end_odometer - NEW.fuel_start_odometer;
    END IF;
    
    -- Calculate fuel efficiency
    IF NEW.fuel_consumed > 0 AND NEW.distance_traveled > 0 THEN
        NEW.fuel_efficiency := NEW.distance_traveled / NEW.fuel_consumed;
    END IF;
    
    -- Calculate cost per km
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

-- ============================================
-- 2. Function to detect fuel anomalies
-- ============================================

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

-- ============================================
-- 3. Add trigger for updated_at
-- ============================================

DROP TRIGGER IF EXISTS update_trip_fuel_summary_updated_at ON trip_fuel_summary;
CREATE TRIGGER update_trip_fuel_summary_updated_at 
    BEFORE UPDATE ON trip_fuel_summary
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 4. Comments
-- ============================================

COMMENT ON TABLE trip_fuel_summary IS 'Summary of fuel usage for each trip';
COMMENT ON COLUMN trip_fuel_summary.fuel_consumed IS 'Calculated as (fuel_start + total_refueled) - fuel_end';
COMMENT ON COLUMN trip_fuel_summary.fuel_efficiency IS 'Kilometers per liter';
COMMENT ON COLUMN trip_fuel_summary.anomaly_detected IS 'Auto-detected anomalies in fuel usage';

COMMENT ON COLUMN fuel_records.record_type IS 'start: trip start fuel, end: trip end fuel, refuel: refueling during trip, consumption: calculated consumption';
