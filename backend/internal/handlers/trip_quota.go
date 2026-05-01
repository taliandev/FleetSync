package handlers

import (
	"bytes"
	"database/sql"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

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

		// Read raw body for debugging
		bodyBytes, _ := c.GetRawData()
		if len(bodyBytes) > 500 {
			log.Printf("[CreateTrip] Raw request body (first 500 chars): %s...", string(bodyBytes[:500]))
		} else {
			log.Printf("[CreateTrip] Raw request body: %s", string(bodyBytes))
		}
		
		// Restore body for binding
		c.Request.Body = io.NopCloser(bytes.NewBuffer(bodyBytes))

		var req models.CreateTripRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			log.Printf("[CreateTrip] Bind JSON error: %v", err)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request data", "details": err.Error()})
			return
		}
		
		log.Printf("[CreateTrip] Successfully parsed: vehicle=%s, driver=%s, origin=%s, dest=%s, route_valid=%v, cargo_items=%d",
			req.VehicleID, req.DriverID, req.OriginWarehouseID, req.DestinationWarehouseID, 
			req.RouteID.Valid, len(req.CargoItems))

		// Parse time strings to time.Time
		scheduledStart, err := time.Parse(time.RFC3339, req.ScheduledStartTime)
		if err != nil {
			log.Printf("[CreateTrip] Parse scheduled_start_time error: %v, value: %s", err, req.ScheduledStartTime)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid scheduled_start_time format. Expected ISO 8601/RFC3339"})
			return
		}

		scheduledEnd, err := time.Parse(time.RFC3339, req.ScheduledEndTime)
		if err != nil {
			log.Printf("[CreateTrip] Parse scheduled_end_time error: %v, value: %s", err, req.ScheduledEndTime)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid scheduled_end_time format. Expected ISO 8601/RFC3339"})
			return
		}

		// Validate time logic
		if scheduledEnd.Before(scheduledStart) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Scheduled end time must be after start time"})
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
			
			log.Printf("[CreateTrip] Quota check error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// Generate trip code
		tripCode := fmt.Sprintf("TRIP-%d", time.Now().Unix())

		// Validate driver exists and get user_id
		// Frontend sends driver.id, we need to get the user_id for trips table FK
		var userID uuid.UUID
		var driverName string
		err = tx.QueryRow(`
			SELECT d.user_id, d.full_name 
			FROM drivers d 
			WHERE d.id = $1 AND d.user_id IS NOT NULL
		`, req.DriverID).Scan(&userID, &driverName)
		
		if err != nil {
			log.Printf("[CreateTrip] Driver validation error: %v, driver_id=%s", err, req.DriverID)
			if err == sql.ErrNoRows {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": "Tài xế không tồn tại hoặc chưa có tài khoản người dùng",
					"details": fmt.Sprintf("Driver ID: %s", req.DriverID),
				})
			} else {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to validate driver"})
			}
			return
		}
		
		log.Printf("[CreateTrip] Driver validation: driver_id=%s, user_id=%s, name=%s", req.DriverID, userID, driverName)

		// Validate vehicle exists
		var vehicleExists bool
		err = tx.QueryRow("SELECT EXISTS(SELECT 1 FROM vehicles WHERE id = $1)", req.VehicleID).Scan(&vehicleExists)
		if err != nil {
			log.Printf("[CreateTrip] Vehicle validation error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to validate vehicle"})
			return
		}
		if !vehicleExists {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Xe không tồn tại"})
			return
		}

		// Create trip (driver_id references users.id, so use userID not req.DriverID)
		query := `
			INSERT INTO trips (trip_code, driver_id, vehicle_id, 
			                  origin_warehouse_id, destination_warehouse_id,
			                  scheduled_start_time, scheduled_end_time, status, company_id)
			VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending_acceptance', $8)
			RETURNING id, trip_code, driver_id, vehicle_id, 
			          origin_warehouse_id, destination_warehouse_id,
			          scheduled_start_time, scheduled_end_time, status, created_at
		`

		var trip models.Trip
		err = tx.QueryRow(query,
			tripCode, userID, req.VehicleID,  // Use userID here, not req.DriverID
			req.OriginWarehouseID, req.DestinationWarehouseID,
			scheduledStart, scheduledEnd, *userCompanyID,
		).Scan(
			&trip.ID, &trip.TripCode, &trip.DriverID, &trip.VehicleID,
			&trip.OriginWarehouseID, &trip.DestinationWarehouseID,
			&trip.ScheduledStartTime, &trip.ScheduledEndTime,
			&trip.Status, &trip.CreatedAt,
		)

		if err != nil {
			log.Printf("[CreateTrip] Insert error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip", "details": err.Error()})
			return
		}

		if err = tx.Commit(); err != nil {
			log.Printf("[CreateTrip] Commit error: %v", err)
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
