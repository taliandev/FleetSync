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

type InventoryHandler struct {
	DB *sql.DB
}

// GetInventoryByWarehouse retrieves inventory for a specific warehouse
func (h *InventoryHandler) GetInventoryByWarehouse(c *gin.Context) {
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
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID kho không hợp lệ"})
		return
	}

	// Verify warehouse belongs to company
	if userCompanyID != nil {
		var warehouseCompanyID uuid.UUID
		err := h.DB.QueryRow("SELECT company_id FROM warehouses WHERE id = $1", warehouseUUID).Scan(&warehouseCompanyID)
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Kho không tồn tại"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
			return
		}
		if warehouseCompanyID != *userCompanyID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Kho không thuộc công ty của bạn"})
			return
		}
	}

	lowStock := c.Query("low_stock") == "true"

	query := `
		SELECT 
			i.id, i.warehouse_id, i.product_id, i.quantity, i.reserved_quantity, 
			i.available_quantity, i.location, i.last_counted_at, i.last_counted_by,
			i.notes, i.created_at, i.updated_at,
			p.id, p.name, p.code, p.description, p.category, p.unit, p.unit_price,
			p.min_stock_level, p.max_stock_level, p.status
		FROM inventory_items i
		INNER JOIN products p ON i.product_id = p.id
		WHERE i.warehouse_id = $1
	`

	if lowStock {
		query += " AND i.quantity <= p.min_stock_level"
	}

	query += " ORDER BY p.name ASC"

	rows, err := h.DB.Query(query, warehouseUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	items := []models.InventoryItem{}
	for rows.Next() {
		var item models.InventoryItem
		var product models.Product

		err := rows.Scan(
			&item.ID, &item.WarehouseID, &item.ProductID, &item.Quantity,
			&item.ReservedQuantity, &item.AvailableQuantity, &item.Location,
			&item.LastCountedAt, &item.LastCountedBy, &item.Notes,
			&item.CreatedAt, &item.UpdatedAt,
			&product.ID, &product.Name, &product.Code, &product.Description,
			&product.Category, &product.Unit, &product.UnitPrice,
			&product.MinStockLevel, &product.MaxStockLevel, &product.Status,
		)
		if err != nil {
			continue
		}

		item.Product = &product
		items = append(items, item)
	}

	c.JSON(http.StatusOK, items)
}

// AddInventoryItem adds a new product to warehouse inventory
func (h *InventoryHandler) AddInventoryItem(c *gin.Context) {
	// Get company ID from context
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	if userCompanyID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Company ID không tồn tại"})
		return
	}

	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID kho không hợp lệ"})
		return
	}

	// Verify warehouse belongs to company
	var warehouseCompanyID uuid.UUID
	err = h.DB.QueryRow("SELECT company_id FROM warehouses WHERE id = $1", warehouseUUID).Scan(&warehouseCompanyID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Kho không tồn tại"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	if warehouseCompanyID != *userCompanyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Kho không thuộc công ty của bạn"})
		return
	}

	var req struct {
		ProductID      uuid.UUID `json:"product_id" binding:"required"`
		Quantity       int       `json:"quantity" binding:"required,min=0"`
		MinStockLevel  int       `json:"min_stock_level" binding:"required,min=0"`
		MaxStockLevel  *int      `json:"max_stock_level"`
		Location       *string   `json:"location"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate product exists and belongs to company (or is shared)
	var productName string
	err = h.DB.QueryRow(`
		SELECT name FROM products 
		WHERE id = $1 AND status = 'active' 
		AND (company_id = $2 OR company_id IS NULL)
	`, req.ProductID, *userCompanyID).Scan(&productName)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Sản phẩm không tồn tại hoặc không hoạt động"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra sản phẩm"})
		return
	}

	// Check if inventory item already exists
	var existingID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT id FROM inventory_items 
		WHERE warehouse_id = $1 AND product_id = $2
	`, warehouseUUID, req.ProductID).Scan(&existingID)

	if err == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Sản phẩm đã tồn tại trong kho. Vui lòng sử dụng chức năng điều chỉnh tồn kho."})
		return
	}

	if err != sql.ErrNoRows {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra tồn kho"})
		return
	}

	// Start transaction to update both inventory and product
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể bắt đầu transaction"})
		return
	}
	defer tx.Rollback()

	// Insert new inventory item with company_id
	inventoryID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO inventory_items (
			id, company_id, warehouse_id, product_id, quantity, reserved_quantity, location
		) VALUES ($1, $2, $3, $4, $5, 0, $6)
	`, inventoryID, *userCompanyID, warehouseUUID, req.ProductID, req.Quantity, req.Location)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể thêm sản phẩm vào kho"})
		return
	}

	// Update product min/max stock levels if provided
	if req.MinStockLevel > 0 || req.MaxStockLevel != nil {
		_, err = tx.Exec(`
			UPDATE products 
			SET min_stock_level = $1, max_stock_level = $2
			WHERE id = $3
		`, req.MinStockLevel, req.MaxStockLevel, req.ProductID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật mức tồn kho"})
			return
		}
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể hoàn tất thêm sản phẩm"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": fmt.Sprintf("Đã thêm %s vào kho", productName),
		"id": inventoryID,
	})
}

// AdjustStock adjusts inventory quantity (in/out/adjustment)
func (h *InventoryHandler) AdjustStock(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID kho không hợp lệ"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.StockAdjustmentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể bắt đầu transaction"})
		return
	}
	defer tx.Rollback()

	// Check if inventory item exists
	var currentQty int
	err = tx.QueryRow(`
		SELECT quantity FROM inventory_items 
		WHERE warehouse_id = $1 AND product_id = $2
	`, warehouseUUID, req.ProductID).Scan(&currentQty)

	if err == sql.ErrNoRows {
		// Create new inventory item if doesn't exist
		if req.Quantity < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Không thể giảm số lượng khi chưa có tồn kho"})
			return
		}

		_, err = tx.Exec(`
			INSERT INTO inventory_items (warehouse_id, product_id, quantity)
			VALUES ($1, $2, $3)
		`, warehouseUUID, req.ProductID, req.Quantity)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể tạo tồn kho"})
			return
		}
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra tồn kho"})
		return
	} else {
		// Update existing inventory
		newQty := currentQty + req.Quantity

		if newQty < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Số lượng tồn kho không đủ"})
			return
		}

		_, err = tx.Exec(`
			UPDATE inventory_items 
			SET quantity = $1, updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, newQty, warehouseUUID, req.ProductID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật tồn kho"})
			return
		}
	}

	// Log stock movement
	movementType := "in"
	if req.Quantity < 0 {
		movementType = "out"
	}

	var totalCost *float64
	if req.UnitCost != nil {
		cost := *req.UnitCost * float64(abs(req.Quantity))
		totalCost = &cost
	}

	_, err = tx.Exec(`
		INSERT INTO stock_movements (
			warehouse_id, product_id, movement_type, quantity,
			reason, notes, unit_cost, total_cost, created_by
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
	`, warehouseUUID, req.ProductID, movementType, abs(req.Quantity),
		req.Reason, req.Notes, req.UnitCost, totalCost, userUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể ghi log"})
		return
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể hoàn tất transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Điều chỉnh tồn kho thành công"})
}

// GetStockMovements retrieves stock movement history
func (h *InventoryHandler) GetStockMovements(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	warehouseID := c.Query("warehouse_id")
	productID := c.Query("product_id")
	movementType := c.Query("type")

	query := `
		SELECT 
			sm.id, sm.warehouse_id, sm.product_id, sm.movement_type, sm.quantity,
			sm.from_warehouse_id, sm.to_warehouse_id, sm.trip_id, sm.reference_number,
			sm.unit_cost, sm.total_cost, sm.reason, sm.notes, sm.created_by, sm.created_at,
			p.name, p.code, p.unit,
			w.name as warehouse_name,
			u.full_name as created_by_name
		FROM stock_movements sm
		INNER JOIN products p ON sm.product_id = p.id
		INNER JOIN warehouses w ON sm.warehouse_id = w.id
		INNER JOIN users u ON sm.created_by = u.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND sm.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if warehouseID != "" {
		warehouseUUID, err := uuid.Parse(warehouseID)
		if err == nil {
			query += fmt.Sprintf(" AND sm.warehouse_id = $%d", argPos)
			args = append(args, warehouseUUID)
			argPos++
		}
	}

	if productID != "" {
		productUUID, err := uuid.Parse(productID)
		if err == nil {
			query += fmt.Sprintf(" AND sm.product_id = $%d", argPos)
			args = append(args, productUUID)
			argPos++
		}
	}

	if movementType != "" {
		query += fmt.Sprintf(" AND sm.movement_type = $%d", argPos)
		args = append(args, movementType)
		argPos++
	}

	query += " ORDER BY sm.created_at DESC LIMIT 100"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	movements := []map[string]interface{}{}
	for rows.Next() {
		var movement models.StockMovement
		var productName, productCode, productUnit, warehouseName, createdByName string

		err := rows.Scan(
			&movement.ID, &movement.WarehouseID, &movement.ProductID, &movement.MovementType,
			&movement.Quantity, &movement.FromWarehouseID, &movement.ToWarehouseID,
			&movement.TripID, &movement.ReferenceNumber, &movement.UnitCost, &movement.TotalCost,
			&movement.Reason, &movement.Notes, &movement.CreatedBy, &movement.CreatedAt,
			&productName, &productCode, &productUnit, &warehouseName, &createdByName,
		)
		if err != nil {
			continue
		}

		movementData := map[string]interface{}{
			"id":               movement.ID,
			"warehouse_id":     movement.WarehouseID,
			"warehouse_name":   warehouseName,
			"product_id":       movement.ProductID,
			"product_name":     productName,
			"product_code":     productCode,
			"product_unit":     productUnit,
			"movement_type":    movement.MovementType,
			"quantity":         movement.Quantity,
			"unit_cost":        movement.UnitCost,
			"total_cost":       movement.TotalCost,
			"reason":           movement.Reason,
			"notes":            movement.Notes,
			"created_by":       movement.CreatedBy,
			"created_by_name":  createdByName,
			"created_at":       movement.CreatedAt,
		}

		movements = append(movements, movementData)
	}

	c.JSON(http.StatusOK, movements)
}

// GetLowStockItems retrieves items below minimum stock level
func (h *InventoryHandler) GetLowStockItems(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	query := `
		SELECT 
			i.id, i.warehouse_id, i.product_id, i.quantity, i.available_quantity,
			p.name, p.code, p.min_stock_level, p.unit,
			w.name as warehouse_name
		FROM inventory_items i
		INNER JOIN products p ON i.product_id = p.id
		INNER JOIN warehouses w ON i.warehouse_id = w.id
		WHERE i.quantity <= p.min_stock_level
		AND p.status = 'active'
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND i.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	query += " ORDER BY (p.min_stock_level - i.quantity) DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	items := []map[string]interface{}{}
	for rows.Next() {
		var itemID, warehouseID, productID uuid.UUID
		var quantity, availableQuantity, minStockLevel int
		var productName, productCode, productUnit, warehouseName string

		err := rows.Scan(
			&itemID, &warehouseID, &productID, &quantity, &availableQuantity,
			&productName, &productCode, &minStockLevel, &productUnit, &warehouseName,
		)
		if err != nil {
			continue
		}

		item := map[string]interface{}{
			"id":                 itemID,
			"warehouse_id":       warehouseID,
			"warehouse_name":     warehouseName,
			"product_id":         productID,
			"product_name":       productName,
			"product_code":       productCode,
			"product_unit":       productUnit,
			"quantity":           quantity,
			"available_quantity": availableQuantity,
			"min_stock_level":    minStockLevel,
			"shortage":           minStockLevel - quantity,
		}

		items = append(items, item)
	}

	c.JSON(http.StatusOK, items)
}

// CycleCount performs physical inventory count
func (h *InventoryHandler) CycleCount(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID kho không hợp lệ"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req struct {
		ProductID     uuid.UUID `json:"product_id" binding:"required"`
		CountedQty    int       `json:"counted_qty" binding:"required"`
		Notes         *string   `json:"notes"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get current quantity
	var currentQty int
	err = h.DB.QueryRow(`
		SELECT quantity FROM inventory_items 
		WHERE warehouse_id = $1 AND product_id = $2
	`, warehouseUUID, req.ProductID).Scan(&currentQty)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy tồn kho"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Calculate variance
	variance := req.CountedQty - currentQty

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể bắt đầu transaction"})
		return
	}
	defer tx.Rollback()

	// Update inventory
	_, err = tx.Exec(`
		UPDATE inventory_items 
		SET quantity = $1, last_counted_at = $2, last_counted_by = $3, updated_at = CURRENT_TIMESTAMP
		WHERE warehouse_id = $4 AND product_id = $5
	`, req.CountedQty, time.Now(), userUUID, warehouseUUID, req.ProductID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật tồn kho"})
		return
	}

	// Log adjustment if there's variance
	if variance != 0 {
		movementType := "adjustment"
		reason := fmt.Sprintf("Kiểm kê định kỳ - Chênh lệch: %d", variance)

		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				warehouse_id, product_id, movement_type, quantity,
				reason, notes, created_by
			) VALUES ($1, $2, $3, $4, $5, $6, $7)
		`, warehouseUUID, req.ProductID, movementType, abs(variance),
			reason, req.Notes, userUUID)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể ghi log"})
			return
		}
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể hoàn tất transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":      "Kiểm kê thành công",
		"current_qty":  currentQty,
		"counted_qty":  req.CountedQty,
		"variance":     variance,
	})
}

// Helper function
func abs(n int) int {
	if n < 0 {
		return -n
	}
	return n
}


// GetInventoryByWarehouseQuery retrieves inventory using warehouse_id from query parameter
// This is an alias for backward compatibility with frontend calls using ?warehouse_id=...
func (h *InventoryHandler) GetInventoryByWarehouseQuery(c *gin.Context) {
	warehouseID := c.Query("warehouse_id")
	if warehouseID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "warehouse_id query parameter is required"})
		return
	}
	
	// Set the warehouse ID as a URL parameter so the main handler can process it
	c.Params = append(c.Params, gin.Param{Key: "id", Value: warehouseID})
	
	// Call the main handler
	h.GetInventoryByWarehouse(c)
}
