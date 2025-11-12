package handlers

import (
	"database/sql"
	"fmt"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type IncidentHandler struct {
	DB *sql.DB
}

// CreateIncident creates a new incident report
func (h *IncidentHandler) CreateIncident(c *gin.Context) {
	var req models.CreateIncidentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, _ := c.Get("user_id")
	driverID := userID.(uuid.UUID)

	// Verify trip exists and belongs to driver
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

	// Only driver assigned to trip can report incidents
	userRole, _ := c.Get("user_role")
	if userRole == "driver" && tripDriverID != driverID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized for this trip"})
		return
	}

	// Insert incident
	query := `
		INSERT INTO incidents (trip_id, driver_id, incident_type, description, image_urls, latitude, longitude)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at
	`

	var incidentID uuid.UUID
	var createdAt string
	err = h.DB.QueryRow(query,
		req.TripID, driverID, req.IncidentType, req.Description, req.ImageURLs, req.Latitude, req.Longitude,
	).Scan(&incidentID, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create incident"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":         incidentID,
		"created_at": createdAt,
	})
}

// GetIncidents retrieves incidents with optional filters
func (h *IncidentHandler) GetIncidents(c *gin.Context) {
	tripID := c.Query("trip_id")
	status := c.Query("status")

	query := `
		SELECT id, trip_id, driver_id, incident_type, description, image_urls,
		       latitude, longitude, status, resolved_by, resolved_at, created_at, updated_at
		FROM incidents
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	if tripID != "" {
		tripUUID, err := uuid.Parse(tripID)
		if err == nil {
			query += fmt.Sprintf(" AND trip_id = $%d", argPos)
			args = append(args, tripUUID)
			argPos++
		}
	}

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += " ORDER BY created_at DESC LIMIT 100"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	incidents := []models.Incident{}
	for rows.Next() {
		var incident models.Incident
		err := rows.Scan(
			&incident.ID, &incident.TripID, &incident.DriverID, &incident.IncidentType,
			&incident.Description, &incident.ImageURLs, &incident.Latitude, &incident.Longitude,
			&incident.Status, &incident.ResolvedBy, &incident.ResolvedAt,
			&incident.CreatedAt, &incident.UpdatedAt,
		)
		if err != nil {
			continue
		}
		incidents = append(incidents, incident)
	}

	c.JSON(http.StatusOK, incidents)
}
