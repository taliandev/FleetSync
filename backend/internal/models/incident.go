package models

import (
	"time"

	"github.com/google/uuid"
)

type Incident struct {
	ID           uuid.UUID  `json:"id" db:"id"`
	TripID       uuid.UUID  `json:"trip_id" db:"trip_id"`
	DriverID     uuid.UUID  `json:"driver_id" db:"driver_id"`
	IncidentType string     `json:"incident_type" db:"incident_type"`
	Description  *string    `json:"description" db:"description"`
	ImageURLs    []string   `json:"image_urls" db:"image_urls"`
	Latitude     *float64   `json:"latitude" db:"latitude"`
	Longitude    *float64   `json:"longitude" db:"longitude"`
	Status       string     `json:"status" db:"status"`
	ResolvedBy   *uuid.UUID `json:"resolved_by" db:"resolved_by"`
	ResolvedAt   *time.Time `json:"resolved_at" db:"resolved_at"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at"`
}

type CreateIncidentRequest struct {
	TripID       uuid.UUID `json:"trip_id" binding:"required"`
	IncidentType string    `json:"incident_type" binding:"required,oneof=breakdown traffic_jam delay accident other"`
	Description  *string   `json:"description"`
	ImageURLs    []string  `json:"image_urls"`
	Latitude     *float64  `json:"latitude"`
	Longitude    *float64  `json:"longitude"`
}
