package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
)

// EventsHandler handles transfer request events
type EventsHandler struct {
	db *sql.DB
}

// NewEventsHandler creates a new events handler
func NewEventsHandler(db *sql.DB) *EventsHandler {
	return &EventsHandler{db: db}
}

// EmitEvent creates and stores an event
func (h *EventsHandler) EmitEvent(requestID uuid.UUID, eventType string, eventData map[string]interface{}, createdBy *uuid.UUID) error {
	eventDataJSON, err := json.Marshal(eventData)
	if err != nil {
		return fmt.Errorf("failed to marshal event data: %w", err)
	}

	_, err = h.db.Exec(`
		INSERT INTO transfer_request_events (request_id, event_type, event_data, created_by)
		VALUES ($1, $2, $3, $4)
	`, requestID, eventType, eventDataJSON, createdBy)

	if err != nil {
		return fmt.Errorf("failed to store event: %w", err)
	}

	// TODO: Publish to message queue for async processing
	// - Send notifications
	// - Update analytics
	// - Trigger webhooks

	fmt.Printf("📢 [EVENT] %s for request %s\n", eventType, requestID)
	return nil
}

// GetEvents retrieves events for a transfer request
func (h *EventsHandler) GetEvents(requestID uuid.UUID) ([]models.TransferRequestEvent, error) {
	rows, err := h.db.Query(`
		SELECT id, request_id, event_type, event_data, created_at, created_by
		FROM transfer_request_events
		WHERE request_id = $1
		ORDER BY created_at DESC
	`, requestID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.TransferRequestEvent
	for rows.Next() {
		var event models.TransferRequestEvent
		var eventDataJSON []byte

		err := rows.Scan(
			&event.ID,
			&event.RequestID,
			&event.EventType,
			&eventDataJSON,
			&event.CreatedAt,
			&event.CreatedBy,
		)
		if err != nil {
			continue
		}

		// Parse event data
		if len(eventDataJSON) > 0 {
			json.Unmarshal(eventDataJSON, &event.EventData)
		}

		events = append(events, event)
	}

	return events, nil
}

// GetEventsByType retrieves events by type
func (h *EventsHandler) GetEventsByType(eventType string, limit int) ([]models.TransferRequestEvent, error) {
	if limit <= 0 {
		limit = 100
	}

	rows, err := h.db.Query(`
		SELECT id, request_id, event_type, event_data, created_at, created_by
		FROM transfer_request_events
		WHERE event_type = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, eventType, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.TransferRequestEvent
	for rows.Next() {
		var event models.TransferRequestEvent
		var eventDataJSON []byte

		err := rows.Scan(
			&event.ID,
			&event.RequestID,
			&event.EventType,
			&eventDataJSON,
			&event.CreatedAt,
			&event.CreatedBy,
		)
		if err != nil {
			continue
		}

		if len(eventDataJSON) > 0 {
			json.Unmarshal(eventDataJSON, &event.EventData)
		}

		events = append(events, event)
	}

	return events, nil
}

// GetRecentEvents retrieves recent events across all requests
func (h *EventsHandler) GetRecentEvents(companyID uuid.UUID, limit int) ([]models.TransferRequestEvent, error) {
	if limit <= 0 {
		limit = 50
	}

	rows, err := h.db.Query(`
		SELECT e.id, e.request_id, e.event_type, e.event_data, e.created_at, e.created_by
		FROM transfer_request_events e
		JOIN transfer_requests tr ON e.request_id = tr.id
		WHERE tr.company_id = $1
		ORDER BY e.created_at DESC
		LIMIT $2
	`, companyID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.TransferRequestEvent
	for rows.Next() {
		var event models.TransferRequestEvent
		var eventDataJSON []byte

		err := rows.Scan(
			&event.ID,
			&event.RequestID,
			&event.EventType,
			&eventDataJSON,
			&event.CreatedAt,
			&event.CreatedBy,
		)
		if err != nil {
			continue
		}

		if len(eventDataJSON) > 0 {
			json.Unmarshal(eventDataJSON, &event.EventData)
		}

		events = append(events, event)
	}

	return events, nil
}

// Helper function to create event data map
func CreateEventData(fields map[string]interface{}) map[string]interface{} {
	data := make(map[string]interface{})
	data["timestamp"] = time.Now().Format(time.RFC3339)
	for k, v := range fields {
		data[k] = v
	}
	return data
}
