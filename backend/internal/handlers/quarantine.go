package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

// QuarantineHandler handles quarantine item operations
// Quarantine items are damaged or lost goods requiring investigation and resolution
type QuarantineHandler struct {
	db *sql.DB
}

// NewQuarantineHandler creates a new quarantine handler
func NewQuarantineHandler(db *sql.DB) *QuarantineHandler {
	return &QuarantineHandler{db: db}
}

// CreateQuarantineItem creates a new quarantine item
// This is typically called automatically during POD delivery when damaged/lost items are detected
// @Summary Create quarantine item
// @Description Create a quarantine record for damaged or lost items
// @Tags Quarantine
// @Accept json
// @Produce json
// @Param request body models.CreateQuarantineItemRequest true "Quarantine Item"
// @Success 201 {object} models.QuarantineItem
// @Router /api/quarantine-items [post]
func (h *QuarantineHandler) CreateQuarantineItem(c *gin.Context) {
	var req models.CreateQuarantineItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body", "details": err.Error()})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("company_id").(uuid.UUID)

	// Verify warehouse belongs to company
	var warehouseCompanyID uuid.UUID
	err := h.db.QueryRow(`
		SELECT company_id FROM warehouses WHERE id = $1
	`, req.WarehouseID).Scan(&warehouseCompanyID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify warehouse"})
		return
	}

	if warehouseCompanyID != companyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Warehouse does not belong to your company"})
		return
	}

	// Determine initial status based on reason
	// Lost items require investigation, damaged items are pending approval
	status := models.QuarantineStatusPending
	if req.Reason == models.QuarantineReasonLost {
		status = models.QuarantineStatusPendingInvestigation
	}

	// Create quarantine item
	var itemID uuid.UUID
	err = h.db.QueryRow(`
		INSERT INTO quarantine_items (
			company_id, warehouse_id, product_id,
			trip_id, transfer_request_id,
			quantity, unit, reason, description, photos,
			estimated_value, reported_by, status
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id
	`, companyID, req.WarehouseID, req.ProductID,
		req.TripID, req.TransferRequestID,
		req.Quantity, req.Unit, req.Reason, req.Description, pq.Array(req.Photos),
		req.EstimatedValue, userID, status).Scan(&itemID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create quarantine item", "details": err.Error()})
		return
	}

	// Fetch created item with details
	item, err := h.getQuarantineItemByID(itemID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Item created but failed to fetch details"})
		return
	}

	c.JSON(http.StatusCreated, item)
}

// GetQuarantineItems lists quarantine items with filters
// @Summary List quarantine items
// @Description Get list of quarantine items with filters
// @Tags Quarantine
// @Accept json
// @Produce json
// @Param filters query models.QuarantineFilters false "Filters"
// @Success 200 {array} models.QuarantineItem
// @Router /api/quarantine-items [get]
func (h *QuarantineHandler) GetQuarantineItems(c *gin.Context) {
	var filters models.QuarantineFilters
	if err := c.ShouldBindQuery(&filters); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid query parameters"})
		return
	}

	companyID := c.MustGet("company_id").(uuid.UUID)
	filters.CompanyID = &companyID

	// Set defaults
	if filters.Page < 1 {
		filters.Page = 1
	}
	if filters.PageSize < 1 || filters.PageSize > 100 {
		filters.PageSize = 20
	}

	// Build query
	query := `
		SELECT qi.id, qi.company_id, qi.warehouse_id, qi.product_id,
		       qi.trip_id, qi.transfer_request_id,
		       qi.quantity, qi.unit, qi.reason, qi.description,
		       qi.photos, qi.status, qi.estimated_value,
		       qi.insurance_claim_number, qi.reported_by, qi.reported_at,
		       qi.approved_by, qi.approved_at, qi.resolution, qi.resolved_at,
		       qi.created_at, qi.updated_at,
		       w.name as warehouse_name,
		       p.name as product_name, p.code as product_code
		FROM quarantine_items qi
		LEFT JOIN warehouses w ON qi.warehouse_id = w.id
		LEFT JOIN products p ON qi.product_id = p.id
		WHERE qi.company_id = $1
	`

	args := []interface{}{companyID}
	argCount := 1

	// Add filters
	if filters.WarehouseID != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.warehouse_id = $%d", argCount)
		args = append(args, *filters.WarehouseID)
	}

	if filters.ProductID != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.product_id = $%d", argCount)
		args = append(args, *filters.ProductID)
	}

	if filters.TripID != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.trip_id = $%d", argCount)
		args = append(args, *filters.TripID)
	}

	if filters.Status != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.status = $%d", argCount)
		args = append(args, *filters.Status)
	}

	if filters.Reason != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.reason = $%d", argCount)
		args = append(args, *filters.Reason)
	}

	if filters.DateFrom != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.reported_at >= $%d", argCount)
		args = append(args, *filters.DateFrom)
	}

	if filters.DateTo != nil {
		argCount++
		query += fmt.Sprintf(" AND qi.reported_at <= $%d", argCount)
		args = append(args, *filters.DateTo)
	}

	// Order and pagination
	query += " ORDER BY qi.reported_at DESC"
	query += fmt.Sprintf(" LIMIT %d OFFSET %d", filters.PageSize, (filters.Page-1)*filters.PageSize)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch quarantine items"})
		return
	}
	defer rows.Close()

	items := []models.QuarantineItem{}
	for rows.Next() {
		var item models.QuarantineItem
		var warehouseName, productName, productCode string

		err := rows.Scan(
			&item.ID, &item.CompanyID, &item.WarehouseID, &item.ProductID,
			&item.TripID, &item.TransferRequestID,
			&item.Quantity, &item.Unit, &item.Reason, &item.Description,
			pq.Array(&item.Photos), &item.Status, &item.EstimatedValue,
			&item.InsuranceClaimNumber, &item.ReportedBy, &item.ReportedAt,
			&item.ApprovedBy, &item.ApprovedAt, &item.Resolution, &item.ResolvedAt,
			&item.CreatedAt, &item.UpdatedAt,
			&warehouseName, &productName, &productCode,
		)
		if err != nil {
			continue
		}

		// Add joined data
		item.Warehouse = &models.Warehouse{Name: warehouseName}
		item.Product = &models.Product{Name: productName, Code: productCode}

		items = append(items, item)
	}

	c.JSON(http.StatusOK, gin.H{
		"data":      items,
		"page":      filters.Page,
		"page_size": filters.PageSize,
	})
}

// GetQuarantineItem gets a single quarantine item by ID
// @Summary Get quarantine item
// @Description Get quarantine item details
// @Tags Quarantine
// @Accept json
// @Produce json
// @Param id path string true "Item ID"
// @Success 200 {object} models.QuarantineItem
// @Router /api/quarantine-items/{id} [get]
func (h *QuarantineHandler) GetQuarantineItem(c *gin.Context) {
	itemID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid item ID"})
		return
	}

	item, err := h.getQuarantineItemByID(itemID)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Quarantine item not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch item"})
		return
	}

	c.JSON(http.StatusOK, item)
}

// ApproveQuarantine approves quarantine resolution
// @Summary Approve quarantine resolution
// @Description Admin approves how to handle quarantined items (dispose, return, claim insurance)
// @Tags Quarantine
// @Accept json
// @Produce json
// @Param id path string true "Item ID"
// @Param request body models.ApproveQuarantineRequest true "Approval Data"
// @Success 200 {object} models.QuarantineItem
// @Router /api/quarantine-items/{id}/approve [post]
func (h *QuarantineHandler) ApproveQuarantine(c *gin.Context) {
	itemID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid item ID"})
		return
	}

	var req models.ApproveQuarantineRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("company_id").(uuid.UUID)

	// Verify item exists and can be approved
	var currentStatus string
	err = h.db.QueryRow(`
		SELECT status FROM quarantine_items
		WHERE id = $1 AND company_id = $2
	`, itemID, companyID).Scan(&currentStatus)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Quarantine item not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch item"})
		return
	}

	// Check if can be approved
	if currentStatus != models.QuarantineStatusPending && currentStatus != models.QuarantineStatusPendingInvestigation {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Cannot approve item with status: %s", currentStatus)})
		return
	}

	// Determine new status based on action
	var newStatus string
	switch req.Action {
	case "dispose":
		newStatus = models.QuarantineStatusDisposed
	case "return":
		newStatus = models.QuarantineStatusReturned
	case "claim_insurance":
		newStatus = models.QuarantineStatusClaimedInsurance
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid action"})
		return
	}

	// Update item
	_, err = h.db.Exec(`
		UPDATE quarantine_items
		SET status = $1,
		    approved_by = $2,
		    approved_at = $3,
		    resolution = $4,
		    resolved_at = $5,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $6
	`, newStatus, userID, time.Now(), req.Resolution, time.Now(), itemID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to approve quarantine"})
		return
	}

	// TODO: Handle inventory adjustments based on action
	// TODO: Send notifications

	// Fetch updated item
	item, err := h.getQuarantineItemByID(itemID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Item approved but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, item)
}

// UpdateQuarantineItem updates quarantine item details
// @Summary Update quarantine item
// @Description Update quarantine item description, photos, or estimated value
// @Tags Quarantine
// @Accept json
// @Produce json
// @Param id path string true "Item ID"
// @Param request body models.UpdateQuarantineItemRequest true "Update Data"
// @Success 200 {object} models.QuarantineItem
// @Router /api/quarantine-items/{id} [put]
func (h *QuarantineHandler) UpdateQuarantineItem(c *gin.Context) {
	itemID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid item ID"})
		return
	}

	var req models.UpdateQuarantineItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	companyID := c.MustGet("company_id").(uuid.UUID)

	// Build update query dynamically
	query := "UPDATE quarantine_items SET updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{}
	argCount := 0

	if req.Description != nil {
		argCount++
		query += fmt.Sprintf(", description = $%d", argCount)
		args = append(args, *req.Description)
	}

	if req.Photos != nil {
		argCount++
		query += fmt.Sprintf(", photos = $%d", argCount)
		args = append(args, pq.Array(req.Photos))
	}

	if req.EstimatedValue != nil {
		argCount++
		query += fmt.Sprintf(", estimated_value = $%d", argCount)
		args = append(args, *req.EstimatedValue)
	}

	// Add WHERE clause
	argCount++
	query += fmt.Sprintf(" WHERE id = $%d", argCount)
	args = append(args, itemID)

	argCount++
	query += fmt.Sprintf(" AND company_id = $%d", argCount)
	args = append(args, companyID)

	result, err := h.db.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update item"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	// Fetch updated item
	item, err := h.getQuarantineItemByID(itemID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Item updated but failed to fetch details"})
		return
	}

	c.JSON(http.StatusOK, item)
}

// GetQuarantineStats gets quarantine statistics for dashboard
// @Summary Get quarantine statistics
// @Description Get quarantine statistics for company dashboard
// @Tags Quarantine
// @Accept json
// @Produce json
// @Success 200 {object} models.QuarantineStats
// @Router /api/quarantine-items/stats [get]
func (h *QuarantineHandler) GetQuarantineStats(c *gin.Context) {
	companyID := c.MustGet("company_id").(uuid.UUID)

	var stats models.QuarantineStats

	// Get counts by status
	err := h.db.QueryRow(`
		SELECT 
			COUNT(*) as total_items,
			COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_items,
			COUNT(CASE WHEN status = 'pending_investigation' THEN 1 END) as pending_investigation,
			COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_items,
			COUNT(CASE WHEN status IN ('disposed', 'returned', 'claimed_insurance', 'resolved') THEN 1 END) as resolved_items,
			COALESCE(SUM(estimated_value), 0) as total_estimated_value,
			COALESCE(SUM(CASE WHEN status = 'claimed_insurance' THEN estimated_value ELSE 0 END), 0) as insurance_claimed_value,
			COUNT(CASE WHEN reason = 'damaged' THEN 1 END) as damaged_items_count,
			COUNT(CASE WHEN reason = 'lost' THEN 1 END) as lost_items_count,
			COUNT(CASE WHEN reason = 'expired' THEN 1 END) as expired_items_count
		FROM quarantine_items
		WHERE company_id = $1
	`, companyID).Scan(
		&stats.TotalItems,
		&stats.PendingItems,
		&stats.PendingInvestigation,
		&stats.ApprovedItems,
		&stats.ResolvedItems,
		&stats.TotalEstimatedValue,
		&stats.InsuranceClaimedValue,
		&stats.DamagedItemsCount,
		&stats.LostItemsCount,
		&stats.ExpiredItemsCount,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch statistics"})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// Helper function to get quarantine item by ID with all details
func (h *QuarantineHandler) getQuarantineItemByID(itemID uuid.UUID) (*models.QuarantineItem, error) {
	var item models.QuarantineItem

	err := h.db.QueryRow(`
		SELECT qi.id, qi.company_id, qi.warehouse_id, qi.product_id,
		       qi.trip_id, qi.transfer_request_id,
		       qi.quantity, qi.unit, qi.reason, qi.description,
		       qi.photos, qi.status, qi.estimated_value,
		       qi.insurance_claim_number, qi.reported_by, qi.reported_at,
		       qi.approved_by, qi.approved_at, qi.resolution, qi.resolved_at,
		       qi.created_at, qi.updated_at
		FROM quarantine_items qi
		WHERE qi.id = $1
	`, itemID).Scan(
		&item.ID, &item.CompanyID, &item.WarehouseID, &item.ProductID,
		&item.TripID, &item.TransferRequestID,
		&item.Quantity, &item.Unit, &item.Reason, &item.Description,
		pq.Array(&item.Photos), &item.Status, &item.EstimatedValue,
		&item.InsuranceClaimNumber, &item.ReportedBy, &item.ReportedAt,
		&item.ApprovedBy, &item.ApprovedAt, &item.Resolution, &item.ResolvedAt,
		&item.CreatedAt, &item.UpdatedAt,
	)

	if err != nil {
		return nil, err
	}

	return &item, nil
}
