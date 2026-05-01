package transfer_request

import (
	"bytes"
	"database/sql"
	"fmt"
	"io"
	"net/http"

	"slog-backend/internal/handlers"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

// CreateTransferRequest creates a new transfer request (Pull Model - REVISED)
// @Summary Create transfer request
// @Description Warehouse manager creates a request specifying WHAT they need (not WHERE from)
// @Description to_warehouse_id is auto-filled from user's assigned warehouse
// @Description from_warehouse_id will be assigned later by Admin/Dispatcher
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param request body models.CreateTransferRequestRequest true "Transfer Request"
// @Success 201 {object} models.TransferRequest
// @Router /api/transfer-requests [post]
func (h *Handler) CreateTransferRequest(c *gin.Context) {
	// 🔍 DEBUG: Log raw request body
	bodyBytes, _ := c.GetRawData()
	fmt.Printf("📥 [CREATE TRANSFER REQUEST] Raw body: %s\n", string(bodyBytes))

	// Restore body for binding
	c.Request.Body = io.NopCloser(bytes.NewBuffer(bodyBytes))

	var req models.CreateTransferRequestRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		// Log detailed error for debugging
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Binding error: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request body",
			"details": err.Error(),
			"hint":    "Check: priority (urgent/normal/low), items array with product_id, requested_quantity, unit",
		})
		return
	}

	// 🔍 DEBUG: Log parsed request
	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Parsed request: %+v\n", req)
	fmt.Printf("   Items count: %d\n", len(req.Items))
	for i, item := range req.Items {
		fmt.Printf("   Item[%d]: ProductID=%s, Qty=%.2f, Unit=%s\n", i, item.ProductID, item.RequestedQuantity, item.Unit)
	}

	// Validate request
	if err := req.Validate(); err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Validation failed: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error":             err.Error(),
			"validation_failed": true,
		})
		return
	}

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Validation passed\n")

	// Get user info from context
	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	role := c.MustGet("user_role").(string)

	// 🔍 DEBUG: Log user context
	fmt.Printf("👤 [CREATE TRANSFER REQUEST] User context:\n")
	fmt.Printf("   UserID: %s\n", userID)
	fmt.Printf("   CompanyID: %s\n", companyID)
	fmt.Printf("   Role: %s\n", role)

	// REVISED WORKFLOW: Determine to_warehouse_id based on role
	var toWarehouseID uuid.UUID
	var fromWarehouseID *uuid.UUID

	if role == "warehouse_manager" || role == "warehouse_staff" {
		// Warehouse Manager: to_warehouse_id is their assigned warehouse
		// Get user's warehouse assignment
		var warehouseIDs []uuid.UUID
		err := h.db.QueryRow(`
			SELECT warehouse_ids FROM users WHERE id = $1
		`, userID).Scan(pq.Array(&warehouseIDs))

		// 🔍 DEBUG: Log warehouse query result
		fmt.Printf("🏢 [CREATE TRANSFER REQUEST] Warehouse query:\n")
		fmt.Printf("   Error: %v\n", err)
		fmt.Printf("   WarehouseIDs: %v\n", warehouseIDs)

		if err != nil || len(warehouseIDs) == 0 {
			fmt.Printf("❌ [CREATE TRANSFER REQUEST] User not assigned to warehouse\n")
			c.JSON(http.StatusBadRequest, gin.H{"error": "User is not assigned to any warehouse"})
			return
		}

		// Use first warehouse (primary assignment)
		toWarehouseID = warehouseIDs[0]
		fmt.Printf("✅ [CREATE TRANSFER REQUEST] Using warehouse: %s\n", toWarehouseID)

		// from_warehouse_id is NULL - will be assigned by Admin later
		fromWarehouseID = nil

		// Ignore any from_warehouse_id provided in request body
		if req.FromWarehouseID != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Warehouse staff cannot specify source warehouse. Admin will assign it.",
			})
			return
		}

	} else if role == "company_admin" || role == "dispatcher" {
		// Admin/Dispatcher: Can specify both warehouses (for special cases)
		if req.ToWarehouseID == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "to_warehouse_id is required for admin"})
			return
		}
		toWarehouseID = *req.ToWarehouseID
		fromWarehouseID = req.FromWarehouseID // Can be nil or specified
	} else {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized role"})
		return
	}

	// Start transaction for data consistency
	tx, err := h.db.Begin()
	if err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Failed to start transaction: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Transaction started\n")

	// Verify to_warehouse belongs to company
	var toCompanyID uuid.UUID
	err = tx.QueryRow(`
		SELECT company_id FROM warehouses WHERE id = $1
	`, toWarehouseID).Scan(&toCompanyID)
	if err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Warehouse not found: %v\n", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Destination warehouse not found"})
		return
	}

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Warehouse found, CompanyID: %s\n", toCompanyID)

	if toCompanyID != companyID {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Company mismatch: warehouse=%s, user=%s\n", toCompanyID, companyID)
		c.JSON(http.StatusForbidden, gin.H{"error": "Warehouse must belong to your company"})
		return
	}

	// If from_warehouse_id is provided, verify it belongs to company
	if fromWarehouseID != nil {
		var fromCompanyID uuid.UUID
		err = tx.QueryRow(`
			SELECT company_id FROM warehouses WHERE id = $1
		`, *fromWarehouseID).Scan(&fromCompanyID)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Source warehouse not found"})
			return
		}

		if fromCompanyID != companyID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Warehouses must belong to your company"})
			return
		}
	}

	// Create transfer request
	var requestID uuid.UUID
	err = tx.QueryRow(`
		INSERT INTO transfer_requests (
			company_id, from_warehouse_id, to_warehouse_id,
			requested_by, request_type, priority,
			required_by_date, request_notes, status
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id
	`, companyID, fromWarehouseID, toWarehouseID,
		userID, "pull", req.Priority,
		req.RequiredByDate, req.RequestNotes, "pending").Scan(&requestID)

	if err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Failed to insert request: %v\n", err)
		fmt.Printf("   SQL params: companyID=%s, fromWarehouseID=%v, toWarehouseID=%s\n", companyID, fromWarehouseID, toWarehouseID)
		fmt.Printf("   userID=%s, priority=%s, requiredByDate=%v\n", userID, req.Priority, req.RequiredByDate)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create transfer request", "details": err.Error()})
		return
	}

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Request created with ID: %s\n", requestID)

	// Create transfer request items
	// NOTE: No inventory check yet since source warehouse not assigned
	for _, item := range req.Items {
		// Insert item with available_at_source = NULL (will be set when source assigned)
		_, err = tx.Exec(`
			INSERT INTO transfer_request_items (
				request_id, product_id, requested_quantity, unit, notes
			) VALUES ($1, $2, $3, $4, $5)
		`, requestID, item.ProductID, item.RequestedQuantity, item.Unit, item.Notes)

		if err != nil {
			fmt.Printf("❌ [CREATE TRANSFER REQUEST] Failed to insert item: %v\n", err)
			fmt.Printf("   Item: ProductID=%s, Qty=%.2f, Unit=%s\n", item.ProductID, item.RequestedQuantity, item.Unit)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create request items", "details": err.Error()})
			return
		}
	}

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] %d items inserted\n", len(req.Items))

	// Commit transaction
	if err = tx.Commit(); err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Failed to commit: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	fmt.Printf("✅ [CREATE TRANSFER REQUEST] Transaction committed\n")

	// Get warehouse name for notifications
	var toWarehouseName string
	h.db.QueryRow(`SELECT name FROM warehouses WHERE id = $1`, toWarehouseID).Scan(&toWarehouseName)
	fmt.Printf("📍 [CREATE TRANSFER REQUEST] Warehouse name: %s\n", toWarehouseName)

	// Send notification to dispatcher for source assignment
	fmt.Printf("🔔 [CREATE TRANSFER REQUEST] Querying dispatchers for company: %s\n", companyID)
	dispatcherRows, err := h.db.Query(`
		SELECT id, full_name, role FROM users WHERE role = 'dispatcher' AND company_id = $1 AND status = 'active'
	`, companyID)
	if err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Dispatcher query error: %v\n", err)
	}
	if dispatcherRows != nil {
		defer dispatcherRows.Close()
		dispatcherCount := 0
		for dispatcherRows.Next() {
			var dispatcherID uuid.UUID
			var dispatcherName, dispatcherRole string
			if dispatcherRows.Scan(&dispatcherID, &dispatcherName, &dispatcherRole) == nil {
				dispatcherCount++
				fmt.Printf("   📨 Sending to dispatcher: %s (%s) - %s\n", dispatcherName, dispatcherRole, dispatcherID)
				err := handlers.CreateNotification(h.db, dispatcherID, "transfer_request",
					"Yêu cầu chuyển kho mới",
					fmt.Sprintf("Yêu cầu chuyển kho mới đến %s với %d sản phẩm. Vui lòng phân công kho nguồn", 
						toWarehouseName, len(req.Items)),
					map[string]interface{}{
						"request_id": requestID.String(),
						"to_warehouse": toWarehouseName,
						"item_count": len(req.Items),
						"priority": req.Priority,
						"action_required": true,
					})
				if err != nil {
					fmt.Printf("   ❌ Failed to create notification: %v\n", err)
				} else {
					fmt.Printf("   ✅ Notification created successfully\n")
				}
			}
		}
		fmt.Printf("🔔 [CREATE TRANSFER REQUEST] Sent to %d dispatchers\n", dispatcherCount)
	}

	// If created by warehouse_manager/staff, also notify company_admin
	if role == "warehouse_manager" || role == "warehouse_staff" {
		fmt.Printf("🔔 [CREATE TRANSFER REQUEST] Querying company_admins for company: %s\n", companyID)
		adminRows, err := h.db.Query(`
			SELECT id, full_name, role FROM users WHERE role = 'company_admin' AND company_id = $1 AND status = 'active'
		`, companyID)
		if err != nil {
			fmt.Printf("❌ [CREATE TRANSFER REQUEST] Admin query error: %v\n", err)
		}
		if adminRows != nil {
			defer adminRows.Close()
			adminCount := 0
			for adminRows.Next() {
				var adminID uuid.UUID
				var adminName, adminRole string
				if adminRows.Scan(&adminID, &adminName, &adminRole) == nil {
					adminCount++
					fmt.Printf("   📨 Sending to admin: %s (%s) - %s\n", adminName, adminRole, adminID)
					err := handlers.CreateNotification(h.db, adminID, "transfer_request",
						"Yêu cầu chuyển kho mới từ kho",
						fmt.Sprintf("Kho %s yêu cầu chuyển %d sản phẩm. Ưu tiên: %s", 
							toWarehouseName, len(req.Items), req.Priority),
						map[string]interface{}{
							"request_id": requestID.String(),
							"to_warehouse": toWarehouseName,
							"item_count": len(req.Items),
							"priority": req.Priority,
						})
					if err != nil {
						fmt.Printf("   ❌ Failed to create notification: %v\n", err)
					} else {
						fmt.Printf("   ✅ Notification created successfully\n")
					}
				}
			}
			fmt.Printf("🔔 [CREATE TRANSFER REQUEST] Sent to %d admins\n", adminCount)
		}
	}

	// Fetch created request with details
	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		fmt.Printf("❌ [CREATE TRANSFER REQUEST] Failed to fetch created request: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Request created but failed to fetch details"})
		return
	}

	fmt.Printf("🎉 [CREATE TRANSFER REQUEST] SUCCESS! Request #%s created\n", request.RequestNumber)

	c.JSON(http.StatusCreated, request)
}

// GetTransferRequests lists transfer requests with filters
// @Summary List transfer requests
// @Description Get list of transfer requests with filters
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param filters query models.TransferRequestFilters false "Filters"
// @Success 200 {array} models.TransferRequest
// @Router /api/transfer-requests [get]
func (h *Handler) GetTransferRequests(c *gin.Context) {
	var filters models.TransferRequestFilters
	if err := c.ShouldBindQuery(&filters); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid query parameters"})
		return
	}

	companyID := c.MustGet("userCompanyID").(uuid.UUID)
	filters.CompanyID = &companyID

	// Set defaults
	if filters.Page < 1 {
		filters.Page = 1
	}
	if filters.PageSize < 1 || filters.PageSize > 100 {
		filters.PageSize = 20
	}

	// Build query with warehouse names
	query := `
		SELECT tr.id, tr.company_id, tr.request_number,
		       tr.from_warehouse_id, tr.to_warehouse_id,
		       tr.requested_by, tr.request_type, tr.priority,
		       tr.requested_date, tr.required_by_date,
		       tr.status, tr.approved_by, tr.approved_at,
		       tr.trip_id, tr.created_at, tr.updated_at,
		       fw.name as from_warehouse_name, fw.address as from_warehouse_address,
		       tw.name as to_warehouse_name, tw.address as to_warehouse_address
		FROM transfer_requests tr
		LEFT JOIN warehouses fw ON tr.from_warehouse_id = fw.id
		LEFT JOIN warehouses tw ON tr.to_warehouse_id = tw.id
		WHERE tr.company_id = $1
	`

	args := []interface{}{companyID}
	argCount := 1

	// Add filters
	if filters.Status != nil {
		argCount++
		query += fmt.Sprintf(" AND tr.status = $%d", argCount)
		args = append(args, *filters.Status)
	}

	if filters.Priority != nil {
		argCount++
		query += fmt.Sprintf(" AND tr.priority = $%d", argCount)
		args = append(args, *filters.Priority)
	}

	if filters.FromWarehouseID != nil {
		argCount++
		query += fmt.Sprintf(" AND tr.from_warehouse_id = $%d", argCount)
		args = append(args, *filters.FromWarehouseID)
	}

	if filters.ToWarehouseID != nil {
		argCount++
		query += fmt.Sprintf(" AND tr.to_warehouse_id = $%d", argCount)
		args = append(args, *filters.ToWarehouseID)
	}

	// Order and pagination
	query += " ORDER BY tr.created_at DESC"
	query += fmt.Sprintf(" LIMIT %d OFFSET %d", filters.PageSize, (filters.Page-1)*filters.PageSize)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch requests"})
		return
	}
	defer rows.Close()

	requests := []models.TransferRequest{}
	for rows.Next() {
		var req models.TransferRequest
		var fromWarehouseName, fromWarehouseAddress, toWarehouseName, toWarehouseAddress sql.NullString
		
		err := rows.Scan(
			&req.ID, &req.CompanyID, &req.RequestNumber,
			&req.FromWarehouseID, &req.ToWarehouseID,
			&req.RequestedBy, &req.RequestType, &req.Priority,
			&req.RequestedDate, &req.RequiredByDate,
			&req.Status, &req.ApprovedBy, &req.ApprovedAt,
			&req.TripID, &req.CreatedAt, &req.UpdatedAt,
			&fromWarehouseName, &fromWarehouseAddress,
			&toWarehouseName, &toWarehouseAddress,
		)
		if err != nil {
			continue
		}
		
		// Populate warehouse objects if data exists
		if req.FromWarehouseID != nil && fromWarehouseName.Valid {
			req.FromWarehouse = &models.Warehouse{
				ID:      *req.FromWarehouseID,
				Name:    fromWarehouseName.String,
				Address: fromWarehouseAddress.String,
			}
		}
		
		if toWarehouseName.Valid {
			req.ToWarehouse = &models.Warehouse{
				ID:      req.ToWarehouseID,
				Name:    toWarehouseName.String,
				Address: toWarehouseAddress.String,
			}
		}
		
		requests = append(requests, req)
	}

	c.JSON(http.StatusOK, gin.H{
		"data":      requests,
		"page":      filters.Page,
		"page_size": filters.PageSize,
	})
}

// GetTransferRequest gets a single transfer request by ID
// @Summary Get transfer request
// @Description Get transfer request details with items
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Request ID"
// @Success 200 {object} models.TransferRequest
// @Router /api/transfer-requests/{id} [get]
func (h *Handler) GetTransferRequest(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	request, err := h.getTransferRequestByID(requestID)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch request"})
		return
	}

	c.JSON(http.StatusOK, request)
}

// getTransferRequestByID is a helper function to get transfer request by ID with all details
func (h *Handler) getTransferRequestByID(requestID uuid.UUID) (*models.TransferRequest, error) {
	var req models.TransferRequest

	// Get request
	err := h.db.QueryRow(`
		SELECT id, company_id, request_number,
		       from_warehouse_id, to_warehouse_id,
		       requested_by, request_type, priority,
		       requested_date, required_by_date,
		       status, approved_by, approved_at,
		       approved_quantity_different,
		       rejected_by, rejected_at, rejection_reason,
		       trip_id, request_notes, approval_notes,
		       created_at, updated_at
		FROM transfer_requests
		WHERE id = $1
	`, requestID).Scan(
		&req.ID, &req.CompanyID, &req.RequestNumber,
		&req.FromWarehouseID, &req.ToWarehouseID,
		&req.RequestedBy, &req.RequestType, &req.Priority,
		&req.RequestedDate, &req.RequiredByDate,
		&req.Status, &req.ApprovedBy, &req.ApprovedAt,
		&req.ApprovedQuantityDifferent,
		&req.RejectedBy, &req.RejectedAt, &req.RejectionReason,
		&req.TripID, &req.RequestNotes, &req.ApprovalNotes,
		&req.CreatedAt, &req.UpdatedAt,
	)

	if err != nil {
		return nil, err
	}

	// Get items
	rows, err := h.db.Query(`
		SELECT tri.id, tri.request_id, tri.product_id,
		       tri.requested_quantity, tri.approved_quantity,
		       tri.loaded_quantity, tri.delivered_quantity,
		       tri.damaged_quantity, tri.lost_quantity,
		       tri.unit, tri.available_at_source,
		       tri.damage_reason, tri.damage_photos,
		       tri.notes, tri.created_at, tri.updated_at,
		       p.name, p.code, p.category
		FROM transfer_request_items tri
		LEFT JOIN products p ON tri.product_id = p.id
		WHERE tri.request_id = $1
		ORDER BY tri.created_at
	`, requestID)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []models.TransferRequestItem{}
	for rows.Next() {
		var item models.TransferRequestItem
		var product models.Product
		err := rows.Scan(
			&item.ID, &item.RequestID, &item.ProductID,
			&item.RequestedQuantity, &item.ApprovedQuantity,
			&item.LoadedQuantity, &item.DeliveredQuantity,
			&item.DamagedQuantity, &item.LostQuantity,
			&item.Unit, &item.AvailableAtSource,
			&item.DamageReason, pq.Array(&item.DamagePhotos),
			&item.Notes, &item.CreatedAt, &item.UpdatedAt,
			&product.Name, &product.Code, &product.Category,
		)
		if err != nil {
			continue
		}
		item.Product = &product
		items = append(items, item)
	}

	req.Items = items

	return &req, nil
}
