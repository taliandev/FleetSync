package handlers

import (
	"database/sql"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type GPSHandler struct {
	DB *sql.DB
}

func (h *GPSHandler) CreateGPSLocation(c *gin.Context) {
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

	var req models.CreateGPSLocationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	// Verify trip exists and belongs to company
	var tripDriverID, tripCompanyID uuid.UUID
	err := h.DB.QueryRow("SELECT driver_id, company_id FROM trips WHERE id = $1", req.TripID).Scan(&tripDriverID, &tripCompanyID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Verify trip belongs to user's company
	if tripCompanyID != *userCompanyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Trip không thuộc công ty của bạn"})
		return
	}

	userRole, _ := c.Get("user_role")
	if userRole == "driver" && tripDriverID != userIDUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized for this trip"})
		return
	}

	query := `
		INSERT INTO gps_locations (company_id, trip_id, latitude, longitude, speed, heading, accuracy)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, recorded_at
	`

	var locationID uuid.UUID
	var recordedAt string
	err = h.DB.QueryRow(query,
		*userCompanyID, req.TripID, req.Latitude, req.Longitude, req.Speed, req.Heading, req.Accuracy,
	).Scan(&locationID, &recordedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record GPS location"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":          locationID,
		"recorded_at": recordedAt,
	})
}

func (h *GPSHandler) GetTripLocations(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	tripID := c.Param("trip_id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	// Verify trip belongs to company
	if userCompanyID != nil {
		var tripCompanyID uuid.UUID
		err := h.DB.QueryRow("SELECT company_id FROM trips WHERE id = $1", tripUUID).Scan(&tripCompanyID)
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
			return
		}
		if tripCompanyID != *userCompanyID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Trip không thuộc công ty của bạn"})
			return
		}
	}

	query := `
		SELECT id, trip_id, latitude, longitude, speed, heading, accuracy, recorded_at
		FROM gps_locations
		WHERE trip_id = $1
		ORDER BY recorded_at DESC
		LIMIT 1000
	`

	rows, err := h.DB.Query(query, tripUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	locations := []models.GPSLocation{}
	for rows.Next() {
		var loc models.GPSLocation
		err := rows.Scan(
			&loc.ID, &loc.TripID, &loc.Latitude, &loc.Longitude,
			&loc.Speed, &loc.Heading, &loc.Accuracy, &loc.RecordedAt,
		)
		if err != nil {
			continue
		}
		locations = append(locations, loc)
	}

	c.JSON(http.StatusOK, locations)
}
