package handlers

import (
	"fmt"
	"log"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CreateDriverWithQuota creates a new driver with atomic quota enforcement
func (h *DriverHandler) CreateDriverWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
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

		var req models.CreateDriverRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		
		// Use committed flag to prevent defer rollback after successful commit
		committed := false
		defer func() {
			if !committed {
				tx.Rollback()
			}
		}()

		// Atomic increment with quota check
		err = quotaService.AtomicIncrementWithCheck(tx, *userCompanyID, "drivers")
		if err != nil {
			if strings.Contains(err.Error(), "quota_exceeded") {
				result, _ := quotaService.CheckQuota(*userCompanyID, "drivers")
				limitText := fmt.Sprintf("%d", result.Limit)
				if result.Limit == -1 {
					limitText = "unlimited"
				}
				
				c.JSON(http.StatusForbidden, gin.H{
					"error":         "quota_exceeded",
					"message":       fmt.Sprintf("Driver limit reached (%d/%s). Please upgrade.", result.CurrentUsage, limitText),
					"current_usage": result.CurrentUsage,
					"limit":         result.Limit,
					"upgrade_url":   "/company/subscription/upgrade",
				})
				return
			}
			
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// Create driver
		query := `
			INSERT INTO drivers (full_name, phone, license_number, license_type, 
			                    status, company_id)
			VALUES ($1, $2, $3, $4, 'active', $5)
			RETURNING id, full_name, phone, license_number, license_type, 
			          status, created_at
		`

		var driver models.Driver
		err = tx.QueryRow(query,
			req.FullName, req.Phone, req.LicenseNumber, req.LicenseType, *userCompanyID,
		).Scan(
			&driver.ID, &driver.FullName, &driver.Phone,
			&driver.LicenseNumber, &driver.LicenseType,
			&driver.Status, &driver.CreatedAt,
		)

		if err != nil {
			if strings.Contains(err.Error(), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"error": "License number already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create driver"})
			return
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}
		committed = true  // Prevent defer rollback

		log.Printf("[CreateDriver] SUCCESS: company=%s, driver=%s", userCompanyID, driver.FullName)
		c.JSON(http.StatusCreated, driver)
	}
}

// DeleteDriverWithQuota deletes a driver with atomic quota decrement
func (h *DriverHandler) DeleteDriverWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		driverID := c.Param("id")
		driverUUID, err := uuid.Parse(driverID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver ID"})
			return
		}

		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		query := "UPDATE drivers SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
		args := []interface{}{driverUUID}

		if userCompanyID != nil {
			query += " AND company_id = $2"
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete driver"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Driver not found"})
			return
		}

		if userCompanyID != nil {
			quotaService.AtomicDecrementWithCheck(tx, *userCompanyID, "drivers")
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Driver deleted successfully"})
	}
}
