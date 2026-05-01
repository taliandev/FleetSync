package models

import (
	"time"

	"github.com/google/uuid"
)

// =====================================================
// VEHICLE STATE CONSTANTS
// =====================================================

// VehicleState represents the current operational state of a vehicle
type VehicleState string

const (
	VehicleStateIdle      VehicleState = "idle"      // No active trip, available
	VehicleStateAssigned  VehicleState = "assigned"  // Trip assigned, not started
	VehicleStateMoving    VehicleState = "moving"    // Actively driving
	VehicleStateLoading   VehicleState = "loading"   // At origin warehouse, loading cargo
	VehicleStateUnloading VehicleState = "unloading" // At destination, unloading cargo
	VehicleStateOffline   VehicleState = "offline"   // No GPS signal > 5 minutes
)

// GeofenceStatus represents vehicle's position relative to geofence
type GeofenceStatus string

const (
	GeofenceInside  GeofenceStatus = "inside"  // Inside geofence radius
	GeofenceOutside GeofenceStatus = "outside" // Outside geofence radius
	GeofenceUnknown GeofenceStatus = "unknown" // Not yet determined
)

// =====================================================
// GEOFENCE CONFIGURATION
// =====================================================

// GeofenceConfig contains hysteresis parameters for geofencing
type GeofenceConfig struct {
	EnterRadiusMeters int     `json:"enter_radius_meters"` // Distance to enter geofence
	ExitRadiusMeters  int     `json:"exit_radius_meters"`  // Distance to exit (with buffer)
	EnterThresholdSec int     `json:"enter_threshold_sec"` // Time threshold to confirm entry
	ExitThresholdSec  int     `json:"exit_threshold_sec"`  // Time threshold to confirm exit
	MinSpeedKmh       float64 `json:"min_speed_kmh"`       // Minimum speed to consider "moving"
}

// DefaultGeofenceConfig provides default hysteresis parameters
var DefaultGeofenceConfig = GeofenceConfig{
	EnterRadiusMeters: 200,  // 200m to enter
	ExitRadiusMeters:  250,  // 250m to exit (50m buffer for hysteresis)
	EnterThresholdSec: 120,  // 2 minutes inside to confirm
	ExitThresholdSec:  60,   // 1 minute outside to confirm
	MinSpeedKmh:       5.0,  // 5 km/h minimum to consider moving
}

// =====================================================
// VEHICLE RUNTIME STATE MODEL
// =====================================================

// VehicleRuntimeState represents high-frequency runtime data for a vehicle
// This is separated from the main vehicles table for performance
type VehicleRuntimeState struct {
	VehicleID uuid.UUID `json:"vehicle_id" db:"vehicle_id"`

	// Current state
	CurrentState     VehicleState `json:"current_state" db:"current_state"`
	StateChangedAt   time.Time    `json:"state_changed_at" db:"state_changed_at"`

	// GPS data
	Lat      *float64 `json:"lat,omitempty" db:"lat"`
	Lng      *float64 `json:"lng,omitempty" db:"lng"`
	Speed    *float64 `json:"speed,omitempty" db:"speed"`       // km/h
	Heading  *float64 `json:"heading,omitempty" db:"heading"`   // degrees (0-360)
	Accuracy *float64 `json:"accuracy,omitempty" db:"accuracy"` // meters
	LastGPSAt *time.Time `json:"last_gps_at,omitempty" db:"last_gps_at"`

	// Geofence tracking (for hysteresis)
	LastInGeofenceAt      *time.Time      `json:"last_in_geofence_at,omitempty" db:"last_in_geofence_at"`
	LastOutGeofenceAt     *time.Time      `json:"last_out_geofence_at,omitempty" db:"last_out_geofence_at"`
	CurrentGeofenceStatus GeofenceStatus  `json:"current_geofence_status" db:"current_geofence_status"`
	CurrentWarehouseID    *uuid.UUID      `json:"current_warehouse_id,omitempty" db:"current_warehouse_id"`

	// Metadata
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`

	// Joined data (not in DB)
	Vehicle          *Vehicle   `json:"vehicle,omitempty" db:"-"`
	CurrentWarehouse *Warehouse `json:"current_warehouse,omitempty" db:"-"`
}

// =====================================================
// GPS UPDATE REQUEST
// =====================================================

// GPSUpdateRequest represents a GPS update from driver app
type GPSUpdateRequest struct {
	VehicleID uuid.UUID `json:"vehicle_id" binding:"required"`
	Lat       float64   `json:"lat" binding:"required,min=-90,max=90"`
	Lng       float64   `json:"lng" binding:"required,min=-180,max=180"`
	Speed     float64   `json:"speed" binding:"min=0"`     // km/h
	Heading   float64   `json:"heading" binding:"min=0,max=360"` // degrees
	Accuracy  float64   `json:"accuracy" binding:"min=0"`  // meters
	Timestamp time.Time `json:"timestamp" binding:"required"`
}

// =====================================================
// STATE DETERMINATION INPUT
// =====================================================

// StateDeterminationInput contains all inputs needed to determine vehicle state
type StateDeterminationInput struct {
	// Current trip (if any)
	Trip *Trip

	// GPS data
	GPS *GPSData

	// Geofence status
	Geofence *GeofenceData

	// Configuration
	Config *GeofenceConfig
}

// GPSData represents current GPS information
type GPSData struct {
	Lat        float64
	Lng        float64
	Speed      float64
	Heading    float64
	Accuracy   float64
	LastUpdate time.Time
}

// GeofenceData represents geofence status
type GeofenceData struct {
	Status              GeofenceStatus
	DistanceToWarehouse float64 // meters
	WarehouseID         *uuid.UUID
	LastInTime          *time.Time
	LastOutTime         *time.Time
	DurationInside      time.Duration
	DurationOutside     time.Duration
}

// =====================================================
// VEHICLE STATE RESPONSE
// =====================================================

// VehicleStateResponse represents vehicle state for API responses
type VehicleStateResponse struct {
	VehicleID      uuid.UUID      `json:"vehicle_id"`
	LicensePlate   string         `json:"license_plate"`
	CurrentState   VehicleState   `json:"current_state"`
	StateChangedAt time.Time      `json:"state_changed_at"`
	
	// Location
	Lat      *float64 `json:"lat,omitempty"`
	Lng      *float64 `json:"lng,omitempty"`
	Speed    *float64 `json:"speed,omitempty"`
	Heading  *float64 `json:"heading,omitempty"`
	
	// Status
	IsOnline        bool       `json:"is_online"`
	LastGPSAt       *time.Time `json:"last_gps_at,omitempty"`
	
	// Geofence
	GeofenceStatus     GeofenceStatus `json:"geofence_status"`
	CurrentWarehouseID *uuid.UUID     `json:"current_warehouse_id,omitempty"`
	CurrentWarehouse   *Warehouse     `json:"current_warehouse,omitempty"`
	
	// Trip
	CurrentTripID   *uuid.UUID `json:"current_trip_id,omitempty"`
	CurrentTripCode *string    `json:"current_trip_code,omitempty"`
}

// MinutesSinceGPS returns minutes since last GPS update
func (vsr *VehicleStateResponse) MinutesSinceGPS() float64 {
	if vsr.LastGPSAt == nil {
		return -1
	}
	return time.Since(*vsr.LastGPSAt).Minutes()
}

// =====================================================
// HELPER METHODS
// =====================================================

// IsOnline checks if vehicle is online (GPS updated within 5 minutes)
func (vrs *VehicleRuntimeState) IsOnline() bool {
	if vrs.LastGPSAt == nil {
		return false
	}
	return time.Since(*vrs.LastGPSAt) < 5*time.Minute
}

// MinutesSinceGPS returns minutes since last GPS update
func (vrs *VehicleRuntimeState) MinutesSinceGPS() float64 {
	if vrs.LastGPSAt == nil {
		return -1
	}
	return time.Since(*vrs.LastGPSAt).Minutes()
}

// HasLocation checks if vehicle has valid GPS coordinates
func (vrs *VehicleRuntimeState) HasLocation() bool {
	return vrs.Lat != nil && vrs.Lng != nil
}

// =====================================================
// VALIDATION
// =====================================================

// Validate validates GPS update request
func (req *GPSUpdateRequest) Validate() error {
	if req.Lat < -90 || req.Lat > 90 {
		return &AppError{Code: "INVALID_LATITUDE", Message: "Latitude must be between -90 and 90"}
	}
	if req.Lng < -180 || req.Lng > 180 {
		return &AppError{Code: "INVALID_LONGITUDE", Message: "Longitude must be between -180 and 180"}
	}
	if req.Speed < 0 {
		return &AppError{Code: "INVALID_SPEED", Message: "Speed cannot be negative"}
	}
	if req.Heading < 0 || req.Heading > 360 {
		return &AppError{Code: "INVALID_HEADING", Message: "Heading must be between 0 and 360"}
	}
	if req.Accuracy < 0 {
		return &AppError{Code: "INVALID_ACCURACY", Message: "Accuracy cannot be negative"}
	}
	return nil
}

// =====================================================
// STATE TRANSITION HELPERS
// =====================================================

// CanTransitionTo checks if state transition is valid
func (current VehicleState) CanTransitionTo(next VehicleState) bool {
	// Define valid state transitions
	validTransitions := map[VehicleState][]VehicleState{
		VehicleStateIdle: {
			VehicleStateAssigned,
			VehicleStateOffline,
		},
		VehicleStateAssigned: {
			VehicleStateMoving,
			VehicleStateLoading,
			VehicleStateIdle,
			VehicleStateOffline,
		},
		VehicleStateMoving: {
			VehicleStateLoading,
			VehicleStateUnloading,
			VehicleStateIdle,
			VehicleStateOffline,
		},
		VehicleStateLoading: {
			VehicleStateMoving,
			VehicleStateIdle,
			VehicleStateOffline,
		},
		VehicleStateUnloading: {
			VehicleStateMoving,
			VehicleStateIdle,
			VehicleStateOffline,
		},
		VehicleStateOffline: {
			VehicleStateIdle,
			VehicleStateMoving,
			VehicleStateLoading,
			VehicleStateUnloading,
		},
	}

	allowedStates, exists := validTransitions[current]
	if !exists {
		return false
	}

	for _, allowed := range allowedStates {
		if allowed == next {
			return true
		}
	}

	return false
}

// String returns string representation of vehicle state
func (vs VehicleState) String() string {
	return string(vs)
}

// String returns string representation of geofence status
func (gs GeofenceStatus) String() string {
	return string(gs)
}
