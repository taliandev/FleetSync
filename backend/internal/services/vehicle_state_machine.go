package services

import (
	"fmt"
	"time"

	"slog-backend/internal/models"
)

// VehicleStateMachine handles vehicle state transitions
// State = f(Trip + GPS + Geofence)
type VehicleStateMachine struct {
	geofenceService *GeofenceService
}

// NewVehicleStateMachine creates a new state machine
func NewVehicleStateMachine(geofenceService *GeofenceService) *VehicleStateMachine {
	return &VehicleStateMachine{
		geofenceService: geofenceService,
	}
}

// =====================================================
// MAIN STATE DETERMINATION FUNCTION
// =====================================================

// DetermineState determines vehicle state based on multiple inputs
// This is the CORE LOGIC: State = f(Trip + GPS + Geofence)
func (sm *VehicleStateMachine) DetermineState(input *models.StateDeterminationInput) models.VehicleState {
	fmt.Printf("🤖 [STATE MACHINE] Determining state...\n")
	fmt.Printf("   Trip: %v\n", input.Trip != nil)
	fmt.Printf("   GPS Age: %.0fs\n", time.Since(input.GPS.LastUpdate).Seconds())
	fmt.Printf("   Speed: %.2f km/h\n", input.GPS.Speed)
	fmt.Printf("   Geofence: %s\n", input.Geofence.Status)

	// Priority 1: Check if vehicle is offline
	if sm.isOffline(input.GPS) {
		fmt.Printf("❌ [STATE MACHINE] → OFFLINE (no GPS signal)\n")
		return models.VehicleStateOffline
	}

	// Priority 2: Check if vehicle has active trip
	if input.Trip == nil {
		fmt.Printf("💤 [STATE MACHINE] → IDLE (no active trip)\n")
		return models.VehicleStateIdle
	}

	// Priority 3: Determine state based on trip status
	return sm.determineStateWithTrip(input)
}

// =====================================================
// OFFLINE CHECK
// =====================================================

func (sm *VehicleStateMachine) isOffline(gps *models.GPSData) bool {
	// No GPS signal for more than 5 minutes = offline
	return time.Since(gps.LastUpdate) > 5*time.Minute
}

// =====================================================
// STATE DETERMINATION WITH ACTIVE TRIP
// =====================================================

func (sm *VehicleStateMachine) determineStateWithTrip(input *models.StateDeterminationInput) models.VehicleState {
	trip := input.Trip
	gps := input.GPS

	fmt.Printf("🚚 [STATE MACHINE] Trip Status: %s\n", trip.Status)

	switch trip.Status {
	case "pending_acceptance", "assigned":
		// Trip assigned but not started yet
		fmt.Printf("📋 [STATE MACHINE] → ASSIGNED (trip not started)\n")
		return models.VehicleStateAssigned

	case "in_progress":
		// Trip in progress - determine based on location and speed
		return sm.determineInProgressState(input)

	case "completed", "cancelled":
		// Trip finished
		fmt.Printf("✅ [STATE MACHINE] → IDLE (trip finished)\n")
		return models.VehicleStateIdle

	default:
		// Unknown trip status, default to moving if has speed
		if sm.geofenceService.IsMoving(gps.Speed) {
			fmt.Printf("🚗 [STATE MACHINE] → MOVING (default for unknown trip status)\n")
			return models.VehicleStateMoving
		}
		fmt.Printf("💤 [STATE MACHINE] → IDLE (default)\n")
		return models.VehicleStateIdle
	}
}

// =====================================================
// IN-PROGRESS TRIP STATE DETERMINATION
// =====================================================

func (sm *VehicleStateMachine) determineInProgressState(input *models.StateDeterminationInput) models.VehicleState {
	trip := input.Trip
	gps := input.GPS
	geofence := input.Geofence

	// Check if at origin warehouse (loading)
	if sm.isAtOriginWarehouse(trip, geofence) {
		if !sm.geofenceService.IsMoving(gps.Speed) {
			fmt.Printf("📦 [STATE MACHINE] → LOADING (at origin, stopped)\n")
			return models.VehicleStateLoading
		}
		// Moving at origin (maybe just arrived or leaving)
		fmt.Printf("🚗 [STATE MACHINE] → MOVING (at origin but moving)\n")
		return models.VehicleStateMoving
	}

	// Check if at destination warehouse (unloading)
	if sm.isAtDestinationWarehouse(trip, geofence) {
		if !sm.geofenceService.IsMoving(gps.Speed) {
			fmt.Printf("📥 [STATE MACHINE] → UNLOADING (at destination, stopped)\n")
			return models.VehicleStateUnloading
		}
		// Moving at destination (maybe just arrived)
		fmt.Printf("🚗 [STATE MACHINE] → MOVING (at destination but moving)\n")
		return models.VehicleStateMoving
	}

	// Not at any warehouse - must be moving
	if sm.geofenceService.IsMoving(gps.Speed) {
		fmt.Printf("🚗 [STATE MACHINE] → MOVING (in transit)\n")
		return models.VehicleStateMoving
	}

	// Stopped somewhere (not at warehouse)
	// Could be traffic, rest stop, etc.
	fmt.Printf("⏸️  [STATE MACHINE] → MOVING (stopped in transit)\n")
	return models.VehicleStateMoving // Still consider as moving (temporary stop)
}

// =====================================================
// WAREHOUSE LOCATION CHECKS
// =====================================================

func (sm *VehicleStateMachine) isAtOriginWarehouse(trip *models.Trip, geofence *models.GeofenceData) bool {
	if geofence.WarehouseID == nil {
		return false
	}

	// Check if geofence warehouse matches origin
	if trip.OriginWarehouseID != *geofence.WarehouseID {
		return false
	}

	// Check if inside geofence
	return geofence.Status == models.GeofenceInside
}

func (sm *VehicleStateMachine) isAtDestinationWarehouse(trip *models.Trip, geofence *models.GeofenceData) bool {
	if geofence.WarehouseID == nil {
		return false
	}

	// Check if geofence warehouse matches destination
	if trip.DestinationWarehouseID != *geofence.WarehouseID {
		return false
	}

	// Check if inside geofence
	return geofence.Status == models.GeofenceInside
}

// =====================================================
// STATE TRANSITION VALIDATION
// =====================================================

// ValidateTransition checks if state transition is valid
func (sm *VehicleStateMachine) ValidateTransition(
	currentState models.VehicleState,
	newState models.VehicleState,
) error {
	if !currentState.CanTransitionTo(newState) {
		return fmt.Errorf("invalid state transition: %s → %s", currentState, newState)
	}
	return nil
}

// =====================================================
// STATE CHANGE DETECTION
// =====================================================

// ShouldChangeState determines if state should be changed
func (sm *VehicleStateMachine) ShouldChangeState(
	currentState models.VehicleState,
	newState models.VehicleState,
) bool {
	// Don't change if same state
	if currentState == newState {
		return false
	}

	// Validate transition
	if err := sm.ValidateTransition(currentState, newState); err != nil {
		fmt.Printf("⚠️  [STATE MACHINE] Invalid transition: %v\n", err)
		return false
	}

	return true
}

// =====================================================
// STATE DESCRIPTION
// =====================================================

// GetStateDescription returns human-readable description of state
func (sm *VehicleStateMachine) GetStateDescription(state models.VehicleState) string {
	descriptions := map[models.VehicleState]string{
		models.VehicleStateIdle:      "Vehicle is idle and available for assignment",
		models.VehicleStateAssigned:  "Trip assigned, waiting for driver to start",
		models.VehicleStateMoving:    "Vehicle is actively driving",
		models.VehicleStateLoading:   "Vehicle is at origin warehouse, loading cargo",
		models.VehicleStateUnloading: "Vehicle is at destination warehouse, unloading cargo",
		models.VehicleStateOffline:   "No GPS signal received (>5 minutes)",
	}

	if desc, ok := descriptions[state]; ok {
		return desc
	}
	return "Unknown state"
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

// GetPossibleNextStates returns possible next states from current state
func (sm *VehicleStateMachine) GetPossibleNextStates(currentState models.VehicleState) []models.VehicleState {
	transitions := map[models.VehicleState][]models.VehicleState{
		models.VehicleStateIdle: {
			models.VehicleStateAssigned,
			models.VehicleStateOffline,
		},
		models.VehicleStateAssigned: {
			models.VehicleStateMoving,
			models.VehicleStateLoading,
			models.VehicleStateIdle,
			models.VehicleStateOffline,
		},
		models.VehicleStateMoving: {
			models.VehicleStateLoading,
			models.VehicleStateUnloading,
			models.VehicleStateIdle,
			models.VehicleStateOffline,
		},
		models.VehicleStateLoading: {
			models.VehicleStateMoving,
			models.VehicleStateIdle,
			models.VehicleStateOffline,
		},
		models.VehicleStateUnloading: {
			models.VehicleStateMoving,
			models.VehicleStateIdle,
			models.VehicleStateOffline,
		},
		models.VehicleStateOffline: {
			models.VehicleStateIdle,
			models.VehicleStateMoving,
			models.VehicleStateLoading,
			models.VehicleStateUnloading,
		},
	}

	if states, ok := transitions[currentState]; ok {
		return states
	}
	return []models.VehicleState{}
}

// IsTerminalState checks if state is terminal (no further transitions expected)
func (sm *VehicleStateMachine) IsTerminalState(state models.VehicleState) bool {
	// In our system, no state is truly terminal
	// Even OFFLINE can recover
	return false
}

// GetStateColor returns color code for UI display
func (sm *VehicleStateMachine) GetStateColor(state models.VehicleState) string {
	colors := map[models.VehicleState]string{
		models.VehicleStateIdle:      "#10B981", // green
		models.VehicleStateAssigned:  "#3B82F6", // blue
		models.VehicleStateMoving:    "#8B5CF6", // purple
		models.VehicleStateLoading:   "#F59E0B", // amber
		models.VehicleStateUnloading: "#F59E0B", // amber
		models.VehicleStateOffline:   "#EF4444", // red
	}

	if color, ok := colors[state]; ok {
		return color
	}
	return "#6B7280" // gray
}
