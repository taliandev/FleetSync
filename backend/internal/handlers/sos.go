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
	"github.com/lib/pq"
)

type SOSHandler struct {
	DB *sql.DB
}

// CreateSOS creates a new emergency SOS alert
func (h *SOSHandler) CreateSOS(c *gin.Context) {
	userID, _ := c.Get("user_id")
	driverID := userID.(uuid.UUID)

	var req models.CreateSOSRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Auto-determine severity based on type and data
	severity := models.SOSSeverityMedium
	if req.SOSType == models.SOSTypeAutoCrash {
		if req.ImpactGForce != nil && *req.ImpactGForce > 4.0 {
			severity = models.SOSSeverityCritical
		} else if req.ImpactGForce != nil && *req.ImpactGForce > 3.0 {
			severity = models.SOSSeverityHigh
		}
	}

	var sosID uuid.UUID
	query := `
		INSERT INTO emergency_sos (
			driver_id, trip_id, latitude, longitude, accuracy, altitude, speed, heading,
			sos_type, severity, status, impact_g_force, speed_change, driver_note, media_urls
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		RETURNING id
	`

	err := h.DB.QueryRow(
		query,
		driverID, req.TripID, req.Latitude, req.Longitude, req.Accuracy, req.Altitude,
		req.Speed, req.Heading, req.SOSType, severity, models.SOSStatusPending,
		req.ImpactGForce, req.SpeedChange, req.DriverNote, pq.Array(req.MediaURLs),
	).Scan(&sosID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create SOS alert"})
		return
	}

	// Log action
	h.logSOSAction(sosID, &driverID, "created", map[string]interface{}{
		"sos_type": req.SOSType,
		"severity": severity,
	}, nil)

	// Get driver name and company for notification
	var driverName string
	var driverCompanyID *uuid.UUID
	h.DB.QueryRow("SELECT full_name, company_id FROM users WHERE id = $1", driverID).Scan(&driverName, &driverCompanyID)

	// Create notifications for managers and dispatchers in the same company
	notificationTitle := "🚨 Emergency SOS Alert"
	notificationMessage := fmt.Sprintf("%s has sent an emergency SOS alert (%s - %s)", 
		driverName, req.SOSType, severity)
	
	// Get managers, dispatchers, and company admins from the same company
	managerQuery := `
		SELECT id FROM users 
		WHERE role IN ('manager', 'dispatcher', 'company_admin', 'admin') 
		AND status = 'active'
	`
	args := []interface{}{}
	if driverCompanyID != nil {
		managerQuery += ` AND (company_id = $1 OR role = 'admin')`
		args = append(args, *driverCompanyID)
	}
	
	rows, err := h.DB.Query(managerQuery, args...)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var managerID uuid.UUID
			if rows.Scan(&managerID) == nil {
				// Create notification
				h.DB.Exec(`
					INSERT INTO notifications (user_id, type, title, message, data)
					VALUES ($1, $2, $3, $4, $5)
				`, managerID, "sos_alert", notificationTitle, notificationMessage, 
				fmt.Sprintf(`{"sos_id": "%s", "severity": "%s"}`, sosID, severity))
			}
		}
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":      sosID,
		"message": "SOS alert created successfully",
	})
}

// GetActiveSOS returns all active SOS alerts
func (h *SOSHandler) GetActiveSOS(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	query := `
		SELECT 
			s.id, s.driver_id, s.driver_name, s.driver_phone, s.driver_avatar, s.trip_id,
			s.latitude, s.longitude, s.accuracy, s.speed, s.sos_type, s.severity, s.status,
			s.impact_g_force, s.driver_note, s.acknowledged_at, s.acknowledged_by,
			s.acknowledged_by_name, s.created_at, s.updated_at, s.seconds_elapsed
		FROM active_sos_view s
		WHERE 1=1
	`
	
	args := []interface{}{}
	argPos := 1
	
	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND s.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch SOS alerts"})
		return
	}
	defer rows.Close()

	var sosList []models.ActiveSOSView
	for rows.Next() {
		var sos models.ActiveSOSView
		err := rows.Scan(
			&sos.ID, &sos.DriverID, &sos.DriverName, &sos.DriverPhone, &sos.DriverAvatar,
			&sos.TripID, &sos.Latitude, &sos.Longitude, &sos.Accuracy, &sos.Speed,
			&sos.SOSType, &sos.Severity, &sos.Status, &sos.ImpactGForce, &sos.DriverNote,
			&sos.AcknowledgedAt, &sos.AcknowledgedBy, &sos.AcknowledgedByName,
			&sos.CreatedAt, &sos.UpdatedAt, &sos.SecondsElapsed,
		)
		if err != nil {
			continue
		}
		sosList = append(sosList, sos)
	}

	c.JSON(http.StatusOK, sosList)
}

// GetSOSHistory returns SOS history with filters
func (h *SOSHandler) GetSOSHistory(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	driverID := c.Query("driver_id")
	status := c.Query("status")
	limit := c.DefaultQuery("limit", "50")

	query := `
		SELECT 
			s.id, s.driver_id, s.trip_id, s.latitude, s.longitude, s.sos_type,
			s.severity, s.status, s.created_at, s.resolved_at,
			u.full_name as driver_name
		FROM emergency_sos s
		JOIN users u ON s.driver_id = u.id
		WHERE 1=1
	`
	args := []interface{}{}
	argPos := 1
	
	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND u.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if driverID != "" {
		query += fmt.Sprintf(" AND s.driver_id = $%d", argPos)
		args = append(args, driverID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND s.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += fmt.Sprintf(" ORDER BY s.created_at DESC LIMIT $%d", argPos)
	args = append(args, limit)

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch SOS history"})
		return
	}
	defer rows.Close()

	var sosList []map[string]interface{}
	for rows.Next() {
		var sos map[string]interface{}
		var id, driverIDVar, tripID, lat, lng, sosType, severity, statusVar, createdAt, resolvedAt, driverName interface{}
		
		err := rows.Scan(&id, &driverIDVar, &tripID, &lat, &lng, &sosType, &severity, &statusVar, &createdAt, &resolvedAt, &driverName)
		if err != nil {
			continue
		}

		sos = map[string]interface{}{
			"id":          id,
			"driver_id":   driverIDVar,
			"trip_id":     tripID,
			"latitude":    lat,
			"longitude":   lng,
			"sos_type":    sosType,
			"severity":    severity,
			"status":      statusVar,
			"created_at":  createdAt,
			"resolved_at": resolvedAt,
			"driver_name": driverName,
		}
		sosList = append(sosList, sos)
	}

	c.JSON(http.StatusOK, sosList)
}

// GetSOSDetail returns detailed information about a specific SOS
func (h *SOSHandler) GetSOSDetail(c *gin.Context) {
	sosID := c.Param("id")
	
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	userRole := c.GetString("userRole")
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	var sos models.EmergencySOS
	var mediaURLs pq.StringArray

	query := `
		SELECT 
			s.id, s.driver_id, s.trip_id, s.latitude, s.longitude, s.accuracy, s.altitude, s.speed, s.heading,
			s.sos_type, s.severity, s.status, s.impact_g_force, s.speed_change,
			s.acknowledged_at, s.acknowledged_by, s.responded_at, s.responded_by, s.resolved_at, s.resolved_by,
			s.driver_note, s.responder_note, s.media_urls, s.created_at, s.updated_at
		FROM emergency_sos s
		JOIN users u ON s.driver_id = u.id
		WHERE s.id = $1
	`
	
	args := []interface{}{sosID}
	
	// Add company filter for non-admin users
	if userRole != "admin" && userCompanyID != nil {
		query += " AND u.company_id = $2"
		args = append(args, *userCompanyID)
	}

	err := h.DB.QueryRow(query, args...).Scan(
		&sos.ID, &sos.DriverID, &sos.TripID, &sos.Latitude, &sos.Longitude,
		&sos.Accuracy, &sos.Altitude, &sos.Speed, &sos.Heading,
		&sos.SOSType, &sos.Severity, &sos.Status, &sos.ImpactGForce, &sos.SpeedChange,
		&sos.AcknowledgedAt, &sos.AcknowledgedBy, &sos.RespondedAt, &sos.RespondedBy,
		&sos.ResolvedAt, &sos.ResolvedBy, &sos.DriverNote, &sos.ResponderNote,
		&mediaURLs, &sos.CreatedAt, &sos.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "SOS not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch SOS details"})
		return
	}

	sos.MediaURLs = mediaURLs

	c.JSON(http.StatusOK, sos)
}

// AcknowledgeSOS marks SOS as acknowledged by a responder
func (h *SOSHandler) AcknowledgeSOS(c *gin.Context) {
	sosID := c.Param("id")
	userID, _ := c.Get("user_id")
	responderID := userID.(uuid.UUID)

	now := time.Now()
	query := `
		UPDATE emergency_sos
		SET status = $1, acknowledged_at = $2, acknowledged_by = $3, updated_at = $4
		WHERE id = $5 AND status = $6
	`

	result, err := h.DB.Exec(query, models.SOSStatusAcknowledged, now, responderID, now, sosID, models.SOSStatusPending)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to acknowledge SOS"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "SOS already acknowledged or not found"})
		return
	}

	// Log action
	sosUUID, _ := uuid.Parse(sosID)
	h.logSOSAction(sosUUID, &responderID, "acknowledged", nil, nil)

	// Notify driver that SOS was acknowledged
	var driverID uuid.UUID
	var responderName string
	h.DB.QueryRow(`
		SELECT s.driver_id, u.full_name 
		FROM emergency_sos s 
		JOIN users u ON u.id = $1 
		WHERE s.id = $2
	`, responderID, sosID).Scan(&driverID, &responderName)
	
	h.DB.Exec(`
		INSERT INTO notifications (user_id, type, title, message, data)
		VALUES ($1, $2, $3, $4, $5)
	`, driverID, "sos_acknowledged", "✓ SOS Acknowledged", 
	fmt.Sprintf("Your SOS alert has been acknowledged by %s. Help is on the way.", responderName),
	fmt.Sprintf(`{"sos_id": "%s"}`, sosID))

	c.JSON(http.StatusOK, gin.H{"message": "SOS acknowledged successfully"})
}

// UpdateSOSStatus updates the status of an SOS alert
func (h *SOSHandler) UpdateSOSStatus(c *gin.Context) {
	sosID := c.Param("id")
	userID, _ := c.Get("user_id")
	responderID := userID.(uuid.UUID)

	var req models.UpdateSOSStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	now := time.Now()
	query := `
		UPDATE emergency_sos
		SET status = $1, responder_note = $2, updated_at = $3
	`
	args := []interface{}{req.Status, req.ResponderNote, now}
	argPos := 4

	if req.Status == models.SOSStatusResponding {
		query += fmt.Sprintf(", responded_at = $%d, responded_by = $%d", argPos, argPos+1)
		args = append(args, now, responderID)
		argPos += 2
	} else if req.Status == models.SOSStatusResolved || req.Status == models.SOSStatusFalseAlarm {
		query += fmt.Sprintf(", resolved_at = $%d, resolved_by = $%d", argPos, argPos+1)
		args = append(args, now, responderID)
		argPos += 2
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, sosID)

	_, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update SOS status"})
		return
	}

	// Log action
	sosUUID, _ := uuid.Parse(sosID)
	h.logSOSAction(sosUUID, &responderID, "status_updated", map[string]interface{}{
		"new_status": req.Status,
	}, req.ResponderNote)

	c.JSON(http.StatusOK, gin.H{"message": "SOS status updated successfully"})
}

// GetSOSActions returns the action timeline for an SOS
func (h *SOSHandler) GetSOSActions(c *gin.Context) {
	sosID := c.Param("id")

	query := `
		SELECT a.id, a.sos_id, a.user_id, a.action_type, a.action_data, a.note, a.created_at,
		       u.full_name as user_name
		FROM sos_actions a
		LEFT JOIN users u ON a.user_id = u.id
		WHERE a.sos_id = $1
		ORDER BY a.created_at ASC
	`

	rows, err := h.DB.Query(query, sosID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch SOS actions"})
		return
	}
	defer rows.Close()

	var actions []map[string]interface{}
	for rows.Next() {
		var action models.SOSAction
		var userName *string
		var actionDataJSON []byte

		err := rows.Scan(
			&action.ID, &action.SOSID, &action.UserID, &action.ActionType,
			&actionDataJSON, &action.Note, &action.CreatedAt, &userName,
		)
		if err != nil {
			continue
		}

		if len(actionDataJSON) > 0 {
			json.Unmarshal(actionDataJSON, &action.ActionData)
		}

		actionMap := map[string]interface{}{
			"id":          action.ID,
			"sos_id":      action.SOSID,
			"user_id":     action.UserID,
			"user_name":   userName,
			"action_type": action.ActionType,
			"action_data": action.ActionData,
			"note":        action.Note,
			"created_at":  action.CreatedAt,
		}
		actions = append(actions, actionMap)
	}

	c.JSON(http.StatusOK, actions)
}

// AddSOSAction adds a new action to the SOS timeline
func (h *SOSHandler) AddSOSAction(c *gin.Context) {
	sosID := c.Param("id")
	userID, _ := c.Get("user_id")
	responderID := userID.(uuid.UUID)

	var req models.AddSOSActionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	sosUUID, _ := uuid.Parse(sosID)
	actionID := h.logSOSAction(sosUUID, &responderID, req.ActionType, req.ActionData, req.Note)

	c.JSON(http.StatusCreated, gin.H{
		"id":      actionID,
		"message": "Action logged successfully",
	})
}

// Helper function to log SOS actions
func (h *SOSHandler) logSOSAction(sosID uuid.UUID, userID *uuid.UUID, actionType string, actionData map[string]interface{}, note *string) uuid.UUID {
	var actionID uuid.UUID
	
	actionDataJSON, _ := json.Marshal(actionData)
	
	query := `
		INSERT INTO sos_actions (sos_id, user_id, action_type, action_data, note)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id
	`
	
	h.DB.QueryRow(query, sosID, userID, actionType, actionDataJSON, note).Scan(&actionID)
	
	return actionID
}

// Emergency Contacts Management

// GetEmergencyContacts returns emergency contacts for a driver
func (h *SOSHandler) GetEmergencyContacts(c *gin.Context) {
	userID, _ := c.Get("user_id")
	driverID := userID.(uuid.UUID)

	query := `
		SELECT id, driver_id, contact_name, contact_phone, relationship, priority, is_active, created_at, updated_at
		FROM emergency_contacts
		WHERE driver_id = $1 AND is_active = true
		ORDER BY priority ASC
	`

	rows, err := h.DB.Query(query, driverID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch emergency contacts"})
		return
	}
	defer rows.Close()

	var contacts []models.EmergencyContact
	for rows.Next() {
		var contact models.EmergencyContact
		err := rows.Scan(
			&contact.ID, &contact.DriverID, &contact.ContactName, &contact.ContactPhone,
			&contact.Relationship, &contact.Priority, &contact.IsActive,
			&contact.CreatedAt, &contact.UpdatedAt,
		)
		if err != nil {
			continue
		}
		contacts = append(contacts, contact)
	}

	c.JSON(http.StatusOK, contacts)
}

// CreateEmergencyContact creates a new emergency contact
func (h *SOSHandler) CreateEmergencyContact(c *gin.Context) {
	userID, _ := c.Get("user_id")
	driverID := userID.(uuid.UUID)

	var req models.CreateEmergencyContactRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var contactID uuid.UUID
	query := `
		INSERT INTO emergency_contacts (driver_id, contact_name, contact_phone, relationship, priority)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id
	`

	err := h.DB.QueryRow(query, driverID, req.ContactName, req.ContactPhone, req.Relationship, req.Priority).Scan(&contactID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create emergency contact"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":      contactID,
		"message": "Emergency contact created successfully",
	})
}

// DeleteEmergencyContact soft deletes an emergency contact
func (h *SOSHandler) DeleteEmergencyContact(c *gin.Context) {
	contactID := c.Param("id")
	userID, _ := c.Get("user_id")
	driverID := userID.(uuid.UUID)

	query := `
		UPDATE emergency_contacts
		SET is_active = false, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND driver_id = $2
	`

	result, err := h.DB.Exec(query, contactID, driverID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete emergency contact"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Emergency contact not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Emergency contact deleted successfully"})
}
