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

// OutboundConfirmation confirms that goods are ready for pickup at source warehouse
// This is a critical step to prevent drivers from arriving when goods are not prepared
// @Summary Confirm outbound preparation
// @Description Warehouse manager at source confirms goods are ready for pickup
// @Tags Trips
// @Accept json
// @Produce json
// @Param id path string true "Trip ID"
// @Param request body models.OutboundConfirmationRequest true "Confirmation Data"
// @Success 200 {object} map[string]interface{}
// @Router /api/trips/{id}/outbound-confirm [post]
func (h *TripHandler) OutboundConfirmation(c *gin.Context) {
	tripID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var req models.OutboundConfirmationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("company_id").(uuid.UUID)

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Verify trip exists and check status
	var currentStatus string
	var originWarehouseID uuid.UUID
	var transferRequestID *uuid.UUID
	err = tx.QueryRow(`
		SELECT status, origin_warehouse_id, transfer_request_id
		FROM trips
		WHERE id = $1 AND company_id = $2
	`, tripID, companyID).Scan(&currentStatus, &originWarehouseID, &transferRequestID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch trip"})
		return
	}

	// Check if status allows outbound confirmation
	// Can only confirm when trip is assigned (driver accepted)
	if currentStatus != "assigned" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Cannot confirm outbound for trip with status: %s. Trip must be 'assigned'", currentStatus),
		})
		return
	}

	// TODO: Verify user is warehouse manager of origin warehouse
	// This ensures only the source warehouse can confirm outbound

	// Update trip status to ready_for_pickup
	_, err = tx.Exec(`
		UPDATE trips
		SET status = 'ready_for_pickup',
		    outbound_confirmed_by = $1,
		    outbound_confirmed_at = $2,
		    outbound_notes = $3,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
	`, userID, time.Now(), req.OutboundNotes, tripID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update trip"})
		return
	}

	// Update transfer request status if linked
	if transferRequestID != nil {
		_, err = tx.Exec(`
			UPDATE transfer_requests
			SET status = 'outbound_ready',
			    outbound_confirmed_by = $1,
			    outbound_confirmed_at = $2,
			    outbound_notes = $3,
			    updated_at = CURRENT_TIMESTAMP
			WHERE id = $4
		`, userID, time.Now(), req.OutboundNotes, *transferRequestID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update transfer request"})
			return
		}
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// TODO: Send notification to driver: "Hàng đã sẵn sàng, có thể đến lấy"

	c.JSON(http.StatusOK, gin.H{
		"message": "Outbound confirmed successfully",
		"trip_id": tripID,
		"status":  "ready_for_pickup",
	})
}

// RollbackOutbound rolls back outbound confirmation and unreserves inventory
// This is critical when trip is cancelled after goods are prepared but before loading
// @Summary Rollback outbound
// @Description Cancel trip and unreserve inventory (for trips not yet loaded)
// @Tags Trips
// @Accept json
// @Produce json
// @Param id path string true "Trip ID"
// @Param request body models.RollbackOutboundRequest true "Rollback Data"
// @Success 200 {object} map[string]interface{}
// @Router /api/trips/{id}/rollback-outbound [post]
func (h *TripHandler) RollbackOutbound(c *gin.Context) {
	tripID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var req models.RollbackOutboundRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("company_id").(uuid.UUID)

	// ⭐ CRITICAL: Start transaction for data consistency
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Verify trip exists and check status
	var currentStatus string
	var originWarehouseID uuid.UUID
	var transferRequestID *uuid.UUID
	err = tx.QueryRow(`
		SELECT status, origin_warehouse_id, transfer_request_id
		FROM trips
		WHERE id = $1 AND company_id = $2
	`, tripID, companyID).Scan(&currentStatus, &originWarehouseID, &transferRequestID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch trip"})
		return
	}

	// ⭐ CRITICAL: Can only rollback if trip is not yet in progress
	// Once loading starts, inventory has already moved to IN-TRANSIT
	if currentStatus != "ready_for_pickup" && currentStatus != "assigned" && currentStatus != "pending_acceptance" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Cannot rollback trip with status: %s. Only 'ready_for_pickup', 'assigned', or 'pending_acceptance' can be rolled back", currentStatus),
		})
		return
	}

	// If trip is linked to transfer request, unreserve inventory
	if transferRequestID != nil {
		// Get approved items from transfer request
		rows, err := tx.Query(`
			SELECT product_id, approved_quantity
			FROM transfer_request_items
			WHERE request_id = $1 AND approved_quantity IS NOT NULL
		`, *transferRequestID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request items"})
			return
		}
		defer rows.Close()

		// ⭐ CRITICAL: Unreserve inventory for each item
		for rows.Next() {
			var productID uuid.UUID
			var approvedQty float64
			if err := rows.Scan(&productID, &approvedQty); err != nil {
				continue
			}

			// Decrease reserved_quantity (return to available)
			_, err = tx.Exec(`
				UPDATE inventory
				SET reserved_quantity = reserved_quantity - $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, approvedQty, originWarehouseID, productID)

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{
					"error": "Failed to unreserve inventory",
					"product_id": productID,
				})
				return
			}

			// Create audit log for tracking
			_, err = tx.Exec(`
				INSERT INTO audit_logs (
					company_id, user_id, action, entity_type, entity_id,
					details, created_at
				) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
			`, companyID, userID, "OUTBOUND_ROLLBACK", "trip", tripID,
				fmt.Sprintf(`{"product_id": "%s", "quantity": %.2f, "reason": "%s"}`, 
					productID, approvedQty, req.Reason))

			if err != nil {
				// Log error but don't fail the transaction
				fmt.Printf("Warning: Failed to create audit log: %v\n", err)
			}
		}

		// Update transfer request status
		_, err = tx.Exec(`
			UPDATE transfer_requests
			SET status = 'cancelled',
			    trip_id = NULL,
			    updated_at = CURRENT_TIMESTAMP
			WHERE id = $1
		`, *transferRequestID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update transfer request"})
			return
		}
	}

	// Update trip status to cancelled
	_, err = tx.Exec(`
		UPDATE trips
		SET status = 'cancelled',
		    cancelled_reason = $1,
		    cancelled_at = $2,
		    cancelled_by = $3,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
	`, req.Reason, time.Now(), userID, tripID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel trip"})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// TODO: Send notifications to driver, requester, and admin

	c.JSON(http.StatusOK, gin.H{
		"message": "Outbound rolled back successfully",
		"trip_id": tripID,
		"status":  "cancelled",
		"reason":  req.Reason,
		"inventory_unreserved": transferRequestID != nil,
	})
}

// GetPendingOutboundTrips gets trips that need outbound preparation
// @Summary Get pending outbound trips
// @Description Get list of trips waiting for outbound confirmation at source warehouse
// @Tags Trips
// @Accept json
// @Produce json
// @Param warehouse_id query string false "Filter by warehouse ID"
// @Success 200 {array} map[string]interface{}
// @Router /api/trips/pending-outbound [get]
func (h *TripHandler) GetPendingOutboundTrips(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)
	warehouseIDStr := c.Query("warehouse_id")

	query := `
		SELECT t.id, t.trip_code, t.status,
		       t.origin_warehouse_id, t.destination_warehouse_id,
		       t.driver_id, t.vehicle_id,
		       t.scheduled_start_time, t.transfer_request_id,
		       t.created_at,
		       ow.name as origin_warehouse_name,
		       dw.name as destination_warehouse_name,
		       u.full_name as driver_name,
		       v.license_plate as vehicle_plate
		FROM trips t
		LEFT JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		LEFT JOIN users u ON t.driver_id = u.id
		LEFT JOIN vehicles v ON t.vehicle_id = v.id
		WHERE t.company_id = $1
		  AND t.status = 'assigned'
	`

	args := []interface{}{companyID}
	argCount := 1

	// Filter by warehouse if provided
	if warehouseIDStr != "" {
		warehouseID, err := uuid.Parse(warehouseIDStr)
		if err == nil {
			argCount++
			query += fmt.Sprintf(" AND t.origin_warehouse_id = $%d", argCount)
			args = append(args, warehouseID)
		}
	}

	query += " ORDER BY t.scheduled_start_time ASC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch trips"})
		return
	}
	defer rows.Close()

	trips := []map[string]interface{}{}
	for rows.Next() {
		var tripID, originWarehouseID, destWarehouseID uuid.UUID
		var driverID, vehicleID *uuid.UUID
		var transferRequestID *uuid.UUID
		var tripCode, status, originName, destName string
		var driverName, vehiclePlate *string
		var scheduledStartTime, createdAt time.Time

		err := rows.Scan(
			&tripID, &tripCode, &status,
			&originWarehouseID, &destWarehouseID,
			&driverID, &vehicleID,
			&scheduledStartTime, &transferRequestID,
			&createdAt,
			&originName, &destName,
			&driverName, &vehiclePlate,
		)
		if err != nil {
			continue
		}

		trip := map[string]interface{}{
			"id":                     tripID,
			"trip_code":              tripCode,
			"status":                 status,
			"origin_warehouse_id":    originWarehouseID,
			"destination_warehouse_id": destWarehouseID,
			"origin_warehouse_name":  originName,
			"destination_warehouse_name": destName,
			"scheduled_start_time":   scheduledStartTime,
			"transfer_request_id":    transferRequestID,
			"created_at":             createdAt,
		}

		if driverID != nil {
			trip["driver_id"] = *driverID
			trip["driver_name"] = driverName
		}

		if vehicleID != nil {
			trip["vehicle_id"] = *vehicleID
			trip["vehicle_plate"] = vehiclePlate
		}

		trips = append(trips, trip)
	}

	c.JSON(http.StatusOK, gin.H{
		"data": trips,
		"count": len(trips),
	})
}
