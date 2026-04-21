package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type ProductHandler struct {
	DB *sql.DB
}

// GetProducts retrieves all products with optional filters
func (h *ProductHandler) GetProducts(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	status := c.Query("status")
	category := c.Query("category")
	search := c.Query("search")

	query := `
		SELECT id, name, code, description, category, unit, unit_price, 
		       min_stock_level, max_stock_level, status, created_at, updated_at
		FROM products
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company (NULL company_id means shared/global products)
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND (company_id = $%d OR company_id IS NULL)", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if category != "" {
		query += fmt.Sprintf(" AND category = $%d", argPos)
		args = append(args, category)
		argPos++
	}

	if search != "" {
		query += fmt.Sprintf(" AND (name ILIKE $%d OR code ILIKE $%d OR description ILIKE $%d)", argPos, argPos, argPos)
		args = append(args, "%"+search+"%")
		argPos++
	}

	query += " ORDER BY name ASC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	products := []models.Product{}
	for rows.Next() {
		var product models.Product
		err := rows.Scan(
			&product.ID, &product.Name, &product.Code, &product.Description,
			&product.Category, &product.Unit, &product.UnitPrice,
			&product.MinStockLevel, &product.MaxStockLevel,
			&product.Status, &product.CreatedAt, &product.UpdatedAt,
		)
		if err != nil {
			continue
		}
		products = append(products, product)
	}

	c.JSON(http.StatusOK, products)
}

// GetProduct retrieves a single product by ID
func (h *ProductHandler) GetProduct(c *gin.Context) {
	productID := c.Param("id")
	productUUID, err := uuid.Parse(productID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID sản phẩm không hợp lệ"})
		return
	}

	var product models.Product
	query := `
		SELECT id, name, code, description, category, unit, unit_price,
		       min_stock_level, max_stock_level, status, created_at, updated_at
		FROM products
		WHERE id = $1
	`

	err = h.DB.QueryRow(query, productUUID).Scan(
		&product.ID, &product.Name, &product.Code, &product.Description,
		&product.Category, &product.Unit, &product.UnitPrice,
		&product.MinStockLevel, &product.MaxStockLevel,
		&product.Status, &product.CreatedAt, &product.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy sản phẩm"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	c.JSON(http.StatusOK, product)
}

// CreateProduct creates a new product
func (h *ProductHandler) CreateProduct(c *gin.Context) {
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

	var req models.CreateProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if code already exists within company
	var exists bool
	err := h.DB.QueryRow("SELECT EXISTS(SELECT 1 FROM products WHERE code = $1 AND (company_id = $2 OR company_id IS NULL))", 
		req.Code, *userCompanyID).Scan(&exists)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra mã sản phẩm"})
		return
	}
	if exists {
		c.JSON(http.StatusConflict, gin.H{"error": "Mã sản phẩm đã tồn tại"})
		return
	}

	query := `
		INSERT INTO products (company_id, name, code, description, category, unit, unit_price, min_stock_level, max_stock_level, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
		RETURNING id, name, code, description, category, unit, unit_price, min_stock_level, max_stock_level, status, created_at, updated_at
	`

	var product models.Product
	err = h.DB.QueryRow(query,
		*userCompanyID, req.Name, req.Code, req.Description, req.Category, req.Unit,
		req.UnitPrice, req.MinStockLevel, req.MaxStockLevel,
	).Scan(
		&product.ID, &product.Name, &product.Code, &product.Description,
		&product.Category, &product.Unit, &product.UnitPrice,
		&product.MinStockLevel, &product.MaxStockLevel,
		&product.Status, &product.CreatedAt, &product.UpdatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Mã sản phẩm đã tồn tại"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể tạo sản phẩm"})
		return
	}

	c.JSON(http.StatusCreated, product)
}

// UpdateProduct updates product information
func (h *ProductHandler) UpdateProduct(c *gin.Context) {
	productID := c.Param("id")
	productUUID, err := uuid.Parse(productID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID sản phẩm không hợp lệ"})
		return
	}

	var req struct {
		Name          *string  `json:"name"`
		Description   *string  `json:"description"`
		Category      *string  `json:"category"`
		Unit          *string  `json:"unit"`
		UnitPrice     *float64 `json:"unit_price"`
		MinStockLevel *int     `json:"min_stock_level"`
		MaxStockLevel *int     `json:"max_stock_level"`
		Status        *string  `json:"status"`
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

	if req.Description != nil {
		updates = append(updates, fmt.Sprintf("description = $%d", argPos))
		args = append(args, *req.Description)
		argPos++
	}

	if req.Category != nil {
		updates = append(updates, fmt.Sprintf("category = $%d", argPos))
		args = append(args, *req.Category)
		argPos++
	}

	if req.Unit != nil {
		updates = append(updates, fmt.Sprintf("unit = $%d", argPos))
		args = append(args, *req.Unit)
		argPos++
	}

	if req.UnitPrice != nil {
		updates = append(updates, fmt.Sprintf("unit_price = $%d", argPos))
		args = append(args, *req.UnitPrice)
		argPos++
	}

	if req.MinStockLevel != nil {
		updates = append(updates, fmt.Sprintf("min_stock_level = $%d", argPos))
		args = append(args, *req.MinStockLevel)
		argPos++
	}

	if req.MaxStockLevel != nil {
		updates = append(updates, fmt.Sprintf("max_stock_level = $%d", argPos))
		args = append(args, *req.MaxStockLevel)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Không có trường nào để cập nhật"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	query := "UPDATE products SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, productUUID)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật sản phẩm"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy sản phẩm"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Cập nhật sản phẩm thành công"})
}

// DeleteProduct soft deletes a product
func (h *ProductHandler) DeleteProduct(c *gin.Context) {
	productID := c.Param("id")
	productUUID, err := uuid.Parse(productID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID sản phẩm không hợp lệ"})
		return
	}

	// Soft delete by setting status to inactive
	query := "UPDATE products SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	result, err := h.DB.Exec(query, productUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể xóa sản phẩm"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy sản phẩm"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Xóa sản phẩm thành công"})
}

// GetProductCategories retrieves unique product categories
func (h *ProductHandler) GetProductCategories(c *gin.Context) {
	query := `
		SELECT DISTINCT category 
		FROM products 
		WHERE category IS NOT NULL AND category != ''
		ORDER BY category
	`

	rows, err := h.DB.Query(query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	categories := []string{}
	for rows.Next() {
		var category string
		if err := rows.Scan(&category); err == nil {
			categories = append(categories, category)
		}
	}

	c.JSON(http.StatusOK, categories)
}
