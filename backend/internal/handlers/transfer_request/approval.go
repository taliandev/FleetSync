package transfer_request

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/handlers"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ApproveTransferRequest approves a transfer request with partial approval support
// @Summary Approve transfer request
// @Description Admin approves transfer request, can approve partial quantities (e.g., requested 100, approved 80)
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.ApproveTransferRequestRequest true "Approval Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/approve [post]
func (h *Handler) ApproveTransferRequest(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.ApproveTransferRequestRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body", "details": err.Error()})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	role := c.MustGet("user_role").(string)

	fmt.Printf("📥 [APPROVE REQUEST] RequestID: %s, UserID: %s, Role: %s\n", requestID, userID, role)

	// Only Admin can approve
	if role != "company_admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only Company Admin can approve transfer requests"})
		return
	}

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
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
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	// Check status
	if status != "pending" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot approve request with status: %s", status)})
		return
	}

	// Track if any item has partial approval
	hasPartialApproval := false
	partialItems := []map[string]interface{}{}

	// Process each item
	for _, item := range req.Items {
		// Validate approved <= requested
		if item.ApprovedQuantity > item.RequestedQuantity {
			c.JSON(http.StatusBadRequest, gin.H{
				"error":      "Approved quantity cannot exceed requested quantity",
				"product_id": item.ProductID,
				"requested":  item.RequestedQuantity,
				"approved":   item.ApprovedQuantity,
			})
			return
		}

		// Check if partial
		if item.ApprovedQuantity < item.RequestedQuantity {
			hasPartialApproval = true
			if item.Reason == nil || *item.Reason == "" {
				c.JSON(http.StatusBadRequest, gin.H{
					"error":      "Reason required for partial approval",
					"product_id": item.ProductID,
				})
				return
			}
			partialItems = append(partialItems, map[string]interface{}{
				"product_id": item.ProductID,
				"requested":  item.RequestedQuantity,
				"approved":   item.ApprovedQuantity,
				"reason":     *item.Reason,
			})
		}

		// Update item with approved quantity
		// Use sql.NullString for proper NULL handling in PostgreSQL
		var reasonValue sql.NullString
		if item.Reason != nil && *item.Reason != "" {
			reasonValue = sql.NullString{String: *item.Reason, Valid: true}
		}

		_, err = tx.Exec(`
			UPDATE transfer_request_items
			SET approved_quantity = $1,
			    notes = CASE 
			        WHEN $2::text IS NOT NULL THEN COALESCE(notes, '') || E'\n' || $2::text
			        ELSE notes
			    END,
			    updated_at = CURRENT_TIMESTAMP
			WHERE request_id = $3 AND product_id = $4
		`, item.ApprovedQuantity, reasonValue, requestID, item.ProductID)

		if err != nil {
			fmt.Printf("❌ [APPROVE REQUEST] Failed to update item: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update item"})
			return
		}

		fmt.Printf("✅ [APPROVE REQUEST] Item approved: product=%s, requested=%.2f, approved=%.2f\n",
			item.ProductID, item.RequestedQuantity, item.ApprovedQuantity)
	}

	// Update request status
	// Use sql.NullString for proper NULL handling in PostgreSQL
	var approvalNotesValue sql.NullString
	if req.ApprovalNotes != nil && *req.ApprovalNotes != "" {
		approvalNotesValue = sql.NullString{String: *req.ApprovalNotes, Valid: true}
	}

	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = $1,
		    approved_by = $2,
		    approved_at = $3,
		    approved_quantity_different = $4,
		    approval_notes = $5::text,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $6
	`, "approved", userID, time.Now(), hasPartialApproval, approvalNotesValue, requestID)

	if err != nil {
		fmt.Printf("❌ [APPROVE REQUEST] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update request"})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// 🔔 NOTIFICATION: Notify requester that TR was approved
	var requestedBy uuid.UUID
	var toWarehouseName string
	if h.db.QueryRow(`
		SELECT tr.requested_by, w.name
		FROM transfer_requests tr
		JOIN warehouses w ON tr.to_warehouse_id = w.id
		WHERE tr.id = $1
	`, requestID).Scan(&requestedBy, &toWarehouseName) == nil {
		notifMsg := fmt.Sprintf("Yêu cầu chuyển kho đến %s đã được phê duyệt", toWarehouseName)
		if hasPartialApproval {
			notifMsg += " (một số sản phẩm được phê duyệt số lượng khác)"
		}
		fmt.Printf("📨 [APPROVE REQUEST] Sending notification to requester: %s\n", requestedBy)
		_ = handlers.CreateNotification(h.db, requestedBy, "transfer_request",
			"Yêu cầu chuyển kho đã được phê duyệt",
			notifMsg,
			map[string]interface{}{
				"request_id":       requestID.String(),
				"partial_approval": hasPartialApproval,
				"to_warehouse":     toWarehouseName,
			})
	}

	// 🔔 NOTIFICATION: Notify dispatchers to assign source warehouse
	fmt.Printf("🔔 [APPROVE REQUEST] Querying dispatchers for company: %s\n", companyID)
	dispatcherRows, err := h.db.Query(`
		SELECT id, full_name FROM users 
		WHERE role = 'dispatcher' AND company_id = $1 AND status = 'active'
	`, companyID)
	if err != nil {
		fmt.Printf("❌ [APPROVE REQUEST] Dispatcher query error: %v\n", err)
	}
	if dispatcherRows != nil {
		defer dispatcherRows.Close()
		dispatcherCount := 0
		for dispatcherRows.Next() {
			var dispatcherID uuid.UUID
			var dispatcherName string
			if dispatcherRows.Scan(&dispatcherID, &dispatcherName) == nil {
				dispatcherCount++
				fmt.Printf("   📨 Sending to dispatcher: %s (%s)\n", dispatcherName, dispatcherID)
				err := handlers.CreateNotification(h.db, dispatcherID, "transfer_request",
					"Yêu cầu chuyển kho đã được phê duyệt - Cần phân kho",
					fmt.Sprintf("Yêu cầu chuyển kho đến %s đã được phê duyệt. Vui lòng phân công kho nguồn", toWarehouseName),
					map[string]interface{}{
						"request_id":      requestID.String(),
						"to_warehouse":    toWarehouseName,
						"action_required": true,
					})
				if err != nil {
					fmt.Printf("   ❌ Failed to create notification: %v\n", err)
				} else {
					fmt.Printf("   ✅ Notification created successfully\n")
				}
			}
		}
		fmt.Printf("🔔 [APPROVE REQUEST] Sent to %d dispatchers\n", dispatcherCount)
	}

	// Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventsHandler.EmitEvent(requestID, models.EventTypeApproved, handlers.CreateEventData(map[string]interface{}{
		"approved_by":      userID.String(),
		"partial_approval": hasPartialApproval,
		"partial_items":    partialItems,
		"auto_allocate":    req.AutoAllocate,
	}), &userID)

	fmt.Printf("🎉 [APPROVE REQUEST] SUCCESS! Partial=%v, AutoAllocate=%v\n", hasPartialApproval, req.AutoAllocate)

	// ⭐ Phase 1.5: Auto-allocate if requested
	var allocationResult map[string]interface{}
	if req.AutoAllocate {
		fmt.Printf("🔄 [AUTO-ALLOCATE] Starting allocation for request %s\n", requestID)

		// Call allocation logic (reuse existing V2 handler logic)
		allocationResult = h.performAllocationV2(requestID, companyID)

		if allocationResult != nil {
			fmt.Printf("✅ [AUTO-ALLOCATE] Allocation completed: %v\n", allocationResult["status"])
		} else {
			fmt.Printf("⚠️ [AUTO-ALLOCATE] Allocation failed or no inventory available\n")
		}
	}

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Request approved but failed to fetch details"})
		return
	}

	// Return with partial approval info
	response := gin.H{
		"request":          request,
		"partial_approval": hasPartialApproval,
	}
	if hasPartialApproval {
		response["partial_items"] = partialItems
		response["message"] = "Request approved with partial quantities. Destination warehouse will be notified."
	}

	// Add allocation result if auto-allocated
	if req.AutoAllocate && allocationResult != nil {
		response["allocation"] = allocationResult
		if allocationResult["status"] == models.TransferStatusAllocated {
			response["message"] = "Request approved and inventory allocated successfully"
		} else if allocationResult["status"] == models.TransferStatusPartialAllocated {
			response["message"] = "Request approved with partial inventory allocation"
		}
	}

	c.JSON(http.StatusOK, response)
}

// RejectTransferRequest rejects a transfer request
// @Summary Reject transfer request
// @Description Admin/Dispatcher rejects transfer request
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.RejectTransferRequestRequest true "Rejection Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/reject [post]
func (h *Handler) RejectTransferRequest(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.RejectTransferRequestRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	// Update request status
	result, err := h.db.Exec(`
		UPDATE transfer_requests
		SET status = 'rejected',
		    rejected_by = $1,
		    rejected_at = $2,
		    rejection_reason = $3,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4 AND company_id = $5 AND status = 'pending'
	`, userID, time.Now(), req.RejectionReason, requestID, companyID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reject request"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Request not found or cannot be rejected"})
		return
	}

	// TODO: Send notification

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Request rejected but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, request)
}

// AssignSourceWarehouse assigns source warehouse to a transfer request (Admin/Dispatcher only)
// @Summary Assign source warehouse
// @Description Admin/Dispatcher assigns source warehouse after checking global inventory
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Param request body models.AssignSourceWarehouseRequest true "Assignment Data"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id}/assign-source [post]
func (h *Handler) AssignSourceWarehouse(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Invalid request ID: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.AssignSourceWarehouseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Binding error: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body", "details": err.Error()})
		return
	}

	fmt.Printf("📥 [ASSIGN SOURCE] RequestID: %s, FromWarehouseID: %s\n", requestID, req.FromWarehouseID)

	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	role := c.MustGet("user_role").(string)

	fmt.Printf("👤 [ASSIGN SOURCE] CompanyID: %s, Role: %s\n", companyID, role)

	// Only Admin/Dispatcher can assign source
	if role != "company_admin" && role != "dispatcher" {
		fmt.Printf("❌ [ASSIGN SOURCE] Unauthorized role: %s\n", role)
		c.JSON(http.StatusForbidden, gin.H{"error": "Only Admin/Dispatcher can assign source warehouse"})
		return
	}

	// Start transaction with row-level locking
	tx, err := h.db.Begin()
	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to start transaction: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	fmt.Printf("✅ [ASSIGN SOURCE] Transaction started\n")

	// Lock and verify request
	var toWarehouseID uuid.UUID
	var status string
	var currentFromWarehouseID *uuid.UUID
	err = tx.QueryRow(`
		SELECT from_warehouse_id, to_warehouse_id, status
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&currentFromWarehouseID, &toWarehouseID, &status)

	if err == sql.ErrNoRows {
		fmt.Printf("❌ [ASSIGN SOURCE] Request not found: %s\n", requestID)
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to fetch request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request", "details": err.Error()})
		return
	}

	fmt.Printf("✅ [ASSIGN SOURCE] Request found: status=%s, toWarehouse=%s\n", status, toWarehouseID)

	// Check status - can assign source for pending or approved requests
	if status != "pending" && status != "approved" && status != "allocated" && status != "partial_allocated" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot assign source for request with status: %s. Must be pending, approved, or allocated.", status)})
		return
	}

	// Verify source warehouse belongs to company
	var fromCompanyID uuid.UUID
	err = tx.QueryRow(`
		SELECT company_id FROM warehouses WHERE id = $1
	`, req.FromWarehouseID).Scan(&fromCompanyID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Source warehouse not found"})
		return
	}

	if fromCompanyID != companyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Source warehouse must belong to your company"})
		return
	}

	// Verify from != to
	if req.FromWarehouseID == toWarehouseID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Source and destination warehouse cannot be the same"})
		return
	}

	// Check inventory availability for all items
	rows, err := tx.Query(`
		SELECT product_id, requested_quantity
		FROM transfer_request_items
		WHERE request_id = $1
	`, requestID)
	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to fetch items: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch items", "details": err.Error()})
		return
	}
	defer rows.Close()

	type itemCheck struct {
		ProductID    uuid.UUID
		RequestedQty float64
	}
	itemsToCheck := []itemCheck{}

	for rows.Next() {
		var item itemCheck
		if err := rows.Scan(&item.ProductID, &item.RequestedQty); err != nil {
			continue
		}
		itemsToCheck = append(itemsToCheck, item)
	}
	rows.Close()

	fmt.Printf("✅ [ASSIGN SOURCE] Found %d items to check\n", len(itemsToCheck))

	// Check and update available_at_source for each item
	for i, item := range itemsToCheck {
		var availableQty float64
		err = tx.QueryRow(`
			SELECT COALESCE(quantity - reserved_quantity, 0)
			FROM inventory_items
			WHERE warehouse_id = $1 AND product_id = $2
		`, req.FromWarehouseID, item.ProductID).Scan(&availableQty)

		if err == sql.ErrNoRows {
			availableQty = 0
			fmt.Printf("⚠️  [ASSIGN SOURCE] Item[%d]: No inventory record, ProductID=%s\n", i, item.ProductID)
		} else if err != nil {
			fmt.Printf("❌ [ASSIGN SOURCE] Failed to check inventory: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check inventory", "details": err.Error()})
			return
		} else {
			fmt.Printf("✅ [ASSIGN SOURCE] Item[%d]: ProductID=%s, Available=%.2f, Requested=%.2f\n",
				i, item.ProductID, availableQty, item.RequestedQty)
		}

		// Update item with available_at_source snapshot
		_, err = tx.Exec(`
			UPDATE transfer_request_items
			SET available_at_source = $1,
			    updated_at = CURRENT_TIMESTAMP
			WHERE request_id = $2 AND product_id = $3
		`, int(availableQty), requestID, item.ProductID)

		if err != nil {
			fmt.Printf("❌ [ASSIGN SOURCE] Failed to update item: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update item", "details": err.Error()})
			return
		}
	}

	fmt.Printf("✅ [ASSIGN SOURCE] All items updated\n")

	// Update request with source warehouse
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET from_warehouse_id = $1,
		    approval_notes = $2,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`, req.FromWarehouseID, req.AssignmentNotes, requestID)

	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to update request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to assign source warehouse", "details": err.Error()})
		return
	}

	fmt.Printf("✅ [ASSIGN SOURCE] Request updated with source warehouse\n")

	// Commit transaction
	if err = tx.Commit(); err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to commit: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction", "details": err.Error()})
		return
	}

	fmt.Printf("✅ [ASSIGN SOURCE] Transaction committed\n")

	// 🔔 NOTIFICATION 1: Notify destination warehouse (requester) that source is assigned
	var toWarehouseName, fromWarehouseName string
	var estimatedDelivery string
	h.db.QueryRow(`
		SELECT tw.name, fw.name
		FROM transfer_requests tr
		JOIN warehouses tw ON tr.to_warehouse_id = tw.id
		JOIN warehouses fw ON tr.from_warehouse_id = fw.id
		WHERE tr.id = $1
	`, requestID).Scan(&toWarehouseName, &fromWarehouseName)

	// Estimate delivery time (example: 2-3 days from now)
	estimatedDelivery = time.Now().Add(48 * time.Hour).Format("02/01/2006")

	fmt.Printf("🔔 [ASSIGN SOURCE] Notifying destination warehouse managers...\n")
	destWhRows, _ := h.db.Query(`
		SELECT DISTINCT u.id, u.full_name
		FROM users u
		WHERE u.role IN ('warehouse_manager', 'warehouse_staff')
		AND $1 = ANY(u.warehouse_ids)
		AND u.status = 'active'
	`, toWarehouseID)
	if destWhRows != nil {
		defer destWhRows.Close()
		destCount := 0
		for destWhRows.Next() {
			var whManagerID uuid.UUID
			var whManagerName string
			if destWhRows.Scan(&whManagerID, &whManagerName) == nil {
				destCount++
				fmt.Printf("   📨 Sending to dest WH manager: %s (%s)\n", whManagerName, whManagerID)
				err := handlers.CreateNotification(h.db, whManagerID, "transfer_request",
					"Yêu cầu chuyển kho đã được xử lý",
					fmt.Sprintf("Yêu cầu chuyển kho của bạn đã được phân công. Hàng sẽ được gửi từ %s và dự kiến đến vào %s", 
						fromWarehouseName, estimatedDelivery),
					map[string]interface{}{
						"request_id":          requestID.String(),
						"from_warehouse":      fromWarehouseName,
						"to_warehouse":        toWarehouseName,
						"estimated_delivery":  estimatedDelivery,
					})
				if err != nil {
					fmt.Printf("   ❌ Failed to create notification: %v\n", err)
				} else {
					fmt.Printf("   ✅ Notification created successfully\n")
				}
			}
		}
		fmt.Printf("🔔 [ASSIGN SOURCE] Sent to %d destination WH managers\n", destCount)
	}

	// 🔔 NOTIFICATION 2: Notify source warehouse to prepare goods
	fmt.Printf("🔔 [ASSIGN SOURCE] Notifying source warehouse managers...\n")
	sourceWhRows, _ := h.db.Query(`
		SELECT DISTINCT u.id, u.full_name
		FROM users u
		WHERE u.role IN ('warehouse_manager', 'warehouse_staff')
		AND $1 = ANY(u.warehouse_ids)
		AND u.status = 'active'
	`, req.FromWarehouseID)
	if sourceWhRows != nil {
		defer sourceWhRows.Close()
		sourceCount := 0
		for sourceWhRows.Next() {
			var whManagerID uuid.UUID
			var whManagerName string
			if sourceWhRows.Scan(&whManagerID, &whManagerName) == nil {
				sourceCount++
				fmt.Printf("   📨 Sending to source WH manager: %s (%s)\n", whManagerName, whManagerID)
				
				// Get item count
				var itemCount int
				h.db.QueryRow(`SELECT COUNT(*) FROM transfer_request_items WHERE request_id = $1`, requestID).Scan(&itemCount)
				
				err := handlers.CreateNotification(h.db, whManagerID, "transfer_request",
					"Yêu cầu chuẩn bị hàng chuyển kho",
					fmt.Sprintf("Kho của bạn được chọn làm nguồn cho yêu cầu chuyển kho đến %s. Vui lòng chuẩn bị %d sản phẩm", 
						toWarehouseName, itemCount),
					map[string]interface{}{
						"request_id":     requestID.String(),
						"to_warehouse":   toWarehouseName,
						"from_warehouse": fromWarehouseName,
						"item_count":     itemCount,
						"action_required": true,
					})
				if err != nil {
					fmt.Printf("   ❌ Failed to create notification: %v\n", err)
				} else {
					fmt.Printf("   ✅ Notification created successfully\n")
				}
			}
		}
		fmt.Printf("🔔 [ASSIGN SOURCE] Sent to %d source WH managers\n", sourceCount)
	}

	// Create trip if requested
	var tripID *uuid.UUID
	var tripCode *string
	if req.CreateTrip && req.TripData != nil {
		fmt.Printf("🚚 [ASSIGN SOURCE] Creating trip...\n")

		// Note: This feature is not fully implemented yet
		// The CreateTripFromRequest method expects different parameters
		// For now, we'll skip trip creation and return a warning
		fmt.Printf("⚠️  [ASSIGN SOURCE] Auto trip creation not yet implemented\n")
		
		request, _ := h.getTransferRequestByID(requestID)
		c.JSON(http.StatusOK, gin.H{
			"request": request,
			"warning": "Source assigned successfully, but auto trip creation is not yet implemented. Please create trip manually.",
		})
		return
	}

	// Fetch updated request
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		fmt.Printf("❌ [ASSIGN SOURCE] Failed to fetch updated request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Source assigned but failed to fetch details", "details": err.Error()})
		return
	}

	fmt.Printf("🎉 [ASSIGN SOURCE] SUCCESS! Source assigned to request\n")

	response := gin.H{
		"request": request,
	}
	if tripID != nil {
		response["trip_id"] = tripID
		response["trip_code"] = tripCode
		response["message"] = "Source assigned and trip created successfully"
	}

	c.JSON(http.StatusOK, response)
}
