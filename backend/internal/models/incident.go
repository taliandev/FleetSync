package models

import (
	"time"

	"github.com/google/uuid"
)

type Incident struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	IncidentCode    string     `json:"incident_code" db:"incident_code"`
	TripID          *uuid.UUID `json:"trip_id" db:"trip_id"`
	DriverID        uuid.UUID  `json:"driver_id" db:"driver_id"`
	IncidentType    string     `json:"incident_type" db:"incident_type"`
	Severity        string     `json:"severity" db:"severity"`
	Location        string     `json:"location" db:"location"` // JSONB stored as string
	Description     *string    `json:"description" db:"description"`
	PhotoURLs       string     `json:"photo_urls" db:"photo_urls"` // JSONB stored as string
	Status          string     `json:"status" db:"status"`
	
	// Assignment & Acknowledgement
	AssignedTo      *uuid.UUID `json:"assigned_to" db:"assigned_to"`
	AcknowledgedAt  *time.Time `json:"acknowledged_at" db:"acknowledged_at"`
	AcknowledgedBy  *uuid.UUID `json:"acknowledged_by" db:"acknowledged_by"`
	InProgressAt    *time.Time `json:"in_progress_at" db:"in_progress_at"`
	
	// Resolution
	ResolvedAt      *time.Time `json:"resolved_at" db:"resolved_at"`
	ResolvedBy      *uuid.UUID `json:"resolved_by" db:"resolved_by"`
	ResolutionNotes *string    `json:"resolution_notes" db:"resolution_notes"`
	
	// SLA Tracking
	AcknowledgeDeadline *time.Time `json:"acknowledge_deadline" db:"acknowledge_deadline"`
	ResolveDeadline     *time.Time `json:"resolve_deadline" db:"resolve_deadline"`
	AcknowledgeSLAMet   *bool      `json:"acknowledge_sla_met" db:"acknowledge_sla_met"`
	ResolveSLAMet       *bool      `json:"resolve_sla_met" db:"resolve_sla_met"`
	
	// Impact Assessment
	EstimatedDelayMinutes *int     `json:"estimated_delay_minutes" db:"estimated_delay_minutes"`
	ActualDelayMinutes    *int     `json:"actual_delay_minutes" db:"actual_delay_minutes"`
	CostImpact            *float64 `json:"cost_impact" db:"cost_impact"`
	CustomerNotified      bool     `json:"customer_notified" db:"customer_notified"`
	InsuranceClaimed      bool     `json:"insurance_claimed" db:"insurance_claimed"`
	
	// Escalation
	Escalated   bool       `json:"escalated" db:"escalated"`
	EscalatedAt *time.Time `json:"escalated_at" db:"escalated_at"`
	EscalatedTo *uuid.UUID `json:"escalated_to" db:"escalated_to"`
	
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`

	// Joined data
	Trip     *Trip `json:"trip,omitempty"`
	Driver   *User `json:"driver,omitempty"`
	Resolver *User `json:"resolver,omitempty"`
	Assignee *User `json:"assignee,omitempty"`
}

type IncidentLocation struct {
	Lat     float64 `json:"lat"`
	Lng     float64 `json:"lng"`
	Address string  `json:"address,omitempty"`
}

type CreateIncidentRequest struct {
	TripID       *uuid.UUID        `json:"trip_id"`
	IncidentType string            `json:"incident_type" binding:"required,oneof=accident breakdown traffic weather landslide flood road_closed other"`
	Severity     string            `json:"severity" binding:"omitempty,oneof=low medium high critical"`
	Location     IncidentLocation  `json:"location" binding:"required"`
	Description  *string           `json:"description"`
	PhotoURLs    []string          `json:"photo_urls"`
}

type UpdateIncidentRequest struct {
	Status          *string   `json:"status" binding:"omitempty,oneof=reported acknowledged in_progress resolved closed"`
	Severity        *string   `json:"severity" binding:"omitempty,oneof=low medium high critical"`
	Description     *string   `json:"description"`
	ResolutionNotes *string   `json:"resolution_notes"`
}

type ResolveIncidentRequest struct {
	ResolutionNotes       string  `json:"resolution_notes" binding:"required"`
	ActualDelayMinutes    *int    `json:"actual_delay_minutes"`
	CostImpact            *float64 `json:"cost_impact"`
	CustomerNotified      *bool   `json:"customer_notified"`
	InsuranceClaimed      *bool   `json:"insurance_claimed"`
}

type AcknowledgeIncidentRequest struct {
	AssignedTo          *uuid.UUID `json:"assigned_to"`
	EstimatedDelayMinutes *int     `json:"estimated_delay_minutes"`
	Notes               *string    `json:"notes"`
}

// Incident Action Log
type IncidentAction struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	IncidentID  uuid.UUID  `json:"incident_id" db:"incident_id"`
	ActionType  string     `json:"action_type" db:"action_type"`
	ActionBy    uuid.UUID  `json:"action_by" db:"action_by"`
	Description string     `json:"description" db:"description"`
	Metadata    *string    `json:"metadata" db:"metadata"` // JSONB
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	
	// Joined
	User *User `json:"user,omitempty"`
}

type CreateActionRequest struct {
	ActionType  string                 `json:"action_type" binding:"required"`
	Description string                 `json:"description" binding:"required"`
	Metadata    map[string]interface{} `json:"metadata"`
}

// Resource Dispatch
type IncidentResource struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	IncidentID    uuid.UUID  `json:"incident_id" db:"incident_id"`
	ResourceType  string     `json:"resource_type" db:"resource_type"`
	ResourceName  *string    `json:"resource_name" db:"resource_name"`
	Provider      *string    `json:"provider" db:"provider"`
	ContactPhone  *string    `json:"contact_phone" db:"contact_phone"`
	DispatchedAt  time.Time  `json:"dispatched_at" db:"dispatched_at"`
	ArrivedAt     *time.Time `json:"arrived_at" db:"arrived_at"`
	CompletedAt   *time.Time `json:"completed_at" db:"completed_at"`
	EstimatedCost *float64   `json:"estimated_cost" db:"estimated_cost"`
	ActualCost    *float64   `json:"actual_cost" db:"actual_cost"`
	Status        string     `json:"status" db:"status"`
	Notes         *string    `json:"notes" db:"notes"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at" db:"updated_at"`
}

type DispatchResourceRequest struct {
	ResourceType  string   `json:"resource_type" binding:"required,oneof=tow_truck replacement_vehicle mechanic medical police other"`
	ResourceName  *string  `json:"resource_name"`
	Provider      *string  `json:"provider"`
	ContactPhone  *string  `json:"contact_phone"`
	EstimatedCost *float64 `json:"estimated_cost"`
	Notes         *string  `json:"notes"`
}

type UpdateResourceRequest struct {
	Status      *string    `json:"status" binding:"omitempty,oneof=dispatched en_route arrived completed cancelled"`
	ArrivedAt   *time.Time `json:"arrived_at"`
	CompletedAt *time.Time `json:"completed_at"`
	ActualCost  *float64   `json:"actual_cost"`
	Notes       *string    `json:"notes"`
}

// Communication Log
type IncidentCommunication struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	IncidentID        uuid.UUID  `json:"incident_id" db:"incident_id"`
	CommunicationType string     `json:"communication_type" db:"communication_type"`
	Direction         string     `json:"direction" db:"direction"`
	FromUserID        *uuid.UUID `json:"from_user_id" db:"from_user_id"`
	ToUserID          *uuid.UUID `json:"to_user_id" db:"to_user_id"`
	FromExternal      *string    `json:"from_external" db:"from_external"`
	ToExternal        *string    `json:"to_external" db:"to_external"`
	Subject           *string    `json:"subject" db:"subject"`
	Message           string     `json:"message" db:"message"`
	DurationSeconds   *int       `json:"duration_seconds" db:"duration_seconds"`
	Attachments       *string    `json:"attachments" db:"attachments"` // JSONB
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	
	// Joined
	FromUser *User `json:"from_user,omitempty"`
	ToUser   *User `json:"to_user,omitempty"`
}

type LogCommunicationRequest struct {
	CommunicationType string     `json:"communication_type" binding:"required,oneof=call sms email chat internal_note"`
	Direction         string     `json:"direction" binding:"required,oneof=inbound outbound"`
	ToUserID          *uuid.UUID `json:"to_user_id"`
	ToExternal        *string    `json:"to_external"`
	Subject           *string    `json:"subject"`
	Message           string     `json:"message" binding:"required"`
	DurationSeconds   *int       `json:"duration_seconds"`
}

// Escalation
type IncidentEscalation struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	IncidentID      uuid.UUID  `json:"incident_id" db:"incident_id"`
	EscalationLevel int        `json:"escalation_level" db:"escalation_level"`
	EscalatedFrom   *uuid.UUID `json:"escalated_from" db:"escalated_from"`
	EscalatedTo     uuid.UUID  `json:"escalated_to" db:"escalated_to"`
	Reason          string     `json:"reason" db:"reason"`
	AutoEscalated   bool       `json:"auto_escalated" db:"auto_escalated"`
	Acknowledged    bool       `json:"acknowledged" db:"acknowledged"`
	AcknowledgedAt  *time.Time `json:"acknowledged_at" db:"acknowledged_at"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
	
	// Joined
	EscalatedToUser *User `json:"escalated_to_user,omitempty"`
}

type EscalateIncidentRequest struct {
	EscalatedTo     uuid.UUID `json:"escalated_to" binding:"required"`
	Reason          string    `json:"reason" binding:"required"`
	EscalationLevel int       `json:"escalation_level" binding:"required,min=1,max=3"`
}
