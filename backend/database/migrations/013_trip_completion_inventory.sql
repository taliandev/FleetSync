-- Migration 013: Trip Completion Inventory Transfer
-- Auto-transfer inventory when trip is completed

-- Function: Transfer inventory when trip completes
CREATE OR REPLACE FUNCTION transfer_trip_inventory(p_trip_id UUID)
RETURNS VOID AS $$
DECLARE
    v_origin_warehouse_id UUID;
    v_destination_warehouse_id UUID;
    v_trip_code VARCHAR;
    v_driver_id UUID;
    cargo_record RECORD;
    v_cargo_count INTEGER;
BEGIN
    -- Get trip info
    SELECT origin_warehouse_id, destination_warehouse_id, trip_code, driver_id
    INTO v_origin_warehouse_id, v_destination_warehouse_id, v_trip_code, v_driver_id
    FROM trips WHERE id = p_trip_id;

    -- Check if trip has cargo
    SELECT COUNT(*) INTO v_cargo_count
    FROM trip_cargo
    WHERE trip_id = p_trip_id AND status != 'cancelled';

    -- If no cargo, skip inventory transfer
    IF v_cargo_count = 0 THEN
        RETURN;
    END IF;

    -- Loop through all cargo items
    FOR cargo_record IN 
        SELECT id, product_id, quantity, unit
        FROM trip_cargo
        WHERE trip_id = p_trip_id AND status != 'cancelled'
    LOOP
        -- Reduce from origin warehouse
        UPDATE inventory_items
        SET quantity = quantity - cargo_record.quantity::INTEGER,
            updated_at = CURRENT_TIMESTAMP
        WHERE warehouse_id = v_origin_warehouse_id 
          AND product_id = cargo_record.product_id;

        -- If inventory item doesn't exist at origin, log warning but continue
        IF NOT FOUND THEN
            RAISE WARNING 'Inventory item not found at origin warehouse for product %', cargo_record.product_id;
        END IF;

        -- Add to destination warehouse (create if not exists)
        INSERT INTO inventory_items (warehouse_id, product_id, quantity)
        VALUES (v_destination_warehouse_id, cargo_record.product_id, cargo_record.quantity::INTEGER)
        ON CONFLICT (warehouse_id, product_id) 
        DO UPDATE SET 
            quantity = inventory_items.quantity + EXCLUDED.quantity,
            updated_at = CURRENT_TIMESTAMP;

        -- Record stock movement OUT from origin
        INSERT INTO stock_movements (
            warehouse_id, product_id, movement_type, quantity,
            from_warehouse_id, to_warehouse_id, trip_id,
            reference_number, reason, created_by
        ) VALUES (
            v_origin_warehouse_id, cargo_record.product_id, 'out', cargo_record.quantity::INTEGER,
            v_origin_warehouse_id, v_destination_warehouse_id, p_trip_id,
            v_trip_code, 'Trip delivery', v_driver_id
        );

        -- Record stock movement IN to destination
        INSERT INTO stock_movements (
            warehouse_id, product_id, movement_type, quantity,
            from_warehouse_id, to_warehouse_id, trip_id,
            reference_number, reason, created_by
        ) VALUES (
            v_destination_warehouse_id, cargo_record.product_id, 'in', cargo_record.quantity::INTEGER,
            v_origin_warehouse_id, v_destination_warehouse_id, p_trip_id,
            v_trip_code, 'Trip delivery', v_driver_id
        );

        -- Update cargo status to delivered
        UPDATE trip_cargo
        SET status = 'delivered',
            delivered_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = cargo_record.id;
    END LOOP;

    RAISE NOTICE 'Inventory transferred successfully for trip %', p_trip_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger function: Auto transfer inventory when trip completed
CREATE OR REPLACE FUNCTION trigger_trip_completion()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process when status changes to 'completed'
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        -- Call inventory transfer function
        PERFORM transfer_trip_inventory(NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trip_completion_inventory_transfer ON trips;

-- Create trigger
CREATE TRIGGER trip_completion_inventory_transfer
AFTER UPDATE OF status ON trips
FOR EACH ROW
WHEN (NEW.status = 'completed')
EXECUTE FUNCTION trigger_trip_completion();

-- Add comment
COMMENT ON FUNCTION transfer_trip_inventory IS 'Transfers inventory from origin to destination warehouse when trip is completed';
COMMENT ON FUNCTION trigger_trip_completion IS 'Trigger function that calls transfer_trip_inventory when trip status changes to completed';
