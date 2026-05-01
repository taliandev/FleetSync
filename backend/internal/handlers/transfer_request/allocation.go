package transfer_request

import (
	"database/sql"
	"fmt"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// =====================================================
// PHASE 1.5: OPTIMIZED ALLOCATION HANDLERS
// =====================================================

// AllocateInventoryV2 allocates inventory for an approved transfer request
// Phase 1.5: Returns allocated/partial_allocated status based on availability
// Supports multi-warehouse allocation with automatic splitting
func (h *Handler) AllocateInventoryV2(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	// Call internal helper
	result := h.performAllocationV2(requestID, companyID)
	if result == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Allocation failed"})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetAllocationsV2 gets all allocations for a transfer request
// Phase 1.5: Returns allocation status and trip linkage
func (h *Handler) GetAllocationsV2(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		fmt.Printf("❌ [GET ALLOCATIONS] Invalid request ID: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	fmt.Printf("📋 [GET ALLOCATIONS] Loading allocations for TR: %s\n", requestID)

	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	// Verify TR belongs to company
	var exists bool
	err = h.db.QueryRow(`
		SELECT EXISTS(SELECT 1 FROM transfer_requests WHERE id = $1 AND company_id = $2)
	`, requestID, companyID).Scan(&exists)

	if err != nil || !exists {
		fmt.Printf("❌ [GET ALLOCATIONS] TR not found or access denied: %v\n", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}

	// Get allocations with warehouse and product info
	rows, err := h.db.Query(`
		SELECT 
			tra.id, tra.request_id, tra.warehouse_id, tra.product_id,
			tra.allocated_quantity, tra.status,
			tra.created_at, tra.updated_at,
			w.name as warehouse_name, w.address as warehouse_address,
			p.name as product_name, p.code as product_code
		FROM transfer_request_allocations tra
		INNER JOIN warehouses w ON tra.warehouse_id = w.id
		INNER JOIN products p ON tra.product_id = p.id
		WHERE tra.request_id = $1
		ORDER BY tra.created_at
	`, requestID)

	if err != nil {
		fmt.Printf("❌ [GET ALLOCATIONS] Query failed: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get allocations", "details": err.Error()})
		return
	}
	defer rows.Close()

	var allocations []map[string]interface{}
	var totalAllocated float64
	var pendingTrips, createdTrips int

	for rows.Next() {
		var alloc models.TransferRequestAllocation
		var warehouseName, warehouseAddress, productName, productCode string

		err := rows.Scan(
			&alloc.ID, &alloc.RequestID, &alloc.WarehouseID, &alloc.ProductID,
			&alloc.AllocatedQuantity, &alloc.Status,
			&alloc.CreatedAt, &alloc.UpdatedAt,
			&warehouseName, &warehouseAddress, &productName, &productCode,
		)

		if err != nil {
			fmt.Printf("❌ [GET ALLOCATIONS] Row scan error: %v\n", err)
			continue
		}

		totalAllocated += alloc.AllocatedQuantity

		if alloc.Status == models.AllocationStatusPending {
			pendingTrips++
		} else if alloc.Status == models.AllocationStatusTripCreated {
			createdTrips++
		}

		allocations = append(allocations, map[string]interface{}{
			"id":                 alloc.ID,
			"warehouse_id":       alloc.WarehouseID,
			"warehouse_name":     warehouseName,
			"warehouse_address":  warehouseAddress,
			"product_id":         alloc.ProductID,
			"product_name":       productName,
			"product_sku":        productCode, // Using 'code' as SKU
			"allocated_quantity": alloc.AllocatedQuantity,
			"status":             alloc.Status,
			"trip_id":            nil, // TODO: Add trip_id column to table
			"created_at":         alloc.CreatedAt,
		})
	}

	fmt.Printf("✅ [GET ALLOCATIONS] Found %d allocations\n", len(allocations))

	c.JSON(http.StatusOK, gin.H{
		"allocations":     allocations,
		"total_allocated": totalAllocated,
		"summary": gin.H{
			"total_allocations": len(allocations),
			"pending_trips":     pendingTrips,
			"created_trips":     createdTrips,
		},
	})
}

// CreateTripFromAllocation creates a trip from a specific allocation
// Phase 1.5: Multi-trip support - each allocation can have its own trip
func (h *Handler) CreateTripFromAllocation(c *gin.Context) {
	allocationID, err := uuid.Parse(c.Param("allocation_id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid allocation ID"})
		return
	}

	var req models.CreateTripFromAllocationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	userID := c.MustGet("user_id").(uuid.UUID)

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Get allocation with lock
	var alloc models.TransferRequestAllocation
	var trID uuid.UUID
	var toWarehouseID uuid.UUID

	err = tx.QueryRow(`
		SELECT 
			tra.id, tra.request_id, tra.warehouse_id, tra.product_id,
			tra.allocated_quantity, tra.status, tra.trip_id,
			tr.to_warehouse_id
		FROM transfer_request_allocations tra
		INNER JOIN transfer_requests tr ON tra.request_id = tr.id
		WHERE tra.id = $1 AND tr.company_id = $2
		FOR UPDATE OF tra
	`, allocationID, companyID).Scan(
		&alloc.ID, &alloc.RequestID, &alloc.WarehouseID, &alloc.ProductID,
		&alloc.AllocatedQuantity, &alloc.Status, &alloc.TripID,
		&toWarehouseID,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Allocation not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get allocation"})
		return
	}

	trID = alloc.RequestID

	// Check if trip already created
	if alloc.TripID != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Trip already created for this allocation",
			"trip_id": alloc.TripID,
		})
		return
	}

	// Create trip
	tripID := uuid.New()
	tripCode := fmt.Sprintf("W2W-ALLOC-%s", alloc.ID.String()[:8])

	_, err = tx.Exec(`
		INSERT INTO trips (
			id, trip_code, company_id, 
			origin_warehouse_id, destination_warehouse_id,
			vehicle_id, driver_id,
			manager_id, status,
			scheduled_start_time, scheduled_end_time,
			transfer_request_id, notes,
			created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
	`, tripID, tripCode, companyID,
		alloc.WarehouseID, toWarehouseID,
		req.VehicleID, req.DriverID,
		userID, req.ScheduledPickup, req.ScheduledDelivery,
		trID, req.Notes)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip"})
		return
	}

	// Create trip cargo
	cargoID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO trip_cargo (
			id, trip_id, product_id, quantity, status,
			created_at, updated_at
		) VALUES ($1, $2, $3, $4, 'planned', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
	`, cargoID, tripID, alloc.ProductID, alloc.AllocatedQuantity)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip cargo"})
		return
	}

	// Update allocation status and link to trip
	_, err = tx.Exec(`
		UPDATE transfer_request_allocations
		SET status = $1, trip_id = $2, updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`, models.AllocationStatusTripCreated, tripID, allocationID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update allocation"})
		return
	}

	// Check if all allocations have trips → update TR status
	var totalAllocations, allocationsWithTrips int
	err = tx.QueryRow(`
		SELECT 
			COUNT(*) as total,
			COUNT(trip_id) as with_trips
		FROM transfer_request_allocations
		WHERE request_id = $1
	`, trID).Scan(&totalAllocations, &allocationsWithTrips)

	if err == nil {
		var newTRStatus string
		if allocationsWithTrips == 0 {
			newTRStatus = models.TransferStatusAllocated
		} else if allocationsWithTrips < totalAllocations {
			newTRStatus = models.TransferStatusPartialAssigned // ⭐ Phase 1.5
		} else {
			newTRStatus = models.TransferStatusFulfilling
		}

		_, _ = tx.Exec(`
			UPDATE transfer_requests
			SET status = $1, updated_at = CURRENT_TIMESTAMP
			WHERE id = $2
		`, newTRStatus, trID)
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message":             "Trip created successfully from allocation",
		"trip_id":             tripID,
		"trip_code":           tripCode,
		"allocation_progress": fmt.Sprintf("%d/%d trips created", allocationsWithTrips, totalAllocations),
	})
}

// performAllocationV2 is the internal allocation logic (reusable)
// Used by both AllocateInventoryV2 and ApproveTransferRequest (auto-allocate)
// This is the SINGLE source of truth for allocation logic - no duplication!
func (h *Handler) performAllocationV2(requestID uuid.UUID, companyID uuid.UUID) map[string]interface{} {
	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		fmt.Printf("❌ [ALLOCATION] Failed to start transaction: %v\n", err)
		return nil
	}
	defer tx.Rollback()

	// Get TR with lock
	var req models.TransferRequest
	err = tx.QueryRow(`
		SELECT id, status, to_warehouse_id
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&req.ID, &req.Status, &req.ToWarehouseID)

	if err != nil {
		fmt.Printf("❌ [ALLOCATION] Failed to get transfer request: %v\n", err)
		return nil
	}

	// Validate status
	if req.Status != models.TransferStatusApproved {
		fmt.Printf("❌ [ALLOCATION] Invalid status: %s (expected: approved)\n", req.Status)
		return nil
	}

	// Get approved items
	rows, err := tx.Query(`
		SELECT product_id, COALESCE(approved_quantity, requested_quantity) as quantity
		FROM transfer_request_items
		WHERE request_id = $1
	`, requestID)
	if err != nil {
		fmt.Printf("❌ [ALLOCATION] Failed to get request items: %v\n", err)
		return nil
	}
	defer rows.Close()

	type ItemToAllocate struct {
		ProductID         uuid.UUID
		RequestedQuantity float64
		AllocatedQuantity float64
	}

	var items []ItemToAllocate
	for rows.Next() {
		var item ItemToAllocate
		if err := rows.Scan(&item.ProductID, &item.RequestedQuantity); err != nil {
			continue
		}
		items = append(items, item)
	}

	if len(items) == 0 {
		fmt.Printf("❌ [ALLOCATION] No items to allocate\n")
		return nil
	}

	// Allocate inventory for each product
	var allocations []models.TransferRequestAllocation
	var totalRequested, totalAllocated float64

	for i, item := range items {
		totalRequested += item.RequestedQuantity
		remainingQty := item.RequestedQuantity

		// Find warehouses with available inventory
		warehouseRows, err := tx.Query(`
			SELECT 
				ii.warehouse_id,
				(ii.quantity - COALESCE(ii.reserved_quantity, 0) - COALESCE(ii.allocated_quantity, 0)) as available
			FROM inventory_items ii
			INNER JOIN warehouses w ON ii.warehouse_id = w.id
			WHERE ii.product_id = $1 
			  AND w.company_id = $2
			  AND w.id != $3
			  AND (ii.quantity - COALESCE(ii.reserved_quantity, 0) - COALESCE(ii.allocated_quantity, 0)) > 0
			ORDER BY available DESC
			FOR UPDATE OF ii
		`, item.ProductID, companyID, req.ToWarehouseID)

		if err != nil {
			fmt.Printf("❌ [ALLOCATION] Failed to find available inventory: %v\n", err)
			return nil
		}

		// ⭐ FIX: Read all warehouse data first, then close cursor before executing INSERT/UPDATE
		type WarehouseInventory struct {
			WarehouseID uuid.UUID
			Available   float64
		}
		var warehouseInventories []WarehouseInventory

		for warehouseRows.Next() {
			var wh WarehouseInventory
			if err := warehouseRows.Scan(&wh.WarehouseID, &wh.Available); err != nil {
				continue
			}
			warehouseInventories = append(warehouseInventories, wh)
		}
		warehouseRows.Close() // ⭐ Close cursor BEFORE executing other queries

		// Now allocate from warehouses
		for _, wh := range warehouseInventories {
			if remainingQty <= 0 {
				break
			}

			// Allocate min(remaining, available)
			allocateQty := remainingQty
			if wh.Available < remainingQty {
				allocateQty = wh.Available
			}

			// Create allocation record
			allocationID := uuid.New()
			
			// ⭐ DEBUG: Check database constraint first
			var constraintDef string
			checkErr := tx.QueryRow(`
				SELECT pg_get_constraintdef(oid) 
				FROM pg_constraint 
				WHERE conrelid = 'transfer_request_allocations'::regclass 
				  AND contype = 'c'
				  AND conname LIKE '%status%'
			`).Scan(&constraintDef)
			
			if checkErr == nil {
				fmt.Printf("🔍 [ALLOCATION] Database constraint: %s\n", constraintDef)
			} else {
				fmt.Printf("⚠️  [ALLOCATION] Could not read constraint: %v\n", checkErr)
			}
			
			// ⭐ DEBUG: Log the values being inserted
			fmt.Printf("🔍 [ALLOCATION] Inserting allocation:\n")
			fmt.Printf("   - ID: %s\n", allocationID)
			fmt.Printf("   - RequestID: %s\n", requestID)
			fmt.Printf("   - WarehouseID: %s\n", wh.WarehouseID)
			fmt.Printf("   - ProductID: %s\n", item.ProductID)
			fmt.Printf("   - AllocateQty: %.2f\n", allocateQty)
			fmt.Printf("   - Status: '%s' (constant value: '%s')\n", models.AllocationStatusPending, models.AllocationStatusPending)
			fmt.Printf("   - Status bytes: %v\n", []byte(models.AllocationStatusPending))
			
			_, err = tx.Exec(`
				INSERT INTO transfer_request_allocations (
					id, request_id, warehouse_id, product_id, allocated_quantity,
					status, created_at, updated_at
				) VALUES ($1, $2, $3, $4, $5, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
			`, allocationID, requestID, wh.WarehouseID, item.ProductID, allocateQty)

			if err != nil {
				fmt.Printf("❌ [ALLOCATION] Failed to create allocation: %v\n", err)
				return nil
			}

			// Update inventory allocated_quantity
			_, err = tx.Exec(`
				UPDATE inventory_items
				SET allocated_quantity = COALESCE(allocated_quantity, 0) + $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, allocateQty, wh.WarehouseID, item.ProductID)

			if err != nil {
				fmt.Printf("❌ [ALLOCATION] Failed to update inventory: %v\n", err)
				return nil
			}

			allocations = append(allocations, models.TransferRequestAllocation{
				ID:                allocationID,
				RequestID:         requestID,
				WarehouseID:       wh.WarehouseID,
				ProductID:         item.ProductID,
				AllocatedQuantity: allocateQty,
				Status:            models.AllocationStatusPending,
			})

			remainingQty -= allocateQty
			items[i].AllocatedQuantity += allocateQty
			totalAllocated += allocateQty
		}
	}

	// Determine TR status based on allocation result
	var newStatus string
	var statusMessage string

	allocationRate := (totalAllocated / totalRequested) * 100

	if totalAllocated == totalRequested {
		newStatus = models.TransferStatusAllocated
		statusMessage = "Inventory allocated successfully (100%)"
	} else if totalAllocated > 0 {
		newStatus = models.TransferStatusPartialAllocated
		statusMessage = fmt.Sprintf("Partial allocation: %.0f%% (%.0f/%.0f units)",
			allocationRate, totalAllocated, totalRequested)
	} else {
		fmt.Printf("❌ [ALLOCATION] No inventory available\n")
		return nil
	}

	// Update TR status
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, newStatus, requestID)

	if err != nil {
		fmt.Printf("❌ [ALLOCATION] Failed to update request status: %v\n", err)
		return nil
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		fmt.Printf("❌ [ALLOCATION] Failed to commit transaction: %v\n", err)
		return nil
	}

	// Build response
	result := map[string]interface{}{
		"message":         statusMessage,
		"status":          newStatus,
		"total_requested": totalRequested,
		"total_allocated": totalAllocated,
		"allocation_rate": allocationRate,
		"warehouse_count": len(allocations),
	}

	// Add warning if partial
	if newStatus == models.TransferStatusPartialAllocated {
		result["warning"] = "Insufficient inventory. You can wait for restock or create trips with available quantity."

		// Show shortage details
		var shortages []map[string]interface{}
		for _, item := range items {
			if item.AllocatedQuantity < item.RequestedQuantity {
				shortages = append(shortages, map[string]interface{}{
					"product_id": item.ProductID,
					"requested":  item.RequestedQuantity,
					"allocated":  item.AllocatedQuantity,
					"shortage":   item.RequestedQuantity - item.AllocatedQuantity,
				})
			}
		}
		result["shortages"] = shortages
	}

	return result
}
