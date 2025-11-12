package models

import (
	"time"

	"github.com/google/uuid"
)

type GPSLocation struct {
	ID         uuid.UUID `json:"id" db:"id"`
	TripID     uuid.UUID `json:"trip_id" db:"trip_id"`
	Latitude   float64   `json:"latitude" db:"latitude"`
	Longitude  float64   `json:"longitude" db:"longitude"`
	Speed      *float64  `json:"speed" db:"speed"`
	Heading    *float64  `json:"heading" db:"heading"`
	Accuracy   *float64  `json:"accuracy" db:"accuracy"`
	RecordedAt time.Time `json:"recorded_at" db:"recorded_at"`
}

type CreateGPSLocationRequest struct {
	TripID    uuid.UUID `json:"trip_id" binding:"required"`
	Latitude  float64   `json:"latitude" binding:"required"`
	Longitude float64   `json:"longitude" binding:"required"`
	Speed     *float64  `json:"speed"`
	Heading   *float64  `json:"heading"`
	Accuracy  *float64  `json:"accuracy"`
}
