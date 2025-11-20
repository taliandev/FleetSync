package models

import (
	"time"

	"github.com/google/uuid"
)

type SOSType string
type SOSSeverity string
type SOSStatus string

const (
	SOSTypeManual      SOSType = "manual"
	SOSTypeAutoCrash   SOSType = "auto_crash"
	SOSTypeAutoTimeout SOSType = "auto_timeout"

	SOSSeverityLow      SOSSeverity = "low"
	SOSSeverityMedium   SOSSeverity = "medium"
	SOSSeverityHigh     SOSSeverity = "high"
	SOSSeverityCritical SOSSeverity = "critical"

	SOSStatusPending      SOSStatus = "pending"
	SOSStatusAcknowledged SOSStatus = "acknowledged"
	SOSStatusResponding   SOSStatus = "responding"
	SOSStatusResolved     SOSStatus = "resolved"
	SOSStatusFalseAlarm   SOSStatus = "false_alarm"
)

type EmergencySOS struct {
	ID       uuid.UUID `json:"id"`
	DriverID uuid.UUID `json:"driver_id"`
	TripID   *uuid.UUID `json:"trip_id,omitempty"`

	// Location
	Latitude  float64  `json:"latitude"`
	Longitude float64  `json:"longitude"`
	Accuracy  *float64 `json:"accuracy,omitempty"`
	Altitude  *float64 `json:"altitude,omitempty"`
	Speed     *float64 `json:"speed,omitempty"`
	Heading   *float64 `json:"heading,omitempty"`

	// SOS Details
	SOSType      SOSType     `json:"sos_type"`
	Severity     SOSSeverity `json:"severity"`
	Status       SOSStatus   `json:"status"`
	ImpactGForce *float64    `json:"impact_g_force,omitempty"`
	SpeedChange  *float64    `json:"speed_change,omitempty"`

	// Response tracking
	AcknowledgedAt *time.Time `json:"acknowledged_at,omitempty"`
	AcknowledgedBy *uuid.UUID `json:"acknowledged_by,omitempty"`
	RespondedAt    *time.Time `json:"responded_at,omitempty"`
	RespondedBy    *uuid.UUID `json:"responded_by,omitempty"`
	ResolvedAt     *time.Time `json:"resolved_at,omitempty"`
	ResolvedBy     *uuid.UUID `json:"resolved_by,omitempty"`

	// Notes
	DriverNote    *string  `json:"driver_note,omitempty"`
	ResponderNote *string  `json:"responder_note,omitempty"`
	MediaURLs     []string `json:"media_urls,omitempty"`

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type SOSAction struct {
	ID         uuid.UUID              `json:"id"`
	SOSID      uuid.UUID              `json:"sos_id"`
	UserID     *uuid.UUID             `json:"user_id,omitempty"`
	ActionType string                 `json:"action_type"`
	ActionData map[string]interface{} `json:"action_data,omitempty"`
	Note       *string                `json:"note,omitempty"`
	CreatedAt  time.Time              `json:"created_at"`
}

type EmergencyContact struct {
	ID           uuid.UUID `json:"id"`
	DriverID     uuid.UUID `json:"driver_id"`
	ContactName  string    `json:"contact_name"`
	ContactPhone string    `json:"contact_phone"`
	Relationship *string   `json:"relationship,omitempty"`
	Priority     int       `json:"priority"`
	IsActive     bool      `json:"is_active"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// Request/Response DTOs
type CreateSOSRequest struct {
	TripID       *uuid.UUID `json:"trip_id,omitempty"`
	Latitude     float64    `json:"latitude" binding:"required"`
	Longitude    float64    `json:"longitude" binding:"required"`
	Accuracy     *float64   `json:"accuracy,omitempty"`
	Altitude     *float64   `json:"altitude,omitempty"`
	Speed        *float64   `json:"speed,omitempty"`
	Heading      *float64   `json:"heading,omitempty"`
	SOSType      SOSType    `json:"sos_type" binding:"required"`
	ImpactGForce *float64   `json:"impact_g_force,omitempty"`
	SpeedChange  *float64   `json:"speed_change,omitempty"`
	DriverNote   *string    `json:"driver_note,omitempty"`
	MediaURLs    []string   `json:"media_urls,omitempty"`
}

type UpdateSOSStatusRequest struct {
	Status        SOSStatus `json:"status" binding:"required"`
	ResponderNote *string   `json:"responder_note,omitempty"`
}

type AddSOSActionRequest struct {
	ActionType string                 `json:"action_type" binding:"required"`
	ActionData map[string]interface{} `json:"action_data,omitempty"`
	Note       *string                `json:"note,omitempty"`
}

type ActiveSOSView struct {
	EmergencySOS
	DriverName          string  `json:"driver_name"`
	DriverPhone         string  `json:"driver_phone"`
	DriverAvatar        *string `json:"driver_avatar,omitempty"`
	AcknowledgedByName  *string `json:"acknowledged_by_name,omitempty"`
	SecondsElapsed      float64 `json:"seconds_elapsed"`
}

type CreateEmergencyContactRequest struct {
	ContactName  string  `json:"contact_name" binding:"required"`
	ContactPhone string  `json:"contact_phone" binding:"required"`
	Relationship *string `json:"relationship,omitempty"`
	Priority     int     `json:"priority"`
}
