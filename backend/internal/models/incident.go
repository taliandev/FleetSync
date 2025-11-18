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
	ResolvedAt      *time.Time `json:"resolved_at" db:"resolved_at"`
	ResolvedBy      *uuid.UUID `json:"resolved_by" db:"resolved_by"`
	ResolutionNotes *string    `json:"resolution_notes" db:"resolution_notes"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at" db:"updated_at"`

	// Joined data
	Trip     *Trip `json:"trip,omitempty"`
	Driver   *User `json:"driver,omitempty"`
	Resolver *User `json:"resolver,omitempty"`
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
	ResolutionNotes string `json:"resolution_notes" binding:"required"`
}
