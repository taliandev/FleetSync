package models

import (
	"time"

	"github.com/google/uuid"
)

type FuelRecord struct {
	ID               uuid.UUID  `json:"id"`
	VehicleID        uuid.UUID  `json:"vehicle_id"`
	DriverID         *uuid.UUID `json:"driver_id,omitempty"`
	TripID           *uuid.UUID `json:"trip_id,omitempty"`
	RecordType       string     `json:"record_type"` // refuel, consumption
	FuelAmount       *float64   `json:"fuel_amount,omitempty"`
	FuelCost         *float64   `json:"fuel_cost,omitempty"`
	PricePerLiter    *float64   `json:"price_per_liter,omitempty"`
	StationName      *string    `json:"station_name,omitempty"`
	StationLocation  *string    `json:"station_location,omitempty"`
	ReceiptURL       *string    `json:"receipt_url,omitempty"`
	OdometerReading  *float64   `json:"odometer_reading,omitempty"`
	DistanceTraveled *float64   `json:"distance_traveled,omitempty"`
	FuelEfficiency   *float64   `json:"fuel_efficiency,omitempty"`
	Notes            *string    `json:"notes,omitempty"`
	RecordedAt       time.Time  `json:"recorded_at"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`
}

type FuelRecordWithDetails struct {
	FuelRecord
	VehicleLicensePlate string  `json:"vehicle_license_plate"`
	DriverName          *string `json:"driver_name,omitempty"`
	TripCode            *string `json:"trip_code,omitempty"`
}

type VehicleFuelStatus struct {
	VehicleID              uuid.UUID  `json:"vehicle_id"`
	CurrentFuelLevel       float64    `json:"current_fuel_level"`
	TankCapacity           float64    `json:"tank_capacity"`
	LastRefuelDate         *time.Time `json:"last_refuel_date,omitempty"`
	LastOdometerReading    float64    `json:"last_odometer_reading"`
	AverageFuelEfficiency  *float64   `json:"average_fuel_efficiency,omitempty"`
	TotalFuelCost          float64    `json:"total_fuel_cost"`
	TotalFuelAmount        float64    `json:"total_fuel_amount"`
	TotalDistance          float64    `json:"total_distance"`
	UpdatedAt              time.Time  `json:"updated_at"`
}

type CreateRefuelRequest struct {
	VehicleID       uuid.UUID  `json:"vehicle_id" binding:"required"`
	DriverID        *uuid.UUID `json:"driver_id"`
	TripID          *uuid.UUID `json:"trip_id"`
	FuelAmount      float64    `json:"fuel_amount" binding:"required,gt=0"`
	FuelCost        float64    `json:"fuel_cost" binding:"required,gt=0"`
	StationName     *string    `json:"station_name"`
	StationLocation *string    `json:"station_location"`
	ReceiptURL      *string    `json:"receipt_url"`
	OdometerReading float64    `json:"odometer_reading" binding:"required,gt=0"`
	Notes           *string    `json:"notes"`
	RecordedAt      *string    `json:"recorded_at"`
}

type FuelStatistics struct {
	TotalCost            float64 `json:"total_cost"`
	TotalAmount          float64 `json:"total_amount"`
	TotalDistance        float64 `json:"total_distance"`
	AverageEfficiency    float64 `json:"average_efficiency"`
	AveragePricePerLiter float64 `json:"average_price_per_liter"`
	RefuelCount          int     `json:"refuel_count"`
}
