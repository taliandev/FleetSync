package transfer_request

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/handlers"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// =====================================================
// PRODUCTION-READY HANDLERS
// =====================================================

// ApproveBusinessOnly approves business need only (no source assignment, no reserve)
// @Summary Approve business need
// @Description Company Admin approves the business need without assigning source
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.ApproveBusinessRequest true "Approval Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/approve-business [post]
func (h *Handler) ApproveBusinessOnly(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Invalid request ID: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.ApproveBusinessRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Binding error: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	role := c.MustGet("user_role").(string)

	fmt.Printf("📥 [APPROVE BUSINESS] RequestID: %s, UserID: %s, Role: %s\n", requestID, userID, role)

	// Only Admin can approve business
	if role != "company_admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only Company Admin can approve business need"})
		return
	}

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Failed to start transaction: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Lock and verify request
	var status string
	err = tx.QueryRow(`
		SELECT status
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&status)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Failed to fetch request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	// Check status
	if status != models.TransferStatusPending {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot approve request with status: %s", status)})
		return
	}

	// Update request status to approved (NO RESERVE)
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1,
		    approved_by = $2,
		    approved_at = $3,
		    approval_notes = $4,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $5
	`, models.TransferStatusApproved, userID, time.Now(), req.ApprovalNotes, requestID)

	if err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to approve request"})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		fmt.Printf("❌ [APPROVE BUSINESS] Failed to commit: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventsHandler.EmitEvent(requestID, models.EventTypeApproved, handlers.CreateEventData(map[string]interface{}{
		"approved_by": userID.String(),
		"notes":       req.ApprovalNotes,
	}), &userID)

	fmt.Printf("✅ [APPROVE BUSINESS] Request approved, waiting for dispatcher\n")

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Request approved but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, request)
}

// StartPick starts picking process and RESERVES inventory atomically
// @Summary Start picking (reserve inventory)
// @Description WH-B starts picking items, reserves inventory atomically to prevent race conditions
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.StartPickRequest true "Pick Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/start-pick [post]
func (h *Handler) StartPick(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.StartPickRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body", "details": err.Error()})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	fmt.Printf("📥 [START PICK] RequestID: %s, IdempotencyKey: %s\n", requestID, req.IdempotencyKey)

	// 1. Check idempotency
	idempotencyHandler := handlers.NewIdempotencyHandler(h.db)
	exists, cachedResponse, err := idempotencyHandler.CheckIdempotency(req.IdempotencyKey, requestID)
	if err != nil {
		fmt.Printf("❌ [START PICK] Idempotency check failed: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Idempotency check failed"})
		return
	}
	if exists {
		fmt.Printf("✅ [START PICK] Idempotent request, returning cached response\n")
		c.JSON(http.StatusOK, cachedResponse)
		return
	}

	// 2. Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// 3. Lock request row
	var status string
	var fromWarehouseID uuid.UUID
	err = tx.QueryRow(`
		SELECT status, from_warehouse_id
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&status, &fromWarehouseID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	// Check status
	if status != models.TransferStatusAssigned {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot start pick for request with status: %s", status)})
		return
	}

	fmt.Printf("✅ [START PICK] Request locked, status=%s, warehouse=%s\n", status, fromWarehouseID)

	// 4. Reserve inventory atomically (CRITICAL SECTION)
	partialFulfillment := false
	for i, item := range req.Items {
		// Lock and reserve inventory in single query
		var rowsAffected int64
		result, err := tx.Exec(`
			UPDATE inventory_items
			SET reserved_quantity = reserved_quantity + $1,
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 
			AND product_id = $3
			AND (quantity - reserved_quantity) >= $1
		`, item.Quantity, fromWarehouseID, item.ProductID)

		if err != nil {
			fmt.Printf("❌ [START PICK] Failed to reserve inventory: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reserve inventory"})
			return
		}

		rowsAffected, _ = result.RowsAffected()
		if rowsAffected == 0 {
			// Insufficient stock - check available
			var available float64
			tx.QueryRow(`
				SELECT COALESCE(quantity - reserved_quantity, 0)
				FROM inventory_items
				WHERE warehouse_id = $1 AND product_id = $2
			`, fromWarehouseID, item.ProductID).Scan(&available)

			fmt.Printf("⚠️  [START PICK] Item[%d]: Insufficient stock, available=%.2f, requested=%.2f\n", 
				i, available, item.Quantity)

			c.JSON(http.StatusBadRequest, gin.H{
				"error":      "Insufficient inventory",
				"product_id": item.ProductID,
				"available":  available,
				"requested":  item.Quantity,
				"message":    "Please use partial fulfillment or reject request",
			})
			return
		}

		fmt.Printf("✅ [START PICK] Item[%d]: Reserved %.2f units of product %s\n", i, item.Quantity, item.ProductID)
	}

	// 5. Update request status to picking
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1,
		    picking_started_at = $2,
		    picking_started_by = $3,
		    partial_fulfillment = $4,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $5
	`, models.TransferStatusPicking, time.Now(), userID, partialFulfillment, requestID)

	if err != nil {
		fmt.Printf("❌ [START PICK] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update request"})
		return
	}

	// 6. Commit transaction
	if err = tx.Commit(); err != nil {
		fmt.Printf("❌ [START PICK] Failed to commit: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	fmt.Printf("✅ [START PICK] Transaction committed, inventory reserved\n")

	// 7. Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventsHandler.EmitEvent(requestID, models.EventTypePickingStarted, handlers.CreateEventData(map[string]interface{}{
		"started_by": userID.String(),
		"items":      req.Items,
	}), &userID)

	// 8. Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Pick started but failed to fetch details"})
		return
	}

	// 9. Store idempotency result
	response := map[string]interface{}{
		"message": "Pick started successfully",
		"request": request,
	}
	idempotencyHandler.StoreIdempotency(req.IdempotencyKey, requestID, "/start-pick", http.StatusOK, response, 24)

	fmt.Printf("🎉 [START PICK] SUCCESS! Inventory reserved\n")
	c.JSON(http.StatusOK, response)
}

// ConfirmReady confirms ready to ship (supports partial fulfillment)
// @Summary Confirm ready to ship
// @Description WH-B confirms items are ready, supports partial fulfillment
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.ConfirmReadyRequest true "Confirmation Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/confirm-ready [post]
func (h *Handler) ConfirmReady(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.ConfirmReadyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	fmt.Printf("📥 [CONFIRM READY] RequestID: %s\n", requestID)

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Lock request
	var status string
	err = tx.QueryRow(`
		SELECT status
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&status)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	// Check status
	if status != models.TransferStatusPicking {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot confirm ready for request with status: %s", status)})
		return
	}

	// Check for partial fulfillment
	hasPartial := false
	for _, item := range req.Items {
		if item.FulfilledQuantity < item.RequestedQuantity {
			hasPartial = true
			if item.Reason == nil || *item.Reason == "" {
				c.JSON(http.StatusBadRequest, gin.H{
					"error":      "Reason required for partial fulfillment",
					"product_id": item.ProductID,
				})
				return
			}
		}

		// Update item with fulfilled quantity
		fulfillmentStatus := models.FulfillmentFull
		if item.FulfilledQuantity == 0 {
			fulfillmentStatus = models.FulfillmentUnfulfilled
		} else if item.FulfilledQuantity < item.RequestedQuantity {
			fulfillmentStatus = models.FulfillmentPartial
		}

		_, err = tx.Exec(`
			UPDATE transfer_request_items
			SET fulfilled_quantity = $1,
			    fulfillment_status = $2,
			    rejection_reason = $3,
			    updated_at = CURRENT_TIMESTAMP
			WHERE request_id = $4 AND product_id = $5
		`, item.FulfilledQuantity, fulfillmentStatus, item.Reason, requestID, item.ProductID)

		if err != nil {
			fmt.Printf("❌ [CONFIRM READY] Failed to update item: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update items"})
			return
		}

		fmt.Printf("✅ [CONFIRM READY] Item: product=%s, fulfilled=%.2f/%.2f, status=%s\n",
			item.ProductID, item.FulfilledQuantity, item.RequestedQuantity, fulfillmentStatus)
	}

	// Update request status
	newStatus := models.TransferStatusReadyToShip
	if hasPartial {
		newStatus = models.TransferStatusPartialReady
	}

	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1,
		    picking_confirmed_at = $2,
		    picking_confirmed_by = $3,
		    partial_fulfillment = $4,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $5
	`, newStatus, time.Now(), userID, hasPartial, requestID)

	if err != nil {
		fmt.Printf("❌ [CONFIRM READY] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update request"})
		return
	}

	// Commit
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventType := models.EventTypeReadyToShip
	if hasPartial {
		eventType = models.EventTypePartialReady
	}
	eventsHandler.EmitEvent(requestID, eventType, handlers.CreateEventData(map[string]interface{}{
		"confirmed_by":        userID.String(),
		"partial_fulfillment": hasPartial,
		"items":               req.Items,
	}), &userID)

	fmt.Printf("🎉 [CONFIRM READY] SUCCESS! Status=%s\n", newStatus)

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Confirmed but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, request)
}

// RejectOutbound rejects outbound and unreserves inventory
// @Summary Reject outbound
// @Description WH-B rejects outbound, unreserves inventory, request goes back to approved for reassignment
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.RejectOutboundRequest true "Rejection Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/reject-outbound [post]
func (h *Handler) RejectOutbound(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.RejectOutboundRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	fmt.Printf("📥 [REJECT OUTBOUND] RequestID: %s, Reason: %s\n", requestID, req.RejectionReason)

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Lock request
	var status string
	var fromWarehouseID uuid.UUID
	var retryCount int
	var rejectionHistoryJSON []byte
	err = tx.QueryRow(`
		SELECT status, from_warehouse_id, retry_count, rejection_history
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&status, &fromWarehouseID, &retryCount, &rejectionHistoryJSON)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	// Check status - can reject from assigned or picking
	if status != models.TransferStatusAssigned && status != models.TransferStatusPicking {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot reject request with status: %s", status)})
		return
	}

	// If picking, need to unreserve inventory
	if status == models.TransferStatusPicking {
		// Get items to unreserve
		rows, err := tx.Query(`
			SELECT product_id, requested_quantity
			FROM transfer_request_items
			WHERE request_id = $1
		`, requestID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch items"})
			return
		}
		defer rows.Close()

		for rows.Next() {
			var productID uuid.UUID
			var quantity float64
			rows.Scan(&productID, &quantity)

			// Unreserve
			_, err = tx.Exec(`
				UPDATE inventory_items
				SET reserved_quantity = reserved_quantity - $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, quantity, fromWarehouseID, productID)

			if err != nil {
				fmt.Printf("❌ [REJECT OUTBOUND] Failed to unreserve: %v\n", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unreserve inventory"})
				return
			}

			fmt.Printf("✅ [REJECT OUTBOUND] Unreserved %.2f units of product %s\n", quantity, productID)
		}
	}

	// Add to rejection history
	var rejectionHistory []models.RejectionRecord
	if len(rejectionHistoryJSON) > 0 {
		json.Unmarshal(rejectionHistoryJSON, &rejectionHistory)
	}

	rejectionHistory = append(rejectionHistory, models.RejectionRecord{
		Timestamp:    time.Now(),
		RejectedBy:   userID,
		WarehouseID:  fromWarehouseID,
		Reason:       req.RejectionReason,
		AvailableQty: req.AvailableQuantities,
	})

	newRejectionHistoryJSON, _ := json.Marshal(rejectionHistory)

	// Update request - back to approved for reassignment
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1,
		    from_warehouse_id = NULL,
		    retry_count = $2,
		    rejection_history = $3,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
	`, models.TransferStatusApproved, retryCount+1, newRejectionHistoryJSON, requestID)

	if err != nil {
		fmt.Printf("❌ [REJECT OUTBOUND] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update request"})
		return
	}

	// Commit
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventsHandler.EmitEvent(requestID, models.EventTypeOutboundRejected, handlers.CreateEventData(map[string]interface{}{
		"rejected_by":         userID.String(),
		"warehouse_id":        fromWarehouseID.String(),
		"reason":              req.RejectionReason,
		"retry_count":         retryCount + 1,
		"available_quantities": req.AvailableQuantities,
	}), &userID)

	fmt.Printf("🎉 [REJECT OUTBOUND] SUCCESS! Request back to approved, retry_count=%d\n", retryCount+1)

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Rejected but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":     "Outbound rejected, request available for reassignment",
		"retry_count": retryCount + 1,
		"request":     request,
	})
}
