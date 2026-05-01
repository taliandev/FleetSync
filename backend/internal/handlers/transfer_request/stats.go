package transfer_request

import (
	"database/sql"
	"fmt"
	"net/http"

	"slog-backend/internal/handlers"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CancelTransferRequest - Cancel a transfer request
// @Summary Cancel transfer request
// @Description Cancel a pending or approved transfer request
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Transfer Request ID"
// @Param body body object true "Cancellation reason"
// @Success 200 {object} map[string]interface{}
// @Router /api/transfer-requests/{id}/cancel [post]
func (h *Handler) CancelTransferRequest(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req struct {
		Reason string `json:"reason" binding:"required,min=10"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cancellation reason required (min 10 characters)"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Get transfer request with lock
	var status string
	var fromWarehouseID uuid.UUID
	var requestNumber string
	err = tx.QueryRow(`
		SELECT status, from_warehouse_id, request_number
		FROM transfer_requests
		WHERE id = $1 AND company_id = $2
		FOR UPDATE
	`, requestID, companyID).Scan(&status, &fromWarehouseID, &requestNumber)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get transfer request"})
		return
	}

	// Validate status
	if status != "pending" && status != "approved" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only cancel pending or approved requests"})
		return
	}

	// If approved, need to unreserve inventory
	if status == "approved" {
		rows, err := tx.Query(`
			SELECT product_id, approved_quantity
			FROM transfer_request_items
			WHERE request_id = $1
		`, requestID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get request items"})
			return
		}
		defer rows.Close()

		for rows.Next() {
			var productID uuid.UUID
			var quantity int
			if err := rows.Scan(&productID, &quantity); err != nil {
				continue
			}

			// Unreserve inventory
			_, err = tx.Exec(`
				UPDATE inventory_items
				SET reserved_quantity = reserved_quantity - $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, quantity, fromWarehouseID, productID)

			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unreserve inventory"})
				return
			}
		}
	}

	// Update request status
	_, err = tx.Exec(`
		UPDATE transfer_requests
		SET status = 'cancelled',
		    cancelled_by = $1,
		    cancelled_at = CURRENT_TIMESTAMP,
		    cancellation_reason = $2,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`, userID, req.Reason, requestID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel request"})
		return
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Send notification
	var requestedBy uuid.UUID
	err = h.db.QueryRow(`
		SELECT requested_by FROM transfer_requests WHERE id = $1
	`, requestID).Scan(&requestedBy)
	
	if err == nil && requestedBy != uuid.Nil {
		_ = handlers.CreateNotification(h.db, requestedBy, "transfer_request",
			"Yêu cầu chuyển kho đã bị hủy",
			fmt.Sprintf("Yêu cầu chuyển kho %s đã bị hủy: %s", requestNumber, req.Reason),
			map[string]interface{}{
				"request_id": requestID.String(),
				"reason":     req.Reason,
			})
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Transfer request cancelled successfully",
		"request_number": requestNumber,
	})
}

// GetTransferRequestStats - Get statistics for transfer requests
// @Summary Get transfer request statistics
// @Description Get statistics for transfer requests by warehouse
// @Tags Transfer Requests
// @Produce json
// @Param warehouse_id query string false "Warehouse ID"
// @Success 200 {object} map[string]interface{}
// @Router /api/transfer-requests/stats [get]
func (h *Handler) GetTransferRequestStats(c *gin.Context) {
	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	warehouseIDStr := c.Query("warehouse_id")

	query := `
		SELECT 
			COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
			COUNT(*) FILTER (WHERE status = 'approved') as approved_count,
			COUNT(*) FILTER (WHERE status = 'fulfilling') as fulfilling_count,
			COUNT(*) FILTER (WHERE status = 'completed') as completed_count,
			COUNT(*) FILTER (WHERE status = 'rejected') as rejected_count,
			COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled_count,
			COUNT(*) as total_count
		FROM transfer_requests
		WHERE company_id = $1
	`

	args := []interface{}{companyID}

	if warehouseIDStr != "" {
		warehouseID, err := uuid.Parse(warehouseIDStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse_id"})
			return
		}
		query += " AND (from_warehouse_id = $2 OR to_warehouse_id = $2)"
		args = append(args, warehouseID)
	}

	var stats struct {
		PendingCount    int `json:"pending_count"`
		ApprovedCount   int `json:"approved_count"`
		FulfillingCount int `json:"fulfilling_count"` // Phase 1 Fix: renamed from in_transit
		CompletedCount  int `json:"completed_count"`
		RejectedCount   int `json:"rejected_count"`
		CancelledCount  int `json:"cancelled_count"`
		TotalCount      int `json:"total_count"`
	}

	err := h.db.QueryRow(query, args...).Scan(
		&stats.PendingCount,
		&stats.ApprovedCount,
		&stats.FulfillingCount,
		&stats.CompletedCount,
		&stats.RejectedCount,
		&stats.CancelledCount,
		&stats.TotalCount,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get statistics"})
		return
	}

	c.JSON(http.StatusOK, stats)
}
