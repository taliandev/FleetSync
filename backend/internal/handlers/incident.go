package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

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

	// Generate incident code
	incidentCode := fmt.Sprintf("INC-%d", time.Now().Unix())

	// Marshal location and photo URLs to JSON
	locationJSON, _ := json.Marshal(req.Location)
	photoURLsJSON, _ := json.Marshal(req.PhotoURLs)

	// Insert incident with company_id
	query := `
		INSERT INTO incidents (incident_code, company_id, trip_id, driver_id, incident_type, severity, location, description, photo_urls)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at
	`

	severity := "medium"
	if req.Severity != "" {
		severity = req.Severity
	}

	var incidentID uuid.UUID
	var createdAt time.Time
	err = h.DB.QueryRow(query,
		incidentCode, *userCompanyID, req.TripID, driverID, req.IncidentType, severity, string(locationJSON), req.Description, string(photoURLsJSON),
	).Scan(&incidentID, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create incident"})
		return
	}

	// Send notification to all dispatchers in the same company
	dispatcherRows, err := h.DB.Query(`
		SELECT id, full_name FROM users 
		WHERE role = 'dispatcher' AND company_id = $1 AND status = 'active'
	`, *userCompanyID)
	if err == nil {
		defer dispatcherRows.Close()
		for dispatcherRows.Next() {
			var dispatcherID uuid.UUID
			var dispatcherName string
			if err := dispatcherRows.Scan(&dispatcherID, &dispatcherName); err == nil {
				notifData := map[string]interface{}{
					"incident_id":   incidentID,
					"incident_code": incidentCode,
					"trip_id":       req.TripID,
				}
				_ = CreateNotification(h.DB, dispatcherID, "incident",
					"Sự cố mới được báo cáo",
					fmt.Sprintf("Sự cố %s - %s: %s", incidentCode, req.IncidentType, req.Description),
					notifData,
				)
			}
		}
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":             incidentID,
		"incident_code":  incidentCode,
		"created_at":     createdAt,
	})
}

// GetIncidents retrieves incidents with optional filters
func (h *IncidentHandler) GetIncidents(c *gin.Context) {
	tripID := c.Query("trip_id")
	status := c.Query("status")

	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	query := `
		SELECT i.id, i.incident_code, i.trip_id, i.driver_id, i.incident_type, i.severity, i.location,
		       i.description, i.photo_urls, i.status, i.resolved_by, i.resolved_at, i.resolution_notes,
		       i.created_at, i.updated_at
		FROM incidents i
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Company isolation filter - direct company_id check (no JOIN needed after migration)
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND i.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if tripID != "" {
		tripUUID, err := uuid.Parse(tripID)
		if err == nil {
			query += fmt.Sprintf(" AND i.trip_id = $%d", argPos)
			args = append(args, tripUUID)
			argPos++
		}
	}

	if status != "" {
		query += fmt.Sprintf(" AND i.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += " ORDER BY i.created_at DESC LIMIT 100"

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
			&incident.ID, &incident.IncidentCode, &incident.TripID, &incident.DriverID,
			&incident.IncidentType, &incident.Severity, &incident.Location,
			&incident.Description, &incident.PhotoURLs, &incident.Status,
			&incident.ResolvedBy, &incident.ResolvedAt, &incident.ResolutionNotes,
			&incident.CreatedAt, &incident.UpdatedAt,
		)
		if err != nil {
			continue
		}
		incidents = append(incidents, incident)
	}

	c.JSON(http.StatusOK, incidents)
}

// GetIncident retrieves a single incident by ID
func (h *IncidentHandler) GetIncident(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	query := `
		SELECT id, incident_code, trip_id, driver_id, incident_type, severity, location,
		       description, photo_urls, status, resolved_by, resolved_at, resolution_notes,
		       created_at, updated_at
		FROM incidents
		WHERE id = $1
	`

	var incident models.Incident
	err = h.DB.QueryRow(query, incidentUUID).Scan(
		&incident.ID, &incident.IncidentCode, &incident.TripID, &incident.DriverID,
		&incident.IncidentType, &incident.Severity, &incident.Location,
		&incident.Description, &incident.PhotoURLs, &incident.Status,
		&incident.ResolvedBy, &incident.ResolvedAt, &incident.ResolutionNotes,
		&incident.CreatedAt, &incident.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Incident not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, incident)
}

// UpdateIncident updates an incident
func (h *IncidentHandler) UpdateIncident(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	var req models.UpdateIncidentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := "UPDATE incidents SET updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{}
	argPos := 1

	if req.Status != nil {
		query += fmt.Sprintf(", status = $%d", argPos)
		args = append(args, *req.Status)
		argPos++
	}

	if req.Severity != nil {
		query += fmt.Sprintf(", severity = $%d", argPos)
		args = append(args, *req.Severity)
		argPos++
	}

	if req.Description != nil {
		query += fmt.Sprintf(", description = $%d", argPos)
		args = append(args, *req.Description)
		argPos++
	}

	if req.ResolutionNotes != nil {
		query += fmt.Sprintf(", resolution_notes = $%d", argPos)
		args = append(args, *req.ResolutionNotes)
		argPos++
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, incidentUUID)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Incident not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Incident updated successfully"})
}

// ResolveIncident marks an incident as resolved
func (h *IncidentHandler) ResolveIncident(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	resolverID := userID.(uuid.UUID)

	var req models.ResolveIncidentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := `
		UPDATE incidents 
		SET status = 'resolved', 
		    resolved_at = CURRENT_TIMESTAMP,
		    resolved_by = $1,
		    resolution_notes = $2,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`

	result, err := h.DB.Exec(query, resolverID, req.ResolutionNotes, incidentUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Incident not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Incident resolved successfully"})
}
