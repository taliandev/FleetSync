package models

import (
	"time"

	"github.com/google/uuid"
)

// TripCargo represents cargo/products loaded on a trip
type TripCargo struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	TripID      uuid.UUID  `json:"trip_id" db:"trip_id"`
	ProductID   uuid.UUID  `json:"product_id" db:"product_id"`
	Quantity    float64    `json:"quantity" db:"quantity"`
	Unit        string     `json:"unit" db:"unit"`
	Weight      *float64   `json:"weight" db:"weight"`
	Volume      *float64   `json:"volume" db:"volume"`
	Status      string     `json:"status" db:"status"`
	LoadedAt    *time.Time `json:"loaded_at" db:"loaded_at"`
	DeliveredAt *time.Time `json:"delivered_at" db:"delivered_at"`
	Notes       *string    `json:"notes" db:"notes"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`

	// Joined data
	Product *Product `json:"product,omitempty"`
}

// CargoItem for creating/updating trip cargo
type CargoItem struct {
	ProductID uuid.UUID `json:"product_id" binding:"required"`
	Quantity  float64   `json:"quantity" binding:"required,gt=0"`
	Notes     *string   `json:"notes"`
}

// CreateTripWithCargoRequest includes cargo items
type CreateTripWithCargoRequest struct {
	VehicleID              uuid.UUID    `json:"vehicle_id" binding:"required"`
	DriverID               uuid.UUID    `json:"driver_id" binding:"required"`
	OriginWarehouseID      uuid.UUID    `json:"origin_warehouse_id" binding:"required"`
	DestinationWarehouseID uuid.UUID    `json:"destination_warehouse_id" binding:"required"`
	RouteID                NullableUUID `json:"route_id"`
	ScheduledStartTime     string       `json:"scheduled_start_time" binding:"required"`
	ScheduledEndTime       string       `json:"scheduled_end_time" binding:"required"`
	Notes                  *string      `json:"notes"`
	CargoItems             []CargoItem  `json:"cargo_items" binding:"required,min=1"`
}

// UpdateTripCargoRequest for updating cargo items
type UpdateTripCargoRequest struct {
	CargoItems []CargoItem `json:"cargo_items" binding:"required,min=1"`
}

// TripWithCargo includes trip details and cargo
type TripWithCargo struct {
	Trip       *Trip         `json:"trip"`
	CargoItems []TripCargo   `json:"cargo_items"`
	TotalWeight float64      `json:"total_weight"`
	TotalVolume float64      `json:"total_volume"`
}

// LoadSummary for trip load analysis
type LoadSummary struct {
	TotalItems   int     `json:"total_items"`
	TotalWeight  float64 `json:"total_weight"`
	TotalVolume  float64 `json:"total_volume"`
	VehicleCapacity float64 `json:"vehicle_capacity"`
	LoadPercentage  float64 `json:"load_percentage"`
}
