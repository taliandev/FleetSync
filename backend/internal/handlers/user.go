package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/services"
	"slog-backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type UserHandler struct {
	DB           *sql.DB
	UsageService *services.UsageService
}

// GetUsers retrieves all users (Admin sees all, Company Admin sees only their company)
func (h *UserHandler) GetUsers(c *gin.Context) {
	role := c.Query("role")
	status := c.Query("status")
	
	// Get current user's role and company from context (set by auth middleware)
	userRole := c.GetString("userRole")
	
	// Get company ID as UUID (not string!)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	query := `
		SELECT id, email, full_name, phone, role, company_id, status, created_at, updated_at
		FROM users
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1
	
	// Company Admin can only see users in their company
	if userRole == "company_admin" && userCompanyID != nil {
		query += fmt.Sprintf(" AND company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if role != "" {
		query += fmt.Sprintf(" AND role = $%d", argPos)
		args = append(args, role)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += " ORDER BY created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	users := []models.User{}
	for rows.Next() {
		var user models.User
		err := rows.Scan(
			&user.ID, &user.Email, &user.FullName, &user.Phone,
			&user.Role, &user.CompanyID, &user.Status, &user.CreatedAt, &user.UpdatedAt,
		)
		if err != nil {
			continue
		}
		users = append(users, user)
	}

	c.JSON(http.StatusOK, users)
}

// GetUser retrieves a single user by ID
func (h *UserHandler) GetUser(c *gin.Context) {
	userID := c.Param("id")
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var user models.User
	query := `
		SELECT id, email, full_name, phone, role, status, created_at, updated_at
		FROM users
		WHERE id = $1
	`
	err = h.DB.QueryRow(query, userUUID).Scan(
		&user.ID, &user.Email, &user.FullName, &user.Phone,
		&user.Role, &user.Status, &user.CreatedAt, &user.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, user)
}

// CreateUser creates a new user (Admin only)
func (h *UserHandler) CreateUser(c *gin.Context) {
	var req struct {
		Email       string     `json:"email" binding:"required,email"`
		Password    string     `json:"password" binding:"required,min=6"`
		FullName    string     `json:"full_name" binding:"required"`
		Phone       string     `json:"phone"`
		Role        string     `json:"role" binding:"required,oneof=admin manager driver warehouse_manager company_admin dispatcher"`
		CompanyID   *uuid.UUID `json:"company_id"`   // Optional: for company_admin, warehouse_manager
		WarehouseID *uuid.UUID `json:"warehouse_id"` // Required for manager role
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	// Normalize email (lowercase, trim) for consistent storage
	req.Email = utils.NormalizeEmail(req.Email)
	
	// Validate email format
	if !utils.ValidateEmail(req.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid email format"})
		return
	}
	
	// Get current user's role and company from context
	userRole := c.GetString("userRole")
	
	// Get company ID as UUID (not string!)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	// Company Admin can only create users in their own company
	if userRole == "company_admin" {
		if userCompanyID == nil {
			c.JSON(http.StatusForbidden, gin.H{"error": "Company admin must have a company"})
			return
		}
		// Force company_id to be the same as the creator's company
		req.CompanyID = userCompanyID
		
		// Company Admin cannot create other company admins or system admins
		if req.Role == "admin" || req.Role == "company_admin" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Cannot create admin or company_admin users"})
			return
		}
	}
	
	// Validate warehouse_id for manager and warehouse_manager roles
	if req.Role == "manager" || req.Role == "warehouse_manager" {
		if req.WarehouseID == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "warehouse_id is required for manager and warehouse_manager roles"})
			return
		}
		
		// Verify warehouse exists and belongs to the same company
		var warehouseCompanyID *uuid.UUID
		var existingManagerID *uuid.UUID
		checkQuery := `
			SELECT company_id, manager_id 
			FROM warehouses 
			WHERE id = $1
		`
		err := h.DB.QueryRow(checkQuery, req.WarehouseID).Scan(&warehouseCompanyID, &existingManagerID)
		
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error checking warehouse"})
			return
		}
		
		// Verify warehouse belongs to the same company
		if req.CompanyID != nil && warehouseCompanyID != nil && *req.CompanyID != *warehouseCompanyID {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Warehouse does not belong to the specified company"})
			return
		}
		
		// Check if warehouse already has a manager (only for manager role, not warehouse_manager)
		if req.Role == "manager" && existingManagerID != nil {
			c.JSON(http.StatusConflict, gin.H{"error": "Warehouse already has a manager assigned"})
			return
		}
	} else {
		// Non-manager roles should not have warehouse_id
		if req.WarehouseID != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Only manager and warehouse_manager roles can have warehouse_id"})
			return
		}
	}

	// Hash password
	passwordHash, err := utils.HashPassword(req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// Start transaction for manager creation (need to update both users and warehouses)
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Insert user
	query := `
		INSERT INTO users (email, password_hash, full_name, phone, role, company_id, warehouse_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
		RETURNING id, email, full_name, phone, role, company_id, warehouse_id, status, created_at
	`

	var user models.User
	var phone *string
	if req.Phone != "" {
		phone = &req.Phone
	}

	var warehouseID *uuid.UUID
	err = tx.QueryRow(query,
		req.Email, passwordHash, req.FullName, phone, req.Role, req.CompanyID, req.WarehouseID,
	).Scan(
		&user.ID, &user.Email, &user.FullName, &user.Phone,
		&user.Role, &user.CompanyID, &warehouseID, &user.Status, &user.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}
	
	// If creating a manager, update warehouse.manager_id
	if req.Role == "manager" && req.WarehouseID != nil {
		updateWarehouseQuery := `
			UPDATE warehouses 
			SET manager_id = $1, updated_at = CURRENT_TIMESTAMP 
			WHERE id = $2
		`
		_, err = tx.Exec(updateWarehouseQuery, user.ID, req.WarehouseID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to assign manager to warehouse"})
			return
		}
	}
	
	// If creating a driver, auto-create driver record
	if req.Role == "driver" {
		// Generate temporary license number
		tempLicenseNumber := fmt.Sprintf("TEMP_%s", user.ID.String()[:8])
		defaultLicenseType := "B" // Default car license
		
		driverQuery := `
			INSERT INTO drivers (
				user_id, full_name, phone, license_number, license_type, 
				status, company_id, hire_date, created_at, updated_at
			) VALUES (
				$1, $2, $3, $4, $5, 'available', $6, CURRENT_DATE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
			)
		`
		
		_, err = tx.Exec(driverQuery,
			user.ID,              // user_id
			req.FullName,         // full_name  
			phone,                // phone
			tempLicenseNumber,    // license_number (temporary)
			defaultLicenseType,   // license_type (default)
			req.CompanyID,        // company_id
		)
		
		if err != nil {
			fmt.Printf("[CreateUser] Failed to create driver record: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create driver profile"})
			return
		}
		
		fmt.Printf("[CreateUser] Auto-created driver record for user %s with temp license %s\n", 
			user.ID, tempLicenseNumber)
	}
	
	// Commit transaction
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Update usage count if user belongs to a company
	if req.CompanyID != nil {
		if err := h.UsageService.IncrementUserCount(*req.CompanyID); err != nil {
			// Log error but don't fail the request
			fmt.Printf("Failed to update usage count: %v\n", err)
		}
	}

	c.JSON(http.StatusCreated, user)
}

// UpdateUser updates user information (Admin and Company Admin)
func (h *UserHandler) UpdateUser(c *gin.Context) {
	userID := c.Param("id")
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}
	
	// Get current user's role and company from context
	userRole := c.GetString("userRole")
	
	// Get company ID as UUID (not string!)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	// Company Admin can only update users in their company
	if userRole == "company_admin" {
		// First, check if the target user belongs to the same company
		var targetUserCompanyID *uuid.UUID
		checkQuery := "SELECT company_id FROM users WHERE id = $1"
		err := h.DB.QueryRow(checkQuery, userUUID).Scan(&targetUserCompanyID)
		
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
			return
		}
		
		// Check if user belongs to the same company
		if targetUserCompanyID == nil || userCompanyID == nil || *targetUserCompanyID != *userCompanyID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Cannot update users from other companies"})
			return
		}
	}

	var req struct {
		FullName    *string `json:"full_name"`
		Phone       *string `json:"phone"`
		Role        *string `json:"role"`
		Status      *string `json:"status"`
		WarehouseID *string `json:"warehouse_id"` // For updating manager's warehouse
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	// Company Admin cannot change role to admin or company_admin
	if userRole == "company_admin" && req.Role != nil {
		if *req.Role == "admin" || *req.Role == "company_admin" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Cannot set role to admin or company_admin"})
			return
		}
	}
	
	// Get current user data to check role
	var currentUserRole string
	var currentWarehouseID *uuid.UUID
	var currentCompanyID *uuid.UUID
	checkQuery := "SELECT role, warehouse_id, company_id FROM users WHERE id = $1"
	err = h.DB.QueryRow(checkQuery, userUUID).Scan(&currentUserRole, &currentWarehouseID, &currentCompanyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get user data"})
		return
	}
	
	// Validate warehouse_id update
	var warehouseUUID *uuid.UUID
	if req.WarehouseID != nil && *req.WarehouseID != "" {
		parsedWarehouseID, err := uuid.Parse(*req.WarehouseID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
			return
		}
		warehouseUUID = &parsedWarehouseID
		
		// Only managers can have warehouse_id
		if currentUserRole != "manager" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Only managers can be assigned to warehouses"})
			return
		}
		
		// Verify warehouse exists and belongs to the same company
		var warehouseCompanyID *uuid.UUID
		var existingManagerID *uuid.UUID
		checkWarehouseQuery := `
			SELECT company_id, manager_id 
			FROM warehouses 
			WHERE id = $1
		`
		err = h.DB.QueryRow(checkWarehouseQuery, warehouseUUID).Scan(&warehouseCompanyID, &existingManagerID)
		
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error checking warehouse"})
			return
		}
		
		// Verify warehouse belongs to the same company
		if currentCompanyID != nil && warehouseCompanyID != nil && *currentCompanyID != *warehouseCompanyID {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Warehouse does not belong to user's company"})
			return
		}
		
		// Check if warehouse already has a different manager
		if existingManagerID != nil && *existingManagerID != userUUID {
			c.JSON(http.StatusConflict, gin.H{"error": "Warehouse already has another manager assigned"})
			return
		}
	}

	// Build update query dynamically
	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.FullName != nil {
		updates = append(updates, fmt.Sprintf("full_name = $%d", argPos))
		args = append(args, *req.FullName)
		argPos++
	}

	if req.Phone != nil {
		updates = append(updates, fmt.Sprintf("phone = $%d", argPos))
		args = append(args, *req.Phone)
		argPos++
	}

	if req.Role != nil {
		updates = append(updates, fmt.Sprintf("role = $%d", argPos))
		args = append(args, *req.Role)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++
	}
	
	if req.WarehouseID != nil {
		updates = append(updates, fmt.Sprintf("warehouse_id = $%d", argPos))
		if *req.WarehouseID == "" {
			args = append(args, nil) // Clear warehouse assignment
		} else {
			args = append(args, warehouseUUID)
		}
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	
	// Use transaction if updating warehouse_id
	needsTransaction := req.WarehouseID != nil
	
	if needsTransaction {
		tx, txErr := h.DB.Begin()
		if txErr != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()
		
		// Update user
		query := "UPDATE users SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
		args = append(args, userUUID)
		
		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
			return
		}
		
		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		
		// Update warehouse.manager_id
		if warehouseUUID != nil {
			// Clear old warehouse assignment if exists
			if currentWarehouseID != nil && *currentWarehouseID != *warehouseUUID {
				clearOldQuery := `
					UPDATE warehouses 
					SET manager_id = NULL, updated_at = CURRENT_TIMESTAMP 
					WHERE id = $1
				`
				_, err = tx.Exec(clearOldQuery, currentWarehouseID)
				if err != nil {
					c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to clear old warehouse assignment"})
					return
				}
			}
			
			// Set new warehouse assignment
			updateWarehouseQuery := `
				UPDATE warehouses 
				SET manager_id = $1, updated_at = CURRENT_TIMESTAMP 
				WHERE id = $2
			`
			_, err = tx.Exec(updateWarehouseQuery, userUUID, warehouseUUID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update warehouse assignment"})
				return
			}
		} else if *req.WarehouseID == "" && currentWarehouseID != nil {
			// Clear warehouse assignment
			clearQuery := `
				UPDATE warehouses 
				SET manager_id = NULL, updated_at = CURRENT_TIMESTAMP 
				WHERE id = $1
			`
			_, err = tx.Exec(clearQuery, currentWarehouseID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to clear warehouse assignment"})
				return
			}
		}
		
		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}
	} else {
		// No transaction needed
		query := "UPDATE users SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
		args = append(args, userUUID)
		
		result, err := h.DB.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
			return
		}
		
		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully"})
}

// DeleteUser deletes a user (Admin and Company Admin)
func (h *UserHandler) DeleteUser(c *gin.Context) {
	userID := c.Param("id")
	userUUID, err := uuid.Parse(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}
	
	// Get current user's role and company from context
	userRole := c.GetString("userRole")
	
	// Get company ID as UUID (not string!)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	// Company Admin can only delete users in their company
	if userRole == "company_admin" {
		// First, check if the target user belongs to the same company
		var targetUserCompanyID *uuid.UUID
		var targetUserRole string
		checkQuery := "SELECT company_id, role FROM users WHERE id = $1"
		err := h.DB.QueryRow(checkQuery, userUUID).Scan(&targetUserCompanyID, &targetUserRole)
		
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
			return
		}
		
		// Check if user belongs to the same company
		if targetUserCompanyID == nil || userCompanyID == nil || *targetUserCompanyID != *userCompanyID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Cannot delete users from other companies"})
			return
		}
		
		// Company Admin cannot delete other company admins or system admins
		if targetUserRole == "admin" || targetUserRole == "company_admin" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Cannot delete admin or company_admin users"})
			return
		}
	}

	// Soft delete by setting status to inactive
	query := "UPDATE users SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	
	// Get user's company_id before deleting for usage update
	var deletedUserCompanyID *uuid.UUID
	h.DB.QueryRow("SELECT company_id FROM users WHERE id = $1", userUUID).Scan(&deletedUserCompanyID)
	
	result, err := h.DB.Exec(query, userUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete user"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// Update usage count if user belonged to a company
	if deletedUserCompanyID != nil {
		if err := h.UsageService.DecrementUserCount(*deletedUserCompanyID); err != nil {
			// Log error but don't fail the request
			fmt.Printf("Failed to update usage count: %v\n", err)
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "User deleted successfully"})
}
