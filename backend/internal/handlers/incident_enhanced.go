package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// AcknowledgeIncident - Manager acknowledges incident
func (h *IncidentHandler) AcknowledgeIncident(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.AcknowledgeIncidentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check incident exists and is in reported status
	var currentStatus string
	err = h.DB.QueryRow("SELECT status FROM incidents WHERE id = $1", incidentUUID).Scan(&currentStatus)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Incident not found"})
		return
	}
	if currentStatus != "reported" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Incident is not in reported status"})
		return
	}

	// Update incident to acknowledged
	_, err = h.DB.Exec(`
		UPDATE incidents 
		SET status = 'acknowledged',
		    acknowledged_by = $1,
		    assigned_to = $2,
		    estimated_delay_minutes = $3,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
	`, userUUID, req.AssignedTo, req.EstimatedDelayMinutes, incidentUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to acknowledge incident"})
		return
	}

	// Log action
	if req.Notes != nil {
		logIncidentAction(h.DB, incidentUUID, userUUID, "acknowledgement", *req.Notes, nil)
	} else {
		logIncidentAction(h.DB, incidentUUID, userUUID, "acknowledgement", "Incident acknowledged", nil)
	}

	// Notify driver
	var driverID uuid.UUID
	h.DB.QueryRow("SELECT driver_id FROM incidents WHERE id = $1", incidentUUID).Scan(&driverID)
	_ = CreateNotification(h.DB, driverID, "incident",
		"Sự cố đã được xác nhận",
		"Manager đã xác nhận sự cố của bạn và đang xử lý",
		map[string]interface{}{"incident_id": incidentUUID.String()})

	c.JSON(http.StatusOK, gin.H{"message": "Incident acknowledged successfully"})
}

// GetIncidentActions - Get action log for an incident
func (h *IncidentHandler) GetIncidentActions(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	rows, err := h.DB.Query(`
		SELECT 
			ia.id, ia.incident_id, ia.action_type, ia.action_by, ia.description, 
			ia.metadata, ia.created_at,
			u.full_name, u.email
		FROM incident_actions ia
		LEFT JOIN users u ON ia.action_by = u.id
		WHERE ia.incident_id = $1
		ORDER BY ia.created_at DESC
	`, incidentUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	actions := []models.IncidentAction{}
	for rows.Next() {
		var action models.IncidentAction
		var userName, userEmail sql.NullString

		err := rows.Scan(
			&action.ID, &action.IncidentID, &action.ActionType, &action.ActionBy,
			&action.Description, &action.Metadata, &action.CreatedAt,
			&userName, &userEmail,
		)
		if err != nil {
			continue
		}

		if userName.Valid {
			action.User = &models.User{
				ID:       action.ActionBy,
				FullName: userName.String,
				Email:    userEmail.String,
			}
		}

		actions = append(actions, action)
	}

	c.JSON(http.StatusOK, actions)
}

// CreateIncidentAction - Add a comment/note to incident
func (h *IncidentHandler) CreateIncidentAction(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.CreateActionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actionID := logIncidentAction(h.DB, incidentUUID, userUUID, req.ActionType, req.Description, req.Metadata)

	c.JSON(http.StatusCreated, gin.H{
		"id":      actionID,
		"message": "Action logged successfully",
	})
}

// DispatchResource - Dispatch a resource (tow truck, mechanic, etc.)
func (h *IncidentHandler) DispatchResource(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.DispatchResourceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resourceID := uuid.New()
	_, err = h.DB.Exec(`
		INSERT INTO incident_resources (
			id, incident_id, resource_type, resource_name, provider, 
			contact_phone, estimated_cost, status, notes
		) VALUES ($1, $2, $3, $4, $5, $6, $7, 'dispatched', $8)
	`, resourceID, incidentUUID, req.ResourceType, req.ResourceName, req.Provider,
		req.ContactPhone, req.EstimatedCost, req.Notes)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to dispatch resource"})
		return
	}

	// Log action
	description := fmt.Sprintf("Dispatched %s", req.ResourceType)
	if req.Provider != nil {
		description += fmt.Sprintf(" from %s", *req.Provider)
	}
	logIncidentAction(h.DB, incidentUUID, userUUID, "resource_dispatch", description, map[string]interface{}{
		"resource_id":   resourceID.String(),
		"resource_type": req.ResourceType,
	})

	// Notify driver
	var driverID uuid.UUID
	h.DB.QueryRow("SELECT driver_id FROM incidents WHERE id = $1", incidentUUID).Scan(&driverID)
	_ = CreateNotification(h.DB, driverID, "incident",
		"Hỗ trợ đang trên đường",
		fmt.Sprintf("Đã điều %s đến hỗ trợ bạn", getResourceTypeLabel(req.ResourceType)),
		map[string]interface{}{"incident_id": incidentUUID.String()})

	c.JSON(http.StatusCreated, gin.H{
		"id":      resourceID,
		"message": "Resource dispatched successfully",
	})
}

// GetIncidentResources - Get all resources for an incident
func (h *IncidentHandler) GetIncidentResources(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	rows, err := h.DB.Query(`
		SELECT 
			id, incident_id, resource_type, resource_name, provider, contact_phone,
			dispatched_at, arrived_at, completed_at, estimated_cost, actual_cost,
			status, notes, created_at, updated_at
		FROM incident_resources
		WHERE incident_id = $1
		ORDER BY dispatched_at DESC
	`, incidentUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	resources := []models.IncidentResource{}
	for rows.Next() {
		var resource models.IncidentResource
		err := rows.Scan(
			&resource.ID, &resource.IncidentID, &resource.ResourceType, &resource.ResourceName,
			&resource.Provider, &resource.ContactPhone, &resource.DispatchedAt, &resource.ArrivedAt,
			&resource.CompletedAt, &resource.EstimatedCost, &resource.ActualCost, &resource.Status,
			&resource.Notes, &resource.CreatedAt, &resource.UpdatedAt,
		)
		if err != nil {
			continue
		}
		resources = append(resources, resource)
	}

	c.JSON(http.StatusOK, resources)
}

// UpdateResource - Update resource status
func (h *IncidentHandler) UpdateResource(c *gin.Context) {
	incidentID := c.Param("id")
	resourceID := c.Param("resourceId")
	
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}
	
	resourceUUID, err := uuid.Parse(resourceID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid resource ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.UpdateResourceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := "UPDATE incident_resources SET updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{}
	argPos := 1

	if req.Status != nil {
		query += fmt.Sprintf(", status = $%d", argPos)
		args = append(args, *req.Status)
		argPos++
	}
	if req.ArrivedAt != nil {
		query += fmt.Sprintf(", arrived_at = $%d", argPos)
		args = append(args, *req.ArrivedAt)
		argPos++
	}
	if req.CompletedAt != nil {
		query += fmt.Sprintf(", completed_at = $%d", argPos)
		args = append(args, *req.CompletedAt)
		argPos++
	}
	if req.ActualCost != nil {
		query += fmt.Sprintf(", actual_cost = $%d", argPos)
		args = append(args, *req.ActualCost)
		argPos++
	}
	if req.Notes != nil {
		query += fmt.Sprintf(", notes = $%d", argPos)
		args = append(args, *req.Notes)
		argPos++
	}

	query += fmt.Sprintf(" WHERE id = $%d AND incident_id = $%d", argPos, argPos+1)
	args = append(args, resourceUUID, incidentUUID)

	_, err = h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update resource"})
		return
	}

	// Log action
	if req.Status != nil {
		logIncidentAction(h.DB, incidentUUID, userUUID, "resource_update", 
			fmt.Sprintf("Resource status updated to %s", *req.Status), nil)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Resource updated successfully"})
}

// LogCommunication - Log a communication (call, SMS, email)
func (h *IncidentHandler) LogCommunication(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.LogCommunicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	commID := uuid.New()
	_, err = h.DB.Exec(`
		INSERT INTO incident_communications (
			id, incident_id, communication_type, direction, from_user_id, 
			to_user_id, to_external, subject, message, duration_seconds
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, commID, incidentUUID, req.CommunicationType, req.Direction, userUUID,
		req.ToUserID, req.ToExternal, req.Subject, req.Message, req.DurationSeconds)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to log communication"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":      commID,
		"message": "Communication logged successfully",
	})
}

// GetIncidentCommunications - Get communication log
func (h *IncidentHandler) GetIncidentCommunications(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	rows, err := h.DB.Query(`
		SELECT 
			ic.id, ic.incident_id, ic.communication_type, ic.direction,
			ic.from_user_id, ic.to_user_id, ic.from_external, ic.to_external,
			ic.subject, ic.message, ic.duration_seconds, ic.attachments, ic.created_at,
			fu.full_name as from_name, tu.full_name as to_name
		FROM incident_communications ic
		LEFT JOIN users fu ON ic.from_user_id = fu.id
		LEFT JOIN users tu ON ic.to_user_id = tu.id
		WHERE ic.incident_id = $1
		ORDER BY ic.created_at DESC
	`, incidentUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	communications := []models.IncidentCommunication{}
	for rows.Next() {
		var comm models.IncidentCommunication
		var fromName, toName sql.NullString

		err := rows.Scan(
			&comm.ID, &comm.IncidentID, &comm.CommunicationType, &comm.Direction,
			&comm.FromUserID, &comm.ToUserID, &comm.FromExternal, &comm.ToExternal,
			&comm.Subject, &comm.Message, &comm.DurationSeconds, &comm.Attachments, &comm.CreatedAt,
			&fromName, &toName,
		)
		if err != nil {
			continue
		}

		if fromName.Valid && comm.FromUserID != nil {
			comm.FromUser = &models.User{ID: *comm.FromUserID, FullName: fromName.String}
		}
		if toName.Valid && comm.ToUserID != nil {
			comm.ToUser = &models.User{ID: *comm.ToUserID, FullName: toName.String}
		}

		communications = append(communications, comm)
	}

	c.JSON(http.StatusOK, communications)
}

// EscalateIncident - Escalate incident to higher level
func (h *IncidentHandler) EscalateIncident(c *gin.Context) {
	incidentID := c.Param("id")
	incidentUUID, err := uuid.Parse(incidentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid incident ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.EscalateIncidentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Create escalation record
	escalationID := uuid.New()
	_, err = h.DB.Exec(`
		INSERT INTO incident_escalations (
			id, incident_id, escalation_level, escalated_from, escalated_to, reason, auto_escalated
		) VALUES ($1, $2, $3, $4, $5, $6, FALSE)
	`, escalationID, incidentUUID, req.EscalationLevel, userUUID, req.EscalatedTo, req.Reason)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to escalate incident"})
		return
	}

	// Update incident
	_, err = h.DB.Exec(`
		UPDATE incidents 
		SET escalated = TRUE, escalated_at = CURRENT_TIMESTAMP, escalated_to = $1
		WHERE id = $2
	`, req.EscalatedTo, incidentUUID)

	// Log action
	logIncidentAction(h.DB, incidentUUID, userUUID, "escalation", 
		fmt.Sprintf("Escalated to level %d: %s", req.EscalationLevel, req.Reason), nil)

	// Notify escalated person
	_ = CreateNotification(h.DB, req.EscalatedTo, "incident",
		"Sự cố được leo thang",
		fmt.Sprintf("Sự cố đã được leo thang đến bạn. Lý do: %s", req.Reason),
		map[string]interface{}{
			"incident_id":      incidentUUID.String(),
			"escalation_level": req.EscalationLevel,
			"action_required":  true,
		})

	c.JSON(http.StatusCreated, gin.H{
		"id":      escalationID,
		"message": "Incident escalated successfully",
	})
}

// Helper functions

func logIncidentAction(db *sql.DB, incidentID, userID uuid.UUID, actionType, description string, metadata map[string]interface{}) uuid.UUID {
	actionID := uuid.New()
	var metadataJSON *string
	
	if metadata != nil {
		jsonBytes, _ := json.Marshal(metadata)
		jsonStr := string(jsonBytes)
		metadataJSON = &jsonStr
	}

	db.Exec(`
		INSERT INTO incident_actions (id, incident_id, action_type, action_by, description, metadata)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, actionID, incidentID, actionType, userID, description, metadataJSON)

	return actionID
}

func getResourceTypeLabel(resourceType string) string {
	labels := map[string]string{
		"tow_truck":           "xe cứu hộ",
		"replacement_vehicle": "xe thay thế",
		"mechanic":            "thợ sửa xe",
		"medical":             "y tế",
		"police":              "công an",
		"other":               "hỗ trợ",
	}
	if label, ok := labels[resourceType]; ok {
		return label
	}
	return resourceType
}
