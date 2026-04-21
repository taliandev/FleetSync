package handlers

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type WarehouseHandler struct {
	DB           *sql.DB
	UsageService *services.UsageService
}

// GetWarehouses retrieves all warehouses
func (h *WarehouseHandler) GetWarehouses(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	status := c.Query("status")
	region := c.Query("region")
	managerID := c.Query("manager_id")

	query := `
		SELECT id, name, code, address, latitude, longitude, contact_person, contact_phone, status, 
		       region, manager_id, total_capacity, capacity_unit, current_utilization, created_at, updated_at, company_id
		FROM warehouses
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if region != "" {
		query += fmt.Sprintf(" AND region = $%d", argPos)
		args = append(args, region)
		argPos++
	}

	if managerID != "" {
		query += fmt.Sprintf(" AND manager_id = $%d", argPos)
		args = append(args, managerID)
		argPos++
	}

	query += " ORDER BY created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	warehouses := []models.Warehouse{}
	for rows.Next() {
		var warehouse models.Warehouse
		var companyID *uuid.UUID
		err := rows.Scan(
			&warehouse.ID, &warehouse.Name, &warehouse.Code, &warehouse.Address,
			&warehouse.Latitude, &warehouse.Longitude, &warehouse.ContactPerson,
			&warehouse.ContactPhone, &warehouse.Status,
			&warehouse.Region, &warehouse.ManagerID,
			&warehouse.TotalCapacity, &warehouse.CapacityUnit, &warehouse.CurrentUtilization,
			&warehouse.CreatedAt, &warehouse.UpdatedAt, &companyID,
		)
		if err != nil {
			continue
		}
		warehouses = append(warehouses, warehouse)
	}

	c.JSON(http.StatusOK, warehouses)
}

// GetWarehouse retrieves a single warehouse by ID
func (h *WarehouseHandler) GetWarehouse(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	var warehouse models.Warehouse
	query := `
		SELECT id, name, code, address, latitude, longitude, contact_person, contact_phone, status,
		       region, manager_id, total_capacity, capacity_unit, current_utilization, created_at, updated_at
		FROM warehouses
		WHERE id = $1
	`
	err = h.DB.QueryRow(query, warehouseUUID).Scan(
		&warehouse.ID, &warehouse.Name, &warehouse.Code, &warehouse.Address,
		&warehouse.Latitude, &warehouse.Longitude, &warehouse.ContactPerson,
		&warehouse.ContactPhone, &warehouse.Status,
		&warehouse.Region, &warehouse.ManagerID,
		&warehouse.TotalCapacity, &warehouse.CapacityUnit, &warehouse.CurrentUtilization,
		&warehouse.CreatedAt, &warehouse.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, warehouse)
}

// CreateWarehouse creates a new warehouse (Admin only)
func (h *WarehouseHandler) CreateWarehouse(c *gin.Context) {
	fmt.Println("⚠️ [OLD] Using OLD CreateWarehouse handler WITHOUT atomic quota check")
	
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	if userCompanyID == nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Company ID required"})
		return
	}

	var req models.CreateWarehouseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Auto-detect region based on latitude if not provided
	region := req.Region
	if region == nil || *region == "" {
		detectedRegion := detectRegion(req.Latitude)
		region = &detectedRegion
	}

	query := `
		INSERT INTO warehouses (name, code, address, latitude, longitude, contact_person, contact_phone, region, manager_id, status, company_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10)
		RETURNING id, name, code, address, latitude, longitude, contact_person, contact_phone, region, manager_id, status, created_at
	`

	var warehouse models.Warehouse
	err := h.DB.QueryRow(query,
		req.Name, req.Code, req.Address, req.Latitude, req.Longitude,
		req.ContactPerson, req.ContactPhone, region, req.ManagerID, *userCompanyID,
	).Scan(
		&warehouse.ID, &warehouse.Name, &warehouse.Code, &warehouse.Address,
		&warehouse.Latitude, &warehouse.Longitude, &warehouse.ContactPerson,
		&warehouse.ContactPhone, &warehouse.Region, &warehouse.ManagerID,
		&warehouse.Status, &warehouse.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Warehouse code already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create warehouse"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil {
		go func() {
			if err := h.UsageService.IncrementWarehouseCount(*userCompanyID); err != nil {
				log.Printf("Failed to increment warehouse count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusCreated, warehouse)
}

// detectRegion auto-detects region based on latitude
func detectRegion(latitude float64) string {
	if latitude > 20 {
		return "north" // North Vietnam (Hanoi area)
	} else if latitude >= 15 && latitude <= 20 {
		return "central" // Central Vietnam
	} else {
		return "south" // South Vietnam (Ho Chi Minh area)
	}
}

// UpdateWarehouse updates warehouse information (Admin only)
func (h *WarehouseHandler) UpdateWarehouse(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	var req struct {
		Name               *string  `json:"name"`
		Address            *string  `json:"address"`
		Latitude           *float64 `json:"latitude"`
		Longitude          *float64 `json:"longitude"`
		ContactPerson      *string  `json:"contact_person"`
		ContactPhone       *string  `json:"contact_phone"`
		Status             *string  `json:"status"`
		Region             *string  `json:"region"`
		ManagerID          *string  `json:"manager_id"`
		TotalCapacity      *float64 `json:"total_capacity"`
		CapacityUnit       *string  `json:"capacity_unit"`
		CurrentUtilization *float64 `json:"current_utilization"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.Name != nil {
		updates = append(updates, fmt.Sprintf("name = $%d", argPos))
		args = append(args, *req.Name)
		argPos++
	}

	if req.Address != nil {
		updates = append(updates, fmt.Sprintf("address = $%d", argPos))
		args = append(args, *req.Address)
		argPos++
	}

	if req.Latitude != nil {
		updates = append(updates, fmt.Sprintf("latitude = $%d", argPos))
		args = append(args, *req.Latitude)
		argPos++
	}

	if req.Longitude != nil {
		updates = append(updates, fmt.Sprintf("longitude = $%d", argPos))
		args = append(args, *req.Longitude)
		argPos++
	}

	if req.ContactPerson != nil {
		updates = append(updates, fmt.Sprintf("contact_person = $%d", argPos))
		args = append(args, *req.ContactPerson)
		argPos++
	}

	if req.ContactPhone != nil {
		updates = append(updates, fmt.Sprintf("contact_phone = $%d", argPos))
		args = append(args, *req.ContactPhone)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++
	}

	if req.TotalCapacity != nil {
		updates = append(updates, fmt.Sprintf("total_capacity = $%d", argPos))
		args = append(args, *req.TotalCapacity)
		argPos++
	}

	if req.CapacityUnit != nil {
		updates = append(updates, fmt.Sprintf("capacity_unit = $%d", argPos))
		args = append(args, *req.CapacityUnit)
		argPos++
	}

	if req.CurrentUtilization != nil {
		updates = append(updates, fmt.Sprintf("current_utilization = $%d", argPos))
		args = append(args, *req.CurrentUtilization)
		argPos++
	}

	if req.Region != nil {
		updates = append(updates, fmt.Sprintf("region = $%d", argPos))
		args = append(args, *req.Region)
		argPos++
	}

	if req.ManagerID != nil {
		// Verify manager exists, has correct role, and belongs to same company
		var managerRole string
		var managerCompanyID *uuid.UUID
		var existingWarehouseID *uuid.UUID
		checkQuery := `
			SELECT role, company_id, warehouse_id 
			FROM users 
			WHERE id = $1
		`
		err := h.DB.QueryRow(checkQuery, req.ManagerID).Scan(&managerRole, &managerCompanyID, &existingWarehouseID)
		
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Manager not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error checking manager"})
			return
		}
		
		// Verify manager has correct role
		if managerRole != "manager" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "User is not a manager"})
			return
		}
		
		// Verify manager belongs to same company
		if userCompanyID != nil && managerCompanyID != nil && *userCompanyID != *managerCompanyID {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Manager does not belong to your company"})
			return
		}
		
		// Check if manager is already assigned to another warehouse
		if existingWarehouseID != nil && *existingWarehouseID != warehouseUUID {
			c.JSON(http.StatusConflict, gin.H{"error": "Manager is already assigned to another warehouse"})
			return
		}
		
		// Start transaction to update both tables
		tx, txErr := h.DB.Begin()
		if txErr != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()
		
		// Update warehouse.manager_id
		updates = append(updates, fmt.Sprintf("manager_id = $%d", argPos))
		args = append(args, *req.ManagerID)
		argPos++
		
		// We'll also update user.warehouse_id after the warehouse update
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")

	// Check if we're updating manager_id (need transaction)
	needsTransaction := req.ManagerID != nil
	
	if needsTransaction {
		// Use transaction
		tx, txErr := h.DB.Begin()
		if txErr != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()
		
		// Update warehouse
		query := "UPDATE warehouses SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
		args = append(args, warehouseUUID)
		argPos++

		if userCompanyID != nil {
			query += fmt.Sprintf(" AND company_id = $%d", argPos)
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update warehouse"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
			return
		}
		
		// Update user.warehouse_id
		updateUserQuery := `
			UPDATE users 
			SET warehouse_id = $1, updated_at = CURRENT_TIMESTAMP 
			WHERE id = $2
		`
		_, err = tx.Exec(updateUserQuery, warehouseUUID, req.ManagerID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update manager's warehouse assignment"})
			return
		}
		
		// Commit transaction
		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}
	} else {
		// No transaction needed
		query := "UPDATE warehouses SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
		args = append(args, warehouseUUID)
		argPos++

		if userCompanyID != nil {
			query += fmt.Sprintf(" AND company_id = $%d", argPos)
			args = append(args, *userCompanyID)
		}

		result, err := h.DB.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update warehouse"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Warehouse updated successfully"})
}

// DeleteWarehouse deletes a warehouse (Admin only)
func (h *WarehouseHandler) DeleteWarehouse(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	// Soft delete by setting status to inactive with company isolation
	query := "UPDATE warehouses SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	args := []interface{}{warehouseUUID}
	
	if userCompanyID != nil {
		query += " AND company_id = $2"
		args = append(args, *userCompanyID)
	}
	
	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete warehouse"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil && userCompanyID != nil {
		go func() {
			if err := h.UsageService.DecrementWarehouseCount(*userCompanyID); err != nil {
				log.Printf("Failed to decrement warehouse count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusOK, gin.H{"message": "Warehouse deleted successfully"})
}

// GetWarehouseStats retrieves real-time warehouse statistics
func (h *WarehouseHandler) GetWarehouseStats(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	stats := make(map[string]interface{})

	// Total products
	var totalProducts int
	h.DB.QueryRow(`
		SELECT COUNT(DISTINCT product_id) 
		FROM inventory_items 
		WHERE warehouse_id = $1
	`, warehouseUUID).Scan(&totalProducts)
	stats["total_products"] = totalProducts

	// Total, reserved, and available quantities
	var totalQty, reservedQty, availableQty int
	h.DB.QueryRow(`
		SELECT 
			COALESCE(SUM(quantity), 0),
			COALESCE(SUM(reserved_quantity), 0),
			COALESCE(SUM(available_quantity), 0)
		FROM inventory_items 
		WHERE warehouse_id = $1
	`, warehouseUUID).Scan(&totalQty, &reservedQty, &availableQty)
	stats["total_quantity"] = totalQty
	stats["reserved_quantity"] = reservedQty
	stats["available_quantity"] = availableQty

	// Low stock count
	var lowStockCount int
	h.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM inventory_items i
		INNER JOIN products p ON i.product_id = p.id
		WHERE i.warehouse_id = $1 
		AND i.quantity <= p.min_stock_level
		AND p.status = 'active'
	`, warehouseUUID).Scan(&lowStockCount)
	stats["low_stock_count"] = lowStockCount

	// Out of stock count
	var outOfStockCount int
	h.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM inventory_items 
		WHERE warehouse_id = $1 AND quantity = 0
	`, warehouseUUID).Scan(&outOfStockCount)
	stats["out_of_stock_count"] = outOfStockCount

	// Recent movements (last 24 hours)
	var recentMovements int
	h.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM stock_movements 
		WHERE warehouse_id = $1 
		AND created_at >= NOW() - INTERVAL '24 hours'
	`, warehouseUUID).Scan(&recentMovements)
	stats["recent_movements"] = recentMovements

	c.JSON(http.StatusOK, stats)
}
