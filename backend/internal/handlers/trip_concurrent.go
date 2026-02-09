package handlers

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ============================================================================
// CONCURRENCY CONTROL EXAMPLES
// This file demonstrates different concurrency control patterns
// ============================================================================

// UpdateTripETAOptimistic uses optimistic locking with version field
func (h *TripHandler) UpdateTripETAOptimistic(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var req struct {
		ETA     string `json:"eta" binding:"required"`
		Version int    `json:"version" binding:"required"` // ✅ Client sends current version
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Parse ETA
	vietnamLoc, _ := time.LoadLocation("Asia/Ho_Chi_Minh")
	newETA, err := time.ParseInLocation("2006-01-02T15:04", req.ETA, vietnamLoc)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ETA format"})
		return
	}

	// ✅ OPTIMISTIC LOCKING: Update only if version matches
	query := `
		UPDATE trips 
		SET scheduled_end_time = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2 AND version = $3
		RETURNING version, updated_at
	`

	var newVersion int
	var updatedAt time.Time
	err = h.DB.QueryRow(query, newETA, tripUUID, req.Version).Scan(&newVersion, &updatedAt)

	if err == sql.ErrNoRows {
		// ❌ Version mismatch - someone else updated the trip
		c.JSON(http.StatusConflict, gin.H{
			"error":   "Trip has been modified by another user",
			"code":    "VERSION_CONFLICT",
			"message": "Please reload the trip and try again",
		})
		return
	}

	if err != nil {
		log.Printf("Update ETA error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Update failed"})
		return
	}

	// ✅ Success - return new version
	c.JSON(http.StatusOK, gin.H{
		"version":    newVersion,
		"updated_at": updatedAt,
		"message":    "ETA updated successfully",
	})
}

// UpdateTripStatusPessimistic uses pessimistic locking with FOR UPDATE
func (h *TripHandler) UpdateTripStatusPessimistic(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// ✅ Start transaction with timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 10*time.Second)
	defer cancel()

	tx, err := h.DB.BeginTx(ctx, &sql.TxOptions{
		Isolation: sql.LevelRepeatableRead, // ✅ Prevent phantom reads
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback()

	// ✅ PESSIMISTIC LOCKING: SELECT FOR UPDATE locks the row
	var currentStatus string
	var vehicleID, driverID uuid.UUID
	var version int
	query := `
		SELECT status, vehicle_id, driver_id, version
		FROM trips 
		WHERE id = $1 
		FOR UPDATE  -- ✅ Lock this row until commit/rollback
	`
	err = tx.QueryRowContext(ctx, query, tripUUID).Scan(&currentStatus, &vehicleID, &driverID, &version)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		log.Printf("Lock trip error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lock failed"})
		return
	}

	// Validate status transition
	validTransitions := map[string][]string{
		"assigned":    {"in_progress", "cancelled"},
		"in_progress": {"completed", "cancelled"},
	}

	allowed, exists := validTransitions[currentStatus]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid current status"})
		return
	}

	isValid := false
	for _, s := range allowed {
		if s == req.Status {
			isValid = true
			break
		}
	}

	if !isValid {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Cannot transition from %s to %s", currentStatus, req.Status),
		})
		return
	}

	// Update trip status
	updateQuery := `
		UPDATE trips 
		SET status = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
		RETURNING version
	`
	var newVersion int
	err = tx.QueryRowContext(ctx, updateQuery, req.Status, tripUUID).Scan(&newVersion)
	if err != nil {
		log.Printf("Update status error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Update failed"})
		return
	}

	// Update related entities atomically
	if req.Status == "completed" {
		// Free up vehicle
		_, err = tx.ExecContext(ctx, "UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		if err != nil {
			log.Printf("Update vehicle error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update vehicle"})
			return
		}

		// Free up driver
		_, err = tx.ExecContext(ctx, "UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)
		if err != nil {
			log.Printf("Update driver error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update driver"})
			return
		}
	}

	// ✅ Commit transaction (releases lock)
	if err = tx.Commit(); err != nil {
		log.Printf("Commit error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Commit failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  req.Status,
		"version": newVersion,
		"message": "Status updated successfully",
	})
}

// CompleteTripWithAdvisoryLock uses PostgreSQL advisory locks for complex operations
func (h *TripHandler) CompleteTripWithAdvisoryLock(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	tx, err := h.DB.BeginTx(ctx, nil)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback()

	// ✅ ADVISORY LOCK: Prevents concurrent completion of same trip
	// Convert UUID to int64 for advisory lock
	lockID := hashUUIDToInt64(tripUUID)
	_, err = tx.ExecContext(ctx, "SELECT pg_advisory_xact_lock($1)", lockID)
	if err != nil {
		log.Printf("Advisory lock error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lock acquisition failed"})
		return
	}

	// Now we have exclusive access to this trip completion process
	// Even if another request tries to complete the same trip, it will wait here

	// Step 1: Update trip status
	var vehicleID, driverID, originWarehouseID, destWarehouseID uuid.UUID
	query := `
		UPDATE trips 
		SET status = 'completed', actual_end_time = CURRENT_TIMESTAMP
		WHERE id = $1 AND status = 'in_progress'
		RETURNING vehicle_id, driver_id, origin_warehouse_id, destination_warehouse_id
	`
	err = tx.QueryRowContext(ctx, query, tripUUID).Scan(&vehicleID, &driverID, &originWarehouseID, &destWarehouseID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Trip is not in progress"})
		return
	}
	if err != nil {
		log.Printf("Update trip error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Update failed"})
		return
	}

	// Step 2: Process cargo delivery (move inventory)
	cargoQuery := `
		SELECT product_id, quantity 
		FROM trip_cargo 
		WHERE trip_id = $1 AND status = 'in_transit'
	`
	rows, err := tx.QueryContext(ctx, cargoQuery, tripUUID)
	if err != nil {
		log.Printf("Query cargo error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query cargo"})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var productID uuid.UUID
		var quantity int
		rows.Scan(&productID, &quantity)

		// Decrease from origin warehouse
		_, err = tx.ExecContext(ctx, `
			UPDATE inventory_items 
			SET quantity = quantity - $1, reserved_quantity = reserved_quantity - $1
			WHERE warehouse_id = $2 AND product_id = $3
		`, quantity, originWarehouseID, productID)
		if err != nil {
			log.Printf("Update origin inventory error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update origin inventory"})
			return
		}

		// Increase at destination warehouse
		_, err = tx.ExecContext(ctx, `
			INSERT INTO inventory_items (warehouse_id, product_id, quantity, reserved_quantity)
			VALUES ($1, $2, $3, 0)
			ON CONFLICT (warehouse_id, product_id) 
			DO UPDATE SET quantity = inventory_items.quantity + $3
		`, destWarehouseID, productID, quantity)
		if err != nil {
			log.Printf("Update dest inventory error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update destination inventory"})
			return
		}

		// Update cargo status
		_, err = tx.ExecContext(ctx, `
			UPDATE trip_cargo 
			SET status = 'delivered', delivered_at = CURRENT_TIMESTAMP
			WHERE trip_id = $1 AND product_id = $2
		`, tripUUID, productID)
		if err != nil {
			log.Printf("Update cargo status error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update cargo status"})
			return
		}
	}

	// Step 3: Free up vehicle and driver
	_, err = tx.ExecContext(ctx, "UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
	if err != nil {
		log.Printf("Update vehicle error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update vehicle"})
		return
	}

	_, err = tx.ExecContext(ctx, "UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)
	if err != nil {
		log.Printf("Update driver error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update driver"})
		return
	}

	// Step 4: Create stock movement records
	_, err = tx.ExecContext(ctx, `
		INSERT INTO stock_movements (warehouse_id, product_id, movement_type, quantity, reference_type, reference_id, created_at)
		SELECT $1, product_id, 'outbound', quantity, 'trip', $2, CURRENT_TIMESTAMP
		FROM trip_cargo WHERE trip_id = $2
	`, originWarehouseID, tripUUID)
	if err != nil {
		log.Printf("Create outbound movement error: %v", err)
		// Non-critical, continue
	}

	_, err = tx.ExecContext(ctx, `
		INSERT INTO stock_movements (warehouse_id, product_id, movement_type, quantity, reference_type, reference_id, created_at)
		SELECT $1, product_id, 'inbound', quantity, 'trip', $2, CURRENT_TIMESTAMP
		FROM trip_cargo WHERE trip_id = $2
	`, destWarehouseID, tripUUID)
	if err != nil {
		log.Printf("Create inbound movement error: %v", err)
		// Non-critical, continue
	}

	// ✅ Commit transaction (releases advisory lock automatically)
	if err = tx.Commit(); err != nil {
		log.Printf("Commit error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Commit failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Trip completed successfully",
		"trip_id": tripUUID,
	})
}

// hashUUIDToInt64 converts UUID to int64 for advisory lock
func hashUUIDToInt64(id uuid.UUID) int64 {
	// Simple hash: XOR first 8 bytes with last 8 bytes
	bytes := id[:]
	var result int64
	for i := 0; i < 8; i++ {
		result ^= int64(bytes[i]) << (i * 8)
		result ^= int64(bytes[i+8]) << (i * 8)
	}
	return result
}

// ============================================================================
// IDEMPOTENCY EXAMPLE
// ============================================================================

// UpdateTripWithIdempotency ensures operation can be safely retried
func (h *TripHandler) UpdateTripWithIdempotency(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var req struct {
		Status         string `json:"status" binding:"required"`
		IdempotencyKey string `json:"idempotency_key" binding:"required"` // ✅ Client-generated unique key
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// ✅ Check if this request was already processed
	var existingResult string
	err = h.DB.QueryRow(`
		SELECT result FROM idempotency_keys 
		WHERE key = $1 AND resource_type = 'trip_status' AND resource_id = $2
	`, req.IdempotencyKey, tripUUID).Scan(&existingResult)

	if err == nil {
		// Already processed - return cached result
		c.JSON(http.StatusOK, gin.H{
			"message":     "Request already processed",
			"cached":      true,
			"result":      existingResult,
			"idempotency": req.IdempotencyKey,
		})
		return
	}

	if err != sql.ErrNoRows {
		log.Printf("Idempotency check error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Idempotency check failed"})
		return
	}

	// Not processed yet - proceed with update
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transaction failed"})
		return
	}
	defer tx.Rollback()

	// Update trip status
	var newVersion int
	err = tx.QueryRow(`
		UPDATE trips 
		SET status = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
		RETURNING version
	`, req.Status, tripUUID).Scan(&newVersion)

	if err != nil {
		log.Printf("Update status error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Update failed"})
		return
	}

	// ✅ Store idempotency key with result
	_, err = tx.Exec(`
		INSERT INTO idempotency_keys (key, resource_type, resource_id, result, created_at)
		VALUES ($1, 'trip_status', $2, $3, CURRENT_TIMESTAMP)
	`, req.IdempotencyKey, tripUUID, fmt.Sprintf(`{"status":"%s","version":%d}`, req.Status, newVersion))

	if err != nil {
		log.Printf("Store idempotency key error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to store idempotency key"})
		return
	}

	if err = tx.Commit(); err != nil {
		log.Printf("Commit error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Commit failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":      req.Status,
		"version":     newVersion,
		"cached":      false,
		"idempotency": req.IdempotencyKey,
		"message":     "Status updated successfully",
	})
}

// ============================================================================
// RETRY WITH EXPONENTIAL BACKOFF
// ============================================================================

// RetryableUpdate wraps an update operation with retry logic
func (h *TripHandler) RetryableUpdate(c *gin.Context, operation func() error) error {
	maxRetries := 3
	baseDelay := 100 * time.Millisecond

	for attempt := 0; attempt < maxRetries; attempt++ {
		err := operation()
		if err == nil {
			return nil
		}

		// Check if error is retryable
		if !isRetryableError(err) {
			return err
		}

		// Exponential backoff
		delay := baseDelay * time.Duration(1<<uint(attempt))
		log.Printf("Retry attempt %d after %v: %v", attempt+1, delay, err)
		time.Sleep(delay)
	}

	return fmt.Errorf("operation failed after %d retries", maxRetries)
}

func isRetryableError(err error) bool {
	// Check for deadlock, lock timeout, serialization failure
	errMsg := err.Error()
	return contains(errMsg, "deadlock") ||
		contains(errMsg, "lock timeout") ||
		contains(errMsg, "serialization failure") ||
		contains(errMsg, "could not serialize")
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && findSubstring(s, substr)
}

func findSubstring(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
