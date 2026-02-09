package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type UserHandler struct {
	DB *sql.DB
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
		Email     string     `json:"email" binding:"required,email"`
		Password  string     `json:"password" binding:"required,min=6"`
		FullName  string     `json:"full_name" binding:"required"`
		Phone     string     `json:"phone"`
		Role      string     `json:"role" binding:"required,oneof=admin manager driver warehouse_manager company_admin dispatcher"`
		CompanyID *uuid.UUID `json:"company_id"` // Optional: for company_admin, warehouse_manager
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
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

	// Hash password
	passwordHash, err := utils.HashPassword(req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// Insert user
	query := `
		INSERT INTO users (email, password_hash, full_name, phone, role, company_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, 'active')
		RETURNING id, email, full_name, phone, role, company_id, status, created_at
	`

	var user models.User
	var phone *string
	if req.Phone != "" {
		phone = &req.Phone
	}

	err = h.DB.QueryRow(query,
		req.Email, passwordHash, req.FullName, phone, req.Role, req.CompanyID,
	).Scan(
		&user.ID, &user.Email, &user.FullName, &user.Phone,
		&user.Role, &user.CompanyID, &user.Status, &user.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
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
		FullName *string `json:"full_name"`
		Phone    *string `json:"phone"`
		Role     *string `json:"role"`
		Status   *string `json:"status"`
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

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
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

	c.JSON(http.StatusOK, gin.H{"message": "User deleted successfully"})
}
