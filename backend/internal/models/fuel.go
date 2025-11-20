package models

import (
	"time"

	"github.com/google/uuid"
)

// TripFuelSummary represents fuel summary for a trip
type TripFuelSummary struct {
	TripID            uuid.UUID  `json:"trip_id" db:"trip_id"`
	VehicleID         uuid.UUID  `json:"vehicle_id" db:"vehicle_id"`
	DriverID          uuid.UUID  `json:"driver_id" db:"driver_id"`
	FuelStart         *float64   `json:"fuel_start" db:"fuel_start"`
	FuelStartPhotoURL *string    `json:"fuel_start_photo_url" db:"fuel_start_photo_url"`
	FuelStartOdometer *float64   `json:"fuel_start_odometer" db:"fuel_start_odometer"`
	FuelStartTime     *time.Time `json:"fuel_start_time" db:"fuel_start_time"`
	FuelEnd           *float64   `json:"fuel_end" db:"fuel_end"`
	FuelEndPhotoURL   *string    `json:"fuel_end_photo_url" db:"fuel_end_photo_url"`
	FuelEndOdometer   *float64   `json:"fuel_end_odometer" db:"fuel_end_odometer"`
	FuelEndTime       *time.Time `json:"fuel_end_time" db:"fuel_end_time"`
	TotalRefueled     float64    `json:"total_refueled" db:"total_refueled"`
	RefuelCount       int        `json:"refuel_count" db:"refuel_count"`
	TotalRefuelCost   float64    `json:"total_refuel_cost" db:"total_refuel_cost"`
	FuelConsumed      *float64   `json:"fuel_consumed" db:"fuel_consumed"`
	DistanceTraveled  *float64   `json:"distance_traveled" db:"distance_traveled"`
	FuelEfficiency    *float64   `json:"fuel_efficiency" db:"fuel_efficiency"`
	CostPerKm         *float64   `json:"cost_per_km" db:"cost_per_km"`
	AnomalyDetected   bool       `json:"anomaly_detected" db:"anomaly_detected"`
	AnomalyReason     *string    `json:"anomaly_reason" db:"anomaly_reason"`
	ReviewedBy        *uuid.UUID `json:"reviewed_by" db:"reviewed_by"`
	ReviewedAt        *time.Time `json:"reviewed_at" db:"reviewed_at"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at"`
}

// FuelRecord represents a fuel record
type FuelRecord struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	VehicleID       uuid.UUID  `json:"vehicle_id" db:"vehicle_id"`
	DriverID        *uuid.UUID `json:"driver_id" db:"driver_id"`
	TripID          *uuid.UUID `json:"trip_id" db:"trip_id"`
	RecordType      string     `json:"record_type" db:"record_type"`
	FuelAmount      *float64   `json:"fuel_amount" db:"fuel_amount"`
	FuelCost        *float64   `json:"fuel_cost" db:"fuel_cost"`
	PricePerLiter   *float64   `json:"price_per_liter" db:"price_per_liter"`
	StationName     *string    `json:"station_name" db:"station_name"`
	StationLocation *string    `json:"station_location" db:"station_location"` // JSONB
	ReceiptURL      *string    `json:"receipt_url" db:"receipt_url"`
	PhotoURL        *string    `json:"photo_url" db:"photo_url"`
	OdometerReading *float64   `json:"odometer_reading" db:"odometer_reading"`
	DistanceTraveled *float64  `json:"distance_traveled" db:"distance_traveled"`
	FuelEfficiency  *float64   `json:"fuel_efficiency" db:"fuel_efficiency"`
	Notes           *string    `json:"notes" db:"notes"`
	RecordedAt      time.Time  `json:"recorded_at" db:"recorded_at"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at" db:"updated_at"`
}

// Request/Response models

type FuelStartRequest struct {
	FuelStart       float64  `json:"fuel_start" binding:"required,gt=0"`
	PhotoURL        *string  `json:"photo_url"`
	OdometerReading *float64 `json:"odometer_reading"`
	Notes           *string  `json:"notes"`
}

type RefuelRequest struct {
	FuelAmount      float64          `json:"fuel_amount" binding:"required,gt=0"`
	FuelCost        float64          `json:"fuel_cost" binding:"required,gt=0"`
	PricePerLiter   *float64         `json:"price_per_liter"`
	StationName     *string          `json:"station_name"`
	StationLocation *StationLocation `json:"station_location"`
	ReceiptPhotoURL string           `json:"receipt_photo_url" binding:"required"`
	OdometerReading *float64         `json:"odometer_reading"`
	Notes           *string          `json:"notes"`
}

type FuelEndRequest struct {
	FuelEnd         float64  `json:"fuel_end" binding:"required,gt=0"`
	PhotoURL        *string  `json:"photo_url"`
	OdometerReading *float64 `json:"odometer_reading"`
	Notes           *string  `json:"notes"`
}

type StationLocation struct {
	Lat     float64 `json:"lat"`
	Lng     float64 `json:"lng"`
	Address *string `json:"address"`
}

type FuelSummaryResponse struct {
	TripFuelSummary
	Refuels []FuelRecord `json:"refuels"`
}

// Vehicle Fuel Management Models (for fuel.go handler)

type CreateRefuelRequest struct {
	VehicleID       uuid.UUID        `json:"vehicle_id" binding:"required"`
	DriverID        *uuid.UUID       `json:"driver_id"`
	TripID          *uuid.UUID       `json:"trip_id"`
	FuelAmount      float64          `json:"fuel_amount" binding:"required,gt=0"`
	FuelCost        float64          `json:"fuel_cost" binding:"required,gt=0"`
	StationName     *string          `json:"station_name"`
	StationLocation *string          `json:"station_location"` // JSONB string
	ReceiptURL      *string          `json:"receipt_url"`
	OdometerReading *float64         `json:"odometer_reading"`
	Notes           *string          `json:"notes"`
	RecordedAt      *string          `json:"recorded_at"` // RFC3339 format
}

type FuelRecordWithDetails struct {
	FuelRecord
	VehicleLicensePlate *string `json:"vehicle_license_plate"`
	DriverName          *string `json:"driver_name"`
	TripCode            *string `json:"trip_code"`
}

type VehicleFuelStatus struct {
	VehicleID             uuid.UUID  `json:"vehicle_id" db:"vehicle_id"`
	CurrentFuelLevel      float64    `json:"current_fuel_level" db:"current_fuel_level"`
	TankCapacity          float64    `json:"tank_capacity" db:"tank_capacity"`
	LastRefuelDate        *time.Time `json:"last_refuel_date" db:"last_refuel_date"`
	LastOdometerReading   float64    `json:"last_odometer_reading" db:"last_odometer_reading"`
	AverageFuelEfficiency *float64   `json:"average_fuel_efficiency" db:"average_fuel_efficiency"`
	TotalFuelCost         float64    `json:"total_fuel_cost" db:"total_fuel_cost"`
	TotalFuelAmount       float64    `json:"total_fuel_amount" db:"total_fuel_amount"`
	TotalDistance         float64    `json:"total_distance" db:"total_distance"`
	UpdatedAt             time.Time  `json:"updated_at" db:"updated_at"`
}

type FuelStatistics struct {
	TotalCost            float64 `json:"total_cost"`
	TotalAmount          float64 `json:"total_amount"`
	TotalDistance        float64 `json:"total_distance"`
	AverageEfficiency    float64 `json:"average_efficiency"`
	AveragePricePerLiter float64 `json:"average_price_per_liter"`
	RefuelCount          int     `json:"refuel_count"`
}
