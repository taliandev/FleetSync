package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetTripCargo retrieves all cargo items for a trip
func GetTripCargo(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		tripID := c.Param("id")

		query := `
			SELECT 
				tc.id, tc.trip_id, tc.product_id, tc.quantity, tc.unit,
				tc.weight, tc.volume, tc.status, tc.loaded_at, tc.delivered_at,
				tc.notes, tc.created_at, tc.updated_at,
				p.id, p.name, p.code, p.description, p.category, p.unit,
				p.unit_price, p.weight_per_unit, p.volume_per_unit,
				p.min_stock_level, p.max_stock_level, p.status
			FROM trip_cargo tc
			LEFT JOIN products p ON tc.product_id = p.id
			WHERE tc.trip_id = $1
			ORDER BY tc.created_at ASC
		`

		rows, err := db.Query(query, tripID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch cargo"})
			return
		}
		defer rows.Close()

		var cargoItems []models.TripCargo
		for rows.Next() {
			var cargo models.TripCargo
			var product models.Product

			err := rows.Scan(
				&cargo.ID, &cargo.TripID, &cargo.ProductID, &cargo.Quantity, &cargo.Unit,
				&cargo.Weight, &cargo.Volume, &cargo.Status, &cargo.LoadedAt, &cargo.DeliveredAt,
				&cargo.Notes, &cargo.CreatedAt, &cargo.UpdatedAt,
				&product.ID, &product.Name, &product.Code, &product.Description,
				&product.Category, &product.Unit, &product.UnitPrice, &product.WeightPerUnit,
				&product.VolumePerUnit, &product.MinStockLevel, &product.MaxStockLevel, &product.Status,
			)
			if err != nil {
				continue
			}

			cargo.Product = &product
			cargoItems = append(cargoItems, cargo)
		}

		c.JSON(http.StatusOK, cargoItems)
	}
}

// AddTripCargo adds cargo items to a trip
func AddTripCargo(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		tripID := c.Param("id")

		var req struct {
			CargoItems []models.CargoItem `json:"cargo_items" binding:"required,min=1"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		// Start transaction
		tx, err := db.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		// Verify trip exists and get origin warehouse
		var originWarehouseID uuid.UUID
		var vehicleID uuid.UUID
		var payloadCapacity float64
		err = tx.QueryRow(`
			SELECT t.origin_warehouse_id, t.vehicle_id, v.payload_capacity
			FROM trips t
			JOIN vehicles v ON t.vehicle_id = v.id
			WHERE t.id = $1
		`, tripID).Scan(&originWarehouseID, &vehicleID, &payloadCapacity)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
			return
		}

		var totalWeight float64
		var addedCargo []models.TripCargo

		for _, item := range req.CargoItems {
			// Get product details
			var product models.Product
			err := tx.QueryRow(`
				SELECT id, name, code, unit, weight_per_unit, volume_per_unit
				FROM products
				WHERE id = $1 AND status = 'active'
			`, item.ProductID).Scan(
				&product.ID, &product.Name, &product.Code,
				&product.Unit, &product.WeightPerUnit, &product.VolumePerUnit,
			)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Product not found: " + item.ProductID.String()})
				return
			}

			// Check inventory availability
			var availableQty int
			err = tx.QueryRow(`
				SELECT COALESCE(available_quantity, 0)
				FROM inventory_items
				WHERE warehouse_id = $1 AND product_id = $2
			`, originWarehouseID, item.ProductID).Scan(&availableQty)
			if err != nil || float64(availableQty) < item.Quantity {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": "Insufficient inventory for product: " + product.Name,
					"available": availableQty,
					"requested": item.Quantity,
				})
				return
			}

			// Calculate weight and volume
			var weight, volume *float64
			if product.WeightPerUnit != nil {
				w := *product.WeightPerUnit * item.Quantity
				weight = &w
				totalWeight += w
			}
			if product.VolumePerUnit != nil {
				v := *product.VolumePerUnit * item.Quantity
				volume = &v
			}

			// Insert cargo item
			cargoID := uuid.New()
			_, err = tx.Exec(`
				INSERT INTO trip_cargo (
					id, trip_id, product_id, quantity, unit, weight, volume, status, notes
				) VALUES ($1, $2, $3, $4, $5, $6, $7, 'planned', $8)
			`, cargoID, tripID, item.ProductID, item.Quantity, product.Unit, weight, volume, item.Notes)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add cargo"})
				return
			}

			// NOTE: Inventory will be reduced when driver creates POD Loading (not here)
			// We only check availability, not reserve yet
			fmt.Printf("[AddTripCargo] ✓ Added cargo: product=%s, quantity=%.0f (inventory will be reduced on POD loading)\n", 
				item.ProductID, item.Quantity)

			addedCargo = append(addedCargo, models.TripCargo{
				ID:        cargoID,
				TripID:    uuid.MustParse(tripID),
				ProductID: item.ProductID,
				Quantity:  item.Quantity,
				Unit:      product.Unit,
				Weight:    weight,
				Volume:    volume,
				Status:    "planned",
				Product:   &product,
			})
		}

		// Check vehicle capacity (convert tons to kg)
		payloadCapacityKg := payloadCapacity * 1000 // Convert tons to kg
		if totalWeight > payloadCapacityKg {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": fmt.Sprintf("Tổng trọng lượng (%.0f kg / %.2f tấn) vượt quá tải trọng xe (%.2f tấn)", 
					totalWeight, totalWeight/1000, payloadCapacity),
				"total_weight_kg": totalWeight,
				"total_weight_tons": totalWeight / 1000,
				"vehicle_capacity_tons": payloadCapacity,
			})
			return
		}

		if err := tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}

		c.JSON(http.StatusCreated, gin.H{
			"message": "Cargo added successfully",
			"cargo": addedCargo,
			"total_weight": totalWeight,
		})
	}
}

// UpdateTripCargoStatus updates cargo status (loaded, delivered, etc.)
func UpdateTripCargoStatus(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		cargoID := c.Param("cargoId")

		var req struct {
			Status string `json:"status" binding:"required,oneof=planned loaded in_transit delivered cancelled"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		now := time.Now()
		var updateField string

		switch req.Status {
		case "loaded":
			updateField = ", loaded_at = $3"
		case "delivered":
			updateField = ", delivered_at = $3"
		}

		query := `UPDATE trip_cargo SET status = $1, updated_at = $2` + updateField + ` WHERE id = $4`
		
		var err error
		if updateField != "" {
			_, err = db.Exec(query, req.Status, now, now, cargoID)
		} else {
			_, err = db.Exec(`UPDATE trip_cargo SET status = $1, updated_at = $2 WHERE id = $3`, req.Status, now, cargoID)
		}

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update cargo status"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Cargo status updated"})
	}
}

// RemoveTripCargo removes a cargo item from trip and unreserves inventory
func RemoveTripCargo(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		tripID := c.Param("id")
		cargoID := c.Param("cargoId")

		tx, err := db.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		// Get cargo and trip details
		var productID uuid.UUID
		var quantity float64
		var originWarehouseID uuid.UUID
		var cargoStatus string
		err = tx.QueryRow(`
			SELECT tc.product_id, tc.quantity, tc.status, t.origin_warehouse_id
			FROM trip_cargo tc
			JOIN trips t ON tc.trip_id = t.id
			WHERE tc.id = $1 AND tc.trip_id = $2
		`, cargoID, tripID).Scan(&productID, &quantity, &cargoStatus, &originWarehouseID)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Cargo not found"})
			return
		}

		// If cargo was already loaded (POD created), need to add back to inventory
		if cargoStatus == "loaded" || cargoStatus == "in_transit" {
			fmt.Printf("[RemoveTripCargo] Cargo was loaded, adding back to inventory\n")
			_, err = tx.Exec(`
				UPDATE inventory_items
				SET quantity = quantity + $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, int(quantity), originWarehouseID, productID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to restore inventory"})
				return
			}

			// Log stock movement IN (return to warehouse)
			_, err = tx.Exec(`
				INSERT INTO stock_movements (
					id, warehouse_id, product_id, movement_type, quantity,
					reference_number, reason, created_by
				) VALUES ($1, $2, $3, 'in', $4, $5, $6, $7)
			`, uuid.New(), originWarehouseID, productID, int(quantity),
				fmt.Sprintf("CARGO-REMOVE-%s", cargoID),
				"Cargo removed - returned to warehouse", uuid.Nil)
		}
		// If cargo status is 'planned', no inventory action needed (wasn't reserved yet)

		// Delete cargo
		_, err = tx.Exec(`DELETE FROM trip_cargo WHERE id = $1`, cargoID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to remove cargo"})
			return
		}

		if err := tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Cargo removed successfully"})
	}
}

// GetTripLoadSummary returns load analysis for a trip
func GetTripLoadSummary(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		tripID := c.Param("id")

		query := `
			SELECT 
				COUNT(*) as total_items,
				COALESCE(SUM(weight), 0) as total_weight,
				COALESCE(SUM(volume), 0) as total_volume,
				v.payload_capacity
			FROM trip_cargo tc
			JOIN trips t ON tc.trip_id = t.id
			JOIN vehicles v ON t.vehicle_id = v.id
			WHERE tc.trip_id = $1 AND tc.status != 'cancelled'
			GROUP BY v.payload_capacity
		`

		var summary models.LoadSummary
		err := db.QueryRow(query, tripID).Scan(
			&summary.TotalItems,
			&summary.TotalWeight,
			&summary.TotalVolume,
			&summary.VehicleCapacity,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get load summary"})
			return
		}

		if summary.VehicleCapacity > 0 {
			// Convert vehicle capacity from tons to kg for comparison
			vehicleCapacityKg := summary.VehicleCapacity * 1000
			summary.LoadPercentage = (summary.TotalWeight / vehicleCapacityKg) * 100
		}

		c.JSON(http.StatusOK, gin.H{
			"total_items": summary.TotalItems,
			"total_weight_kg": summary.TotalWeight,
			"total_weight_tons": summary.TotalWeight / 1000,
			"total_volume": summary.TotalVolume,
			"vehicle_capacity_tons": summary.VehicleCapacity,
			"vehicle_capacity_kg": summary.VehicleCapacity * 1000,
			"load_percentage": summary.LoadPercentage,
		})
	}
}
