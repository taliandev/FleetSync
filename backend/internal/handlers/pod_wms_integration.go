package handlers

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// UpdateInventoryOnLoadingTx - Update inventory using existing transaction
func UpdateInventoryOnLoadingTx(tx *sql.Tx, tripID uuid.UUID, userID uuid.UUID) error {
	fmt.Printf("   [WMS] Starting inventory update for trip: %s\n", tripID)

	// Get trip cargo items
	fmt.Printf("   [WMS] Querying trip cargo items...\n")
	rows, err := tx.Query(`
		SELECT tc.product_id, tc.quantity, t.origin_warehouse_id
		FROM trip_cargo tc
		INNER JOIN trips t ON tc.trip_id = t.id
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
		var productID, warehouseID uuid.UUID
		var quantity float64

		if err := rows.Scan(&productID, &quantity, &warehouseID); err != nil {
			fmt.Printf("   [WMS] ⚠️  Failed to scan cargo item %d: %v\n", itemCount, err)
			continue
		}

		fmt.Printf("   [WMS] Processing item %d: product=%s, qty=%.2f, warehouse=%s\n", 
			itemCount, productID, quantity, warehouseID)

		// Check available inventory (calculate: quantity - reserved_quantity)
		var currentQty, reservedQty int
		err = tx.QueryRow(`
			SELECT quantity, reserved_quantity 
			FROM inventory_items
			WHERE warehouse_id = $1 AND product_id = $2
		`, warehouseID, productID).Scan(&currentQty, &reservedQty)

		if err == sql.ErrNoRows {
			fmt.Printf("   [WMS] ❌ Product not found in warehouse inventory\n")
			return fmt.Errorf("product %s not found in warehouse %s inventory", productID, warehouseID)
		}
		if err != nil {
			fmt.Printf("   [WMS] ❌ Failed to check inventory: %v\n", err)
			return fmt.Errorf("failed to check inventory: %w", err)
		}

		availableQty := currentQty - reservedQty
		fmt.Printf("   [WMS] Inventory check: current=%d, reserved=%d, available=%d, needed=%.0f\n",
			currentQty, reservedQty, availableQty, quantity)

		if float64(availableQty) < quantity {
			fmt.Printf("   [WMS] ❌ Insufficient inventory: available=%d, needed=%.0f\n", availableQty, quantity)
			return fmt.Errorf("insufficient inventory for product %s (available: %d, needed: %.0f)", 
				productID, availableQty, quantity)
		}

		// Reserve inventory (increase reserved_quantity)
		fmt.Printf("   [WMS] Reserving %.0f units...\n", quantity)
		_, err = tx.Exec(`
			UPDATE inventory_items
			SET reserved_quantity = reserved_quantity + $1,
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, int(quantity), warehouseID, productID)

		if err != nil {
			fmt.Printf("   [WMS] ❌ Failed to reserve inventory: %v\n", err)
			return fmt.Errorf("failed to reserve inventory: %w", err)
		}
		fmt.Printf("   [WMS] ✅ Reserved %.0f units\n", quantity)

		// Log stock movement (out - reserved)
		fmt.Printf("   [WMS] Logging stock movement...\n")
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				trip_id, reason, created_by
			) VALUES ($1, $2, 'out', $3, $4, 'Reserved for trip', $5)
		`, warehouseID, productID, int(quantity), tripID, userID)

		if err != nil {
			fmt.Printf("   [WMS] ❌ Failed to log stock movement: %v\n", err)
			return fmt.Errorf("failed to log stock movement: %w", err)
		}
		fmt.Printf("   [WMS] ✅ Stock movement logged\n")

		// Update trip cargo status
		fmt.Printf("   [WMS] Updating cargo status to 'loaded'...\n")
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET status = 'loaded', loaded_at = $1
			WHERE trip_id = $2 AND product_id = $3
		`, time.Now(), tripID, productID)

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
func UpdateInventoryOnDelivery(db *sql.DB, tripID uuid.UUID, userID uuid.UUID) error {
	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("failed to start transaction: %w", err)
	}
	defer tx.Rollback()

	// Get trip cargo items and destination warehouse
	rows, err := tx.Query(`
		SELECT tc.product_id, tc.quantity, t.origin_warehouse_id, t.destination_warehouse_id
		FROM trip_cargo tc
		INNER JOIN trips t ON tc.trip_id = t.id
		WHERE tc.trip_id = $1 AND tc.status = 'loaded'
	`, tripID)
	if err != nil {
		return fmt.Errorf("failed to get trip cargo: %w", err)
	}
	defer rows.Close()

	hasCargoItems := false
	for rows.Next() {
		hasCargoItems = true
		var productID, originWarehouseID, destWarehouseID uuid.UUID
		var quantity float64

		if err := rows.Scan(&productID, &quantity, &originWarehouseID, &destWarehouseID); err != nil {
			continue
		}

		// Decrease reserved quantity from origin warehouse
		_, err = tx.Exec(`
			UPDATE inventory_items
			SET quantity = quantity - $1,
			    reserved_quantity = reserved_quantity - $1,
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, int(quantity), originWarehouseID, productID)

		if err != nil {
			return fmt.Errorf("failed to update origin inventory: %w", err)
		}

		// Add to destination warehouse inventory
		_, err = tx.Exec(`
			INSERT INTO inventory_items (warehouse_id, product_id, quantity)
			VALUES ($1, $2, $3)
			ON CONFLICT (warehouse_id, product_id)
			DO UPDATE SET 
				quantity = inventory_items.quantity + $3,
				updated_at = CURRENT_TIMESTAMP
		`, destWarehouseID, productID, int(quantity))

		if err != nil {
			return fmt.Errorf("failed to update destination inventory: %w", err)
		}

		// Log stock movement for destination (in)
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				from_warehouse_id, trip_id, reason, created_by
			) VALUES ($1, $2, 'in', $3, $4, $5, 'Received from trip', $6)
		`, destWarehouseID, productID, int(quantity), originWarehouseID, tripID, userID)

		if err != nil {
			return fmt.Errorf("failed to log destination stock movement: %w", err)
		}

		// Update trip cargo status
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET status = 'delivered', delivered_at = $1
			WHERE trip_id = $2 AND product_id = $3
		`, time.Now(), tripID, productID)

		if err != nil {
			return fmt.Errorf("failed to update cargo status: %w", err)
		}
	}

	// If no cargo items, just commit without doing anything
	if !hasCargoItems {
		fmt.Printf("ℹ️  No cargo items found for trip %s, skipping inventory update\n", tripID)
	}

	return tx.Commit()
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
