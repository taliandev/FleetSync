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

type CompanyHandler struct {
	DB *sql.DB
}

// GetCompanies retrieves all companies (admin only)
func (h *CompanyHandler) GetCompanies(c *gin.Context) {
	status := c.Query("status")

	query := `
		SELECT id, name, code, business_type, address, phone, email, website,
		       subscription_plan, subscription_status, subscription_starts_at, subscription_expires_at,
		       logo_url, tax_id, status, created_at, updated_at
		FROM companies
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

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

	companies := []models.Company{}
	for rows.Next() {
		var company models.Company
		err := rows.Scan(
			&company.ID, &company.Name, &company.Code, &company.BusinessType,
			&company.Address, &company.Phone, &company.Email, &company.Website,
			&company.SubscriptionPlan, &company.SubscriptionStatus,
			&company.SubscriptionStartsAt, &company.SubscriptionExpiresAt,
			&company.LogoURL, &company.TaxID, &company.Status,
			&company.CreatedAt, &company.UpdatedAt,
		)
		if err != nil {
			continue
		}
		companies = append(companies, company)
	}

	c.JSON(http.StatusOK, companies)
}

// GetCompany retrieves a single company
func (h *CompanyHandler) GetCompany(c *gin.Context) {
	companyID := c.Param("id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	var company models.Company
	query := `
		SELECT id, name, code, business_type, address, phone, email, website,
		       subscription_plan, subscription_status, subscription_starts_at, subscription_expires_at,
		       logo_url, tax_id, status, created_at, updated_at
		FROM companies
		WHERE id = $1
	`

	err = h.DB.QueryRow(query, companyUUID).Scan(
		&company.ID, &company.Name, &company.Code, &company.BusinessType,
		&company.Address, &company.Phone, &company.Email, &company.Website,
		&company.SubscriptionPlan, &company.SubscriptionStatus,
		&company.SubscriptionStartsAt, &company.SubscriptionExpiresAt,
		&company.LogoURL, &company.TaxID, &company.Status,
		&company.CreatedAt, &company.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, company)
}

// CreateCompany creates a new company (admin only)
func (h *CompanyHandler) CreateCompany(c *gin.Context) {
	var req models.CreateCompanyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := `
		INSERT INTO companies (name, code, business_type, address, phone, email, website, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
		RETURNING id, name, code, business_type, created_at
	`

	var company models.Company
	err := h.DB.QueryRow(query,
		req.Name, req.Code, req.BusinessType, req.Address, req.Phone, req.Email, req.Website,
	).Scan(
		&company.ID, &company.Name, &company.Code, &company.BusinessType, &company.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Company code already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create company"})
		return
	}

	c.JSON(http.StatusCreated, company)
}

// UpdateCompany updates company information
func (h *CompanyHandler) UpdateCompany(c *gin.Context) {
	companyID := c.Param("id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	var req models.UpdateCompanyRequest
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

	if req.Phone != nil {
		updates = append(updates, fmt.Sprintf("phone = $%d", argPos))
		args = append(args, *req.Phone)
		argPos++
	}

	if req.Email != nil {
		updates = append(updates, fmt.Sprintf("email = $%d", argPos))
		args = append(args, *req.Email)
		argPos++
	}

	if req.Website != nil {
		updates = append(updates, fmt.Sprintf("website = $%d", argPos))
		args = append(args, *req.Website)
		argPos++
	}

	if req.SubscriptionPlan != nil {
		updates = append(updates, fmt.Sprintf("subscription_plan = $%d", argPos))
		args = append(args, *req.SubscriptionPlan)
		argPos++
	}

	if req.SubscriptionStatus != nil {
		updates = append(updates, fmt.Sprintf("subscription_status = $%d", argPos))
		args = append(args, *req.SubscriptionStatus)
		argPos++
	}

	if req.LogoURL != nil {
		updates = append(updates, fmt.Sprintf("logo_url = $%d", argPos))
		args = append(args, *req.LogoURL)
		argPos++
	}

	if req.TaxID != nil {
		updates = append(updates, fmt.Sprintf("tax_id = $%d", argPos))
		args = append(args, *req.TaxID)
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
	args = append(args, companyUUID)

	query := "UPDATE companies SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update company"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Company updated successfully"})
}

// DeleteCompany soft deletes a company (admin only)
func (h *CompanyHandler) DeleteCompany(c *gin.Context) {
	companyID := c.Param("id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	query := "UPDATE companies SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	result, err := h.DB.Exec(query, companyUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete company"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Company not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Company deleted successfully"})
}

// GetCompanyStats retrieves company statistics
func (h *CompanyHandler) GetCompanyStats(c *gin.Context) {
	companyID := c.Param("id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	stats := models.CompanyStats{}

	// Total warehouses
	h.DB.QueryRow("SELECT COUNT(*) FROM warehouses WHERE company_id = $1 AND status = 'active'", companyUUID).Scan(&stats.TotalWarehouses)

	// Total vehicles
	h.DB.QueryRow("SELECT COUNT(*) FROM vehicles WHERE company_id = $1 AND status = 'active'", companyUUID).Scan(&stats.TotalVehicles)

	// Total drivers
	h.DB.QueryRow("SELECT COUNT(*) FROM users WHERE company_id = $1 AND role = 'driver' AND status = 'active'", companyUUID).Scan(&stats.TotalDrivers)

	// Total users
	h.DB.QueryRow("SELECT COUNT(*) FROM users WHERE company_id = $1 AND status = 'active'", companyUUID).Scan(&stats.TotalUsers)

	// Active trips
	h.DB.QueryRow("SELECT COUNT(*) FROM trips WHERE company_id = $1 AND status = 'in_progress'", companyUUID).Scan(&stats.ActiveTrips)

	c.JSON(http.StatusOK, stats)
}

// GetMyCompanyStats retrieves stats for the current user's company (Company Admin)
func (h *CompanyHandler) GetMyCompanyStats(c *gin.Context) {
	// Get company ID from auth context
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

	stats := models.CompanyStats{}

	// Total warehouses
	h.DB.QueryRow("SELECT COUNT(*) FROM warehouses WHERE company_id = $1 AND status = 'active'", userCompanyID).Scan(&stats.TotalWarehouses)

	// Total vehicles
	h.DB.QueryRow("SELECT COUNT(*) FROM vehicles WHERE company_id = $1 AND status = 'active'", userCompanyID).Scan(&stats.TotalVehicles)

	// Total drivers
	h.DB.QueryRow("SELECT COUNT(*) FROM users WHERE company_id = $1 AND role = 'driver' AND status = 'active'", userCompanyID).Scan(&stats.TotalDrivers)

	// Total users
	h.DB.QueryRow("SELECT COUNT(*) FROM users WHERE company_id = $1 AND status = 'active'", userCompanyID).Scan(&stats.TotalUsers)

	// Active trips
	h.DB.QueryRow("SELECT COUNT(*) FROM trips WHERE company_id = $1 AND status = 'in_progress'", userCompanyID).Scan(&stats.ActiveTrips)

	c.JSON(http.StatusOK, stats)
}
