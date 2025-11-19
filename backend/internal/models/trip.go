package models

import (
	"time"

	"github.com/google/uuid"
)

type Trip struct {
	ID                     uuid.UUID  `json:"id" db:"id"`
	TripCode               string     `json:"trip_code" db:"trip_code"`
	VehicleID              uuid.UUID  `json:"vehicle_id" db:"vehicle_id"`
	DriverID               uuid.UUID  `json:"driver_id" db:"driver_id"`
	ManagerID              *uuid.UUID `json:"manager_id" db:"manager_id"`
	OriginWarehouseID      uuid.UUID  `json:"origin_warehouse_id" db:"origin_warehouse_id"`
	DestinationWarehouseID uuid.UUID  `json:"destination_warehouse_id" db:"destination_warehouse_id"`
	Status                 string     `json:"status" db:"status"`
	ScheduledStartTime     *time.Time `json:"scheduled_start_time" db:"scheduled_start_time"`
	ActualStartTime        *time.Time `json:"actual_start_time" db:"actual_start_time"`
	ScheduledEndTime       *time.Time `json:"scheduled_end_time" db:"scheduled_end_time"`
	ActualEndTime          *time.Time `json:"actual_end_time" db:"actual_end_time"`
	EstimatedDistance      *float64   `json:"estimated_distance" db:"estimated_distance"`
	ActualDistance         *float64   `json:"actual_distance" db:"actual_distance"`
	EstimatedDuration      *int       `json:"estimated_duration" db:"estimated_duration"`
	ActualDuration         *int       `json:"actual_duration" db:"actual_duration"`
	Notes                  *string    `json:"notes" db:"notes"`
	CreatedAt              time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at" db:"updated_at"`

	// Joined data
	Vehicle              *Vehicle   `json:"vehicle,omitempty"`
	Driver               *User      `json:"driver,omitempty"`
	OriginWarehouse      *Warehouse `json:"origin_warehouse,omitempty"`
	DestinationWarehouse *Warehouse `json:"destination_warehouse,omitempty"`
}

type CreateTripRequest struct {
	VehicleID              uuid.UUID   `json:"vehicle_id" binding:"required"`
	DriverID               uuid.UUID   `json:"driver_id" binding:"required"`
	OriginWarehouseID      uuid.UUID   `json:"origin_warehouse_id" binding:"required"`
	DestinationWarehouseID uuid.UUID   `json:"destination_warehouse_id" binding:"required"`
	RouteID                *uuid.UUID  `json:"route_id"`
	ScheduledStartTime     string      `json:"scheduled_start_time" binding:"required"`
	ScheduledEndTime       string      `json:"scheduled_end_time" binding:"required"`
	Notes                  *string     `json:"notes"`
	CargoItems             []CargoItem `json:"cargo_items"` // Optional cargo items - defined in cargo.go
}

type UpdateTripRequest struct {
	VehicleID              *uuid.UUID `json:"vehicle_id"`
	DriverID               *uuid.UUID `json:"driver_id"`
	OriginWarehouseID      *uuid.UUID `json:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID `json:"destination_warehouse_id"`
	RouteID                *uuid.UUID `json:"route_id"`
	ScheduledStartTime     string     `json:"scheduled_start_time"`
	ScheduledEndTime       string     `json:"scheduled_end_time"`
	Notes                  *string    `json:"notes"`
}

type UpdateTripStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=assigned in_progress completed cancelled"`
}
