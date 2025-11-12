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

// CreateGPSLocation records a GPS location update
func (h *GPSHandler) CreateGPSLocation(c *gin.Context) {
	var req models.CreateGPSLocationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify trip exists and belongs to driver
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	var tripDriverID uuid.UUID
	err := h.DB.QueryRow("SELECT driver_id FROM trips WHERE id = $1", req.TripID).Scan(&tripDriverID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Only driver assigned to trip can send GPS updates
	userRole, _ := c.Get("user_role")
	if userRole == "driver" && tripDriverID != userIDUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized for this trip"})
		return
	}

	// Insert GPS location
	query := `
		INSERT INTO gps_locations (trip_id, latitude, longitude, speed, heading, accuracy)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, recorded_at
	`

	var locationID uuid.UUID
	var recordedAt string
	err = h.DB.QueryRow(query,
		req.TripID, req.Latitude, req.Longitude, req.Speed, req.Heading, req.Accuracy,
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

// GetTripLocations retrieves GPS locations for a trip
func (h *GPSHandler) GetTripLocations(c *gin.Context) {
	tripID := c.Param("trip_id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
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
