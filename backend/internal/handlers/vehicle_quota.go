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

// CreateVehicleWithQuota creates a new vehicle with atomic quota enforcement
func (h *VehicleHandler) CreateVehicleWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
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

		var req models.CreateVehicleRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		// Start atomic transaction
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
		err = quotaService.AtomicIncrementWithCheck(tx, *userCompanyID, "vehicles")
		if err != nil {
			if strings.Contains(err.Error(), "quota_exceeded") {
				result, _ := quotaService.CheckQuota(*userCompanyID, "vehicles")
				limitText := fmt.Sprintf("%d", result.Limit)
				if result.Limit == -1 {
					limitText = "unlimited"
				}
				
				c.JSON(http.StatusForbidden, gin.H{
					"error":         "quota_exceeded",
					"message":       fmt.Sprintf("Vehicle limit reached (%d/%s). Please upgrade.", result.CurrentUsage, limitText),
					"current_usage": result.CurrentUsage,
					"limit":         result.Limit,
					"upgrade_url":   "/company/subscription/upgrade",
				})
				return
			}
			
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// Create vehicle
		query := `
			INSERT INTO vehicles (license_plate, vehicle_type, payload_capacity, status, company_id)
			VALUES ($1, $2, $3, 'available', $4)
			RETURNING id, license_plate, vehicle_type, payload_capacity, status, created_at
		`

		var vehicle models.Vehicle
		err = tx.QueryRow(query,
			req.LicensePlate, req.VehicleType, req.PayloadCapacity, *userCompanyID,
		).Scan(
			&vehicle.ID, &vehicle.LicensePlate, &vehicle.VehicleType,
			&vehicle.PayloadCapacity, &vehicle.Status, &vehicle.CreatedAt,
		)

		if err != nil {
			if strings.Contains(err.Error(), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"error": "License plate already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create vehicle"})
			return
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}
		committed = true  // Prevent defer rollback

		log.Printf("[CreateVehicle] SUCCESS: company=%s, vehicle=%s", userCompanyID, vehicle.LicensePlate)
		c.JSON(http.StatusCreated, vehicle)
	}
}

// DeleteVehicleWithQuota deletes a vehicle with atomic quota decrement
func (h *VehicleHandler) DeleteVehicleWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		vehicleID := c.Param("id")
		vehicleUUID, err := uuid.Parse(vehicleID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
			return
		}

		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		query := "UPDATE vehicles SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
		args := []interface{}{vehicleUUID}

		if userCompanyID != nil {
			query += " AND company_id = $2"
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete vehicle"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
			return
		}

		if userCompanyID != nil {
			quotaService.AtomicDecrementWithCheck(tx, *userCompanyID, "vehicles")
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Vehicle deleted successfully"})
	}
}
