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

// CreateTripWithQuota creates a new trip with atomic quota enforcement
func (h *TripHandler) CreateTripWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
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

		var req models.CreateTripRequest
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
		err = quotaService.AtomicIncrementWithCheck(tx, *userCompanyID, "trips")
		if err != nil {
			if strings.Contains(err.Error(), "quota_exceeded") {
				result, _ := quotaService.CheckQuota(*userCompanyID, "trips")
				limitText := fmt.Sprintf("%d", result.Limit)
				if result.Limit == -1 {
					limitText = "unlimited"
				}
				
				c.JSON(http.StatusForbidden, gin.H{
					"error":         "quota_exceeded",
					"message":       fmt.Sprintf("Monthly trip limit reached (%d/%s). Please upgrade.", result.CurrentUsage, limitText),
					"current_usage": result.CurrentUsage,
					"limit":         result.Limit,
					"upgrade_url":   "/company/subscription/upgrade",
				})
				return
			}
			
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// Create trip
		query := `
			INSERT INTO trips (driver_id, vehicle_id, 
			                  origin_warehouse_id, destination_warehouse_id,
			                  scheduled_start_time, scheduled_end_time, status, company_id)
			VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7)
			RETURNING id, driver_id, vehicle_id, 
			          origin_warehouse_id, destination_warehouse_id,
			          scheduled_start_time, scheduled_end_time, status, created_at
		`

		var trip models.Trip
		err = tx.QueryRow(query,
			req.DriverID, req.VehicleID,
			req.OriginWarehouseID, req.DestinationWarehouseID,
			req.ScheduledStartTime, req.ScheduledEndTime, *userCompanyID,
		).Scan(
			&trip.ID, &trip.DriverID, &trip.VehicleID,
			&trip.OriginWarehouseID, &trip.DestinationWarehouseID,
			&trip.ScheduledStartTime, &trip.ScheduledEndTime,
			&trip.Status, &trip.CreatedAt,
		)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip"})
			return
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}
		committed = true  // Prevent defer rollback

		log.Printf("[CreateTrip] SUCCESS: company=%s, trip=%s", userCompanyID, trip.ID)
		c.JSON(http.StatusCreated, trip)
	}
}

// DeleteTripWithQuota deletes a trip with atomic quota decrement
func (h *TripHandler) DeleteTripWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		tripID := c.Param("id")
		tripUUID, err := uuid.Parse(tripID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
			return
		}

		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		query := "UPDATE trips SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
		args := []interface{}{tripUUID}

		if userCompanyID != nil {
			query += " AND company_id = $2"
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete trip"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
			return
		}

		if userCompanyID != nil {
			quotaService.AtomicDecrementWithCheck(tx, *userCompanyID, "trips")
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Trip deleted successfully"})
	}
}
