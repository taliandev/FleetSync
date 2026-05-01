package models

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// NullableUUID is a custom type that handles empty strings as nil
type NullableUUID struct {
	uuid.UUID
	Valid bool
}

// UnmarshalJSON implements json.Unmarshaler
func (nu *NullableUUID) UnmarshalJSON(data []byte) error {
	var s string
	if err := json.Unmarshal(data, &s); err != nil {
		return err
	}
	
	if s == "" {
		nu.Valid = false
		return nil
	}
	
	parsed, err := uuid.Parse(s)
	if err != nil {
		return err
	}
	
	nu.UUID = parsed
	nu.Valid = true
	return nil
}

// MarshalJSON implements json.Marshaler
func (nu NullableUUID) MarshalJSON() ([]byte, error) {
	if !nu.Valid {
		return json.Marshal(nil)
	}
	return json.Marshal(nu.UUID)
}

// ToPointer returns a pointer to the UUID if valid, nil otherwise
func (nu NullableUUID) ToPointer() *uuid.UUID {
	if !nu.Valid {
		return nil
	}
	return &nu.UUID
}

type Trip struct {
	ID                     uuid.UUID  `json:"id" db:"id"`
	TripCode               string     `json:"trip_code" db:"trip_code"`
	TransferRequestID      *uuid.UUID `json:"transfer_request_id,omitempty" db:"transfer_request_id"` // ⭐ NEW: Link to TR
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
	AcceptedAt             *time.Time  `json:"accepted_at" db:"accepted_at"`
	RejectedAt             *time.Time  `json:"rejected_at" db:"rejected_at"`
	RejectionReason        *string     `json:"rejection_reason" db:"rejection_reason"`
	RejectionCategory      *string     `json:"rejection_category" db:"rejection_category"`
	RejectionRequestedAt   *time.Time  `json:"rejection_requested_at" db:"rejection_requested_at"`
	RejectionApprovedBy    *uuid.UUID  `json:"rejection_approved_by" db:"rejection_approved_by"`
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
	VehicleID              uuid.UUID     `json:"vehicle_id" binding:"required"`
	DriverID               uuid.UUID     `json:"driver_id" binding:"required"`
	OriginWarehouseID      uuid.UUID     `json:"origin_warehouse_id" binding:"required"`
	DestinationWarehouseID uuid.UUID     `json:"destination_warehouse_id" binding:"required"`
	RouteID                NullableUUID  `json:"route_id"`
	ScheduledStartTime     string        `json:"scheduled_start_time" binding:"required"`
	ScheduledEndTime       string        `json:"scheduled_end_time" binding:"required"`
	Notes                  *string       `json:"notes"`
	CargoItems             []CargoItem   `json:"cargo_items"` // Optional cargo items - defined in cargo.go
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
	Status string `json:"status" binding:"required,oneof=pending_acceptance assigned in_progress completed cancelled pending_rejection rejected"`
}

type AcceptTripRequest struct {
	// No fields needed, just accept
}

type RequestRejectionRequest struct {
	Category string `json:"category" binding:"required,oneof=vehicle_issue personal_issue overtime_violation restricted_area other"`
	Reason   string `json:"reason" binding:"required,min=10"`
}

type ApproveRejectionRequest struct {
	Approved bool    `json:"approved" binding:"required"`
	Note     *string `json:"note"` // Manager's note
}
