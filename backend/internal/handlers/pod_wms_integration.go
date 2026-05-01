package handlers

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// UpdateInventoryOnLoadingTx - Update inventory using existing transaction
// ADDS TO IN-TRANSIT WAREHOUSE: Tracks goods during transport
func UpdateInventoryOnLoadingTx(tx *sql.Tx, tripID uuid.UUID, userID uuid.UUID) error {
	fmt.Printf("   [WMS] Starting inventory update for trip: %s\n", tripID)

	// Get trip info and company ID for virtual warehouses
	var companyID, originWarehouseID uuid.UUID
	err := tx.QueryRow(`
		SELECT company_id, origin_warehouse_id FROM trips WHERE id = $1
	`, tripID).Scan(&companyID, &originWarehouseID)
	if err != nil {
		return fmt.Errorf("failed to get trip info: %w", err)
	}

	// Get IN-TRANSIT virtual warehouse for this company
	var inTransitWarehouseID uuid.UUID
	err = tx.QueryRow(`
		SELECT id FROM warehouses 
		WHERE company_id = $1 AND warehouse_type = 'in_transit'
	`, companyID).Scan(&inTransitWarehouseID)
	if err != nil {
		return fmt.Errorf("IN-TRANSIT warehouse not found for company: %w", err)
	}

	fmt.Printf("   [WMS] IN-TRANSIT warehouse: %s\n", inTransitWarehouseID)

	// Get trip cargo items
	fmt.Printf("   [WMS] Querying trip cargo items...\n")
	rows, err := tx.Query(`
		SELECT tc.product_id, tc.quantity
		FROM trip_cargo tc
		WHERE tc.trip_id = $1 AND tc.status = 'planned'
	`, tripID)
	if err != nil {
		fmt.Printf("   [WMS] ❌ Failed to query trip cargo: %v\n", err)
		return fmt.Errorf("failed to get trip cargo: %w", err)
	}
	defer rows.Close()

	hasCargoItems := false
	itemCount := 0
	for rows.Next() {
		hasCargoItems = true
		itemCount++
		var productID uuid.UUID
		var quantity float64

		if err := rows.Scan(&productID, &quantity); err != nil {
			fmt.Printf("   [WMS] ⚠️  Failed to scan cargo item %d: %v\n", itemCount, err)
			continue
		}

		fmt.Printf("   [WMS] Processing item %d: product=%s, qty=%.2f\n", 
			itemCount, productID, quantity)

		// STEP 1: Reduce from origin warehouse (actual stock reduction)
		fmt.Printf("   [WMS] Reducing %.0f units from origin warehouse\n", quantity)
		result, err := tx.Exec(`
			UPDATE inventory_items
			SET quantity = quantity - $1,
			    reserved_quantity = GREATEST(0, reserved_quantity - $1),
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, int(quantity), originWarehouseID, productID)

		if err != nil {
			fmt.Printf("   [WMS] ❌ Failed to reduce origin inventory: %v\n", err)
			return fmt.Errorf("failed to reduce origin inventory: %w", err)
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			return fmt.Errorf("product %s not found in origin warehouse", productID)
		}

		// Log origin OUT movement
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				trip_id, reason, created_by
			) VALUES ($1, $2, 'out', $3, $4, 'Loaded onto vehicle', $5)
		`, originWarehouseID, productID, int(quantity), tripID, userID)
		if err != nil {
			return fmt.Errorf("failed to log origin movement: %w", err)
		}

		// STEP 2: Add to IN-TRANSIT warehouse (track goods during transport)
		fmt.Printf("   [WMS] Adding %.0f units to IN-TRANSIT warehouse\n", quantity)
		_, err = tx.Exec(`
			INSERT INTO inventory_items (warehouse_id, product_id, quantity)
			VALUES ($1, $2, $3)
			ON CONFLICT (warehouse_id, product_id)
			DO UPDATE SET 
				quantity = inventory_items.quantity + $3,
				updated_at = CURRENT_TIMESTAMP
		`, inTransitWarehouseID, productID, int(quantity))
		if err != nil {
			return fmt.Errorf("failed to add to IN-TRANSIT: %w", err)
		}

		// Log IN-TRANSIT IN movement
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				from_warehouse_id, trip_id, reason, created_by
			) VALUES ($1, $2, 'in', $3, $4, $5, 'Goods in transit', $6)
		`, inTransitWarehouseID, productID, int(quantity), originWarehouseID, tripID, userID)
		if err != nil {
			return fmt.Errorf("failed to log IN-TRANSIT movement: %w", err)
		}

		// STEP 3: Update trip cargo status and set loaded_quantity
		fmt.Printf("   [WMS] Updating cargo status to 'loaded'...\n")
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET status = 'loaded', 
			    loaded_quantity = $1,
			    loaded_at = $2,
			    updated_at = CURRENT_TIMESTAMP
			WHERE trip_id = $3 AND product_id = $4
		`, int(quantity), time.Now(), tripID, productID)

		if err != nil {
			fmt.Printf("   [WMS] ❌ Failed to update cargo status: %v\n", err)
			return fmt.Errorf("failed to update cargo status: %w", err)
		}
		fmt.Printf("   [WMS] ✅ Cargo status updated to 'loaded'\n")
	}

	// If no cargo items, just return without error
	if !hasCargoItems {
		fmt.Printf("   [WMS] ℹ️  No cargo items found for trip %s, skipping inventory update\n", tripID)
	} else {
		fmt.Printf("   [WMS] ✅ Successfully processed %d cargo items\n", itemCount)
	}

	return nil
}

// UpdateInventoryOnLoading - Wrapper for backward compatibility
func UpdateInventoryOnLoading(db *sql.DB, tripID uuid.UUID, userID uuid.UUID) error {
	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("failed to start transaction: %w", err)
	}
	defer tx.Rollback()

	if err := UpdateInventoryOnLoadingTx(tx, tripID, userID); err != nil {
		return err
	}

	return tx.Commit()
}

// UpdateInventoryOnDelivery - Automatically update inventory when delivery POD is created
// SUPPORTS PARTIAL DELIVERY: handles delivered, damaged, and lost quantities
// PREVENTS GHOST INVENTORY: properly clears IN-TRANSIT warehouse
func UpdateInventoryOnDelivery(db *sql.DB, tripID uuid.UUID, userID uuid.UUID) error {
	fmt.Printf("[UpdateInventoryOnDelivery] Starting for trip: %s\n", tripID)
	
	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("failed to start transaction: %w", err)
	}
	defer tx.Rollback()

	// Get trip info and company ID for virtual warehouses
	var companyID, originWarehouseID, destWarehouseID uuid.UUID
	err = tx.QueryRow(`
		SELECT company_id, origin_warehouse_id, destination_warehouse_id
		FROM trips WHERE id = $1
	`, tripID).Scan(&companyID, &originWarehouseID, &destWarehouseID)
	if err != nil {
		return fmt.Errorf("failed to get trip info: %w", err)
	}

	// Get virtual warehouse IDs for this company
	var inTransitWarehouseID, quarantineWarehouseID uuid.UUID
	err = tx.QueryRow(`
		SELECT id FROM warehouses 
		WHERE company_id = $1 AND warehouse_type = 'in_transit'
	`, companyID).Scan(&inTransitWarehouseID)
	if err != nil {
		return fmt.Errorf("IN-TRANSIT warehouse not found for company: %w", err)
	}

	err = tx.QueryRow(`
		SELECT id FROM warehouses 
		WHERE company_id = $1 AND warehouse_type = 'quarantine'
	`, companyID).Scan(&quarantineWarehouseID)
	if err != nil {
		return fmt.Errorf("QUARANTINE warehouse not found for company: %w", err)
	}

	fmt.Printf("[UpdateInventoryOnDelivery] Virtual warehouses - IN-TRANSIT: %s, QUARANTINE: %s\n", 
		inTransitWarehouseID, quarantineWarehouseID)

	// Get trip cargo items with partial delivery data
	rows, err := tx.Query(`
		SELECT tc.product_id, tc.loaded_quantity, tc.delivered_quantity, 
		       tc.damaged_quantity, tc.lost_quantity
		FROM trip_cargo tc
		WHERE tc.trip_id = $1 AND tc.status = 'loaded'
	`, tripID)
	if err != nil {
		return fmt.Errorf("failed to get trip cargo: %w", err)
	}
	defer rows.Close()

	hasCargoItems := false
	for rows.Next() {
		hasCargoItems = true
		var productID uuid.UUID
		var loadedQty, deliveredQty, damagedQty, lostQty int

		if err := rows.Scan(&productID, &loadedQty, &deliveredQty, &damagedQty, &lostQty); err != nil {
			fmt.Printf("[UpdateInventoryOnDelivery] ERROR: Failed to scan cargo: %v\n", err)
			continue
		}

		fmt.Printf("[UpdateInventoryOnDelivery] Processing: product=%s, loaded=%d, delivered=%d, damaged=%d, lost=%d\n",
			productID, loadedQty, deliveredQty, damagedQty, lostQty)

		// CRITICAL: Validate math (loaded = delivered + damaged + lost)
		totalAccounted := deliveredQty + damagedQty + lostQty
		if totalAccounted != loadedQty {
			return fmt.Errorf("quantity mismatch for product %s: loaded=%d but delivered+damaged+lost=%d",
				productID, loadedQty, totalAccounted)
		}

		// STEP 1: Clear IN-TRANSIT warehouse (subtract loaded_quantity, not delivered)
		// This prevents "ghost inventory" from lost items
		fmt.Printf("[UpdateInventoryOnDelivery] Clearing %d from IN-TRANSIT\n", loadedQty)
		result, err := tx.Exec(`
			UPDATE inventory_items
			SET quantity = quantity - $1,
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, loadedQty, inTransitWarehouseID, productID)
		if err != nil {
			return fmt.Errorf("failed to clear IN-TRANSIT inventory: %w", err)
		}
		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			return fmt.Errorf("no IN-TRANSIT inventory found for product %s", productID)
		}

		// Log IN-TRANSIT OUT movement
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				trip_id, reason, created_by
			) VALUES ($1, $2, 'out', $3, $4, 'Cleared from IN-TRANSIT on delivery', $5)
		`, inTransitWarehouseID, productID, loadedQty, tripID, userID)
		if err != nil {
			return fmt.Errorf("failed to log IN-TRANSIT movement: %w", err)
		}

		// STEP 2: Add GOOD items to destination warehouse
		if deliveredQty > 0 {
			fmt.Printf("[UpdateInventoryOnDelivery] Adding %d good items to destination\n", deliveredQty)
			_, err = tx.Exec(`
				INSERT INTO inventory_items (warehouse_id, product_id, quantity)
				VALUES ($1, $2, $3)
				ON CONFLICT (warehouse_id, product_id)
				DO UPDATE SET 
					quantity = inventory_items.quantity + $3,
					updated_at = CURRENT_TIMESTAMP
			`, destWarehouseID, productID, deliveredQty)
			if err != nil {
				return fmt.Errorf("failed to update destination inventory: %w", err)
			}

			// Log destination IN movement
			_, err = tx.Exec(`
				INSERT INTO stock_movements (
					warehouse_id, product_id, movement_type, quantity,
					from_warehouse_id, trip_id, reason, created_by
				) VALUES ($1, $2, 'in', $3, $4, $5, 'Delivered - good condition', $6)
			`, destWarehouseID, productID, deliveredQty, originWarehouseID, tripID, userID)
			if err != nil {
				return fmt.Errorf("failed to log destination movement: %w", err)
			}
		}

		// STEP 3: Add DAMAGED items to QUARANTINE warehouse
		if damagedQty > 0 {
			fmt.Printf("[UpdateInventoryOnDelivery] Adding %d damaged items to QUARANTINE\n", damagedQty)
			_, err = tx.Exec(`
				INSERT INTO inventory_items (warehouse_id, product_id, quantity)
				VALUES ($1, $2, $3)
				ON CONFLICT (warehouse_id, product_id)
				DO UPDATE SET 
					quantity = inventory_items.quantity + $3,
					updated_at = CURRENT_TIMESTAMP
			`, quarantineWarehouseID, productID, damagedQty)
			if err != nil {
				return fmt.Errorf("failed to update quarantine inventory: %w", err)
			}

			// Log quarantine IN movement
			_, err = tx.Exec(`
				INSERT INTO stock_movements (
					warehouse_id, product_id, movement_type, quantity,
					from_warehouse_id, trip_id, reason, created_by
				) VALUES ($1, $2, 'in', $3, $4, $5, 'Damaged items - quarantined', $6)
			`, quarantineWarehouseID, productID, damagedQty, originWarehouseID, tripID, userID)
			if err != nil {
				return fmt.Errorf("failed to log quarantine movement: %w", err)
			}
		}

		// STEP 4: LOST items - no inventory movement (already subtracted from IN-TRANSIT)
		// Just log the loss for audit trail
		if lostQty > 0 {
			fmt.Printf("[UpdateInventoryOnDelivery] Recording %d lost items (no inventory movement)\n", lostQty)
			_, err = tx.Exec(`
				INSERT INTO stock_movements (
					warehouse_id, product_id, movement_type, quantity,
					from_warehouse_id, trip_id, reason, created_by
				) VALUES ($1, $2, 'adjustment', $3, $4, $5, 'Lost during transport - write-off', $6)
			`, originWarehouseID, productID, -lostQty, originWarehouseID, tripID, userID)
			if err != nil {
				return fmt.Errorf("failed to log lost items: %w", err)
			}
		}

		// STEP 5: Update trip cargo status to delivered
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET status = 'delivered', delivered_at = $1, updated_at = CURRENT_TIMESTAMP
			WHERE trip_id = $2 AND product_id = $3
		`, time.Now(), tripID, productID)
		if err != nil {
			return fmt.Errorf("failed to update cargo status: %w", err)
		}

		fmt.Printf("[UpdateInventoryOnDelivery] ✅ Completed processing for product %s\n", productID)
	}

	if !hasCargoItems {
		fmt.Printf("[UpdateInventoryOnDelivery] ℹ️  No cargo items found for trip %s\n", tripID)
	}

	if err := tx.Commit(); err != nil {
		return fmt.Errorf("failed to commit transaction: %w", err)
	}

	fmt.Printf("[UpdateInventoryOnDelivery] ✅ Successfully completed delivery inventory update\n")
	return nil
}

// ValidateInventoryBeforeTrip - Check if warehouse has enough inventory before creating trip
func ValidateInventoryBeforeTrip(db *sql.DB, warehouseID uuid.UUID, cargoItems []struct {
	ProductID uuid.UUID
	Quantity  float64
}) error {
	for _, item := range cargoItems {
		var availableQty int
		err := db.QueryRow(`
			SELECT available_quantity FROM inventory_items
			WHERE warehouse_id = $1 AND product_id = $2
		`, warehouseID, item.ProductID).Scan(&availableQty)

		if err == sql.ErrNoRows {
			return fmt.Errorf("product %s not found in warehouse", item.ProductID)
		}
		if err != nil {
			return fmt.Errorf("failed to check inventory: %w", err)
		}

		if float64(availableQty) < item.Quantity {
			return fmt.Errorf("insufficient inventory for product %s (available: %d, required: %.0f)", 
				item.ProductID, availableQty, item.Quantity)
		}
	}

	return nil
}
