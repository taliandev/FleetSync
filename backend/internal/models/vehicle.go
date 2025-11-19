package models

import (
	"time"

	"github.com/google/uuid"
)

type Vehicle struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	LicensePlate    string     `json:"license_plate" db:"license_plate"`
	VehicleType     string     `json:"vehicle_type" db:"vehicle_type"`
	PayloadCapacity float64    `json:"payload_capacity" db:"payload_capacity"` // Payload capacity in tons
	Status          string     `json:"status" db:"status"`
	CurrentDriverID *uuid.UUID `json:"current_driver_id" db:"current_driver_id"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at" db:"updated_at"`
}

type CreateVehicleRequest struct {
	LicensePlate    string  `json:"license_plate" binding:"required"`
	VehicleType     string  `json:"vehicle_type" binding:"required"`
	PayloadCapacity float64 `json:"payload_capacity" binding:"required"`
}

type UpdateVehicleRequest struct {
	VehicleType     *string  `json:"vehicle_type"`
	PayloadCapacity *float64 `json:"payload_capacity"`
	Status          *string  `json:"status"`
}
