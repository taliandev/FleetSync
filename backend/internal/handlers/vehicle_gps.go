package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// =====================================================
// GPS UPDATE HANDLER
// =====================================================

// VehicleGPSHandler handles GPS updates from driver app
type VehicleGPSHandler struct {
	DB                  *sql.DB
	RedisVehicleService *services.RedisVehicleService
	GeofenceService     *services.GeofenceService
	StateMachine        *services.VehicleStateMachine
}

// NewVehicleGPSHandler creates a new GPS handler
func NewVehicleGPSHandler(
	db *sql.DB,
	redisVehicleService *services.RedisVehicleService,
	geofenceService *services.GeofenceService,
	stateMachine *services.VehicleStateMachine,
) *VehicleGPSHandler {
	return &VehicleGPSHandler{
		DB:                  db,
		RedisVehicleService: redisVehicleService,
		GeofenceService:     geofenceService,
		StateMachine:        stateMachine,
	}
}

// UpdateGPS handles GPS update from driver app
// POST /api/vehicles/gps
func (h *VehicleGPSHandler) UpdateGPS(c *gin.Context) {
	var req models.GPSUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request", "details": err.Error()})
		return
	}

	// Validate request
	if err := req.Validate(); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Process GPS update
	if err := h.processGPSUpdate(&req); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process GPS update", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "GPS updated successfully",
		"vehicle_id": req.VehicleID,
		"timestamp": req.Timestamp,
	})
}

// processGPSUpdate processes GPS update and updates vehicle state
func (h *VehicleGPSHandler) processGPSUpdate(req *models.GPSUpdateRequest) error {
	// 1. Update Redis (if available)
	if h.RedisVehicleService != nil {
		locationData := &services.VehicleLocationData{
			VehicleID: req.VehicleID,
			Lat:       req.Lat,
			Lng:       req.Lng,
			Speed:     req.Speed,
			Heading:   req.Heading,
			Accuracy:  req.Accuracy,
			UpdatedAt: req.Timestamp,
		}

		if err := h.RedisVehicleService.UpdateVehicleLocation(locationData); err != nil {
			// Log error but continue (Redis is optional)
			fmt.Printf("⚠️  Failed to update Redis: %v\n", err)
		}
	}

	// 2. Get current vehicle state from DB
	currentState, err := h.getCurrentVehicleState(req.VehicleID)
	if err != nil {
		return fmt.Errorf("failed to get current state: %w", err)
	}

	// 3. Get active trip (if any)
	trip, err := h.getActiveTripForVehicle(req.VehicleID)
	if err != nil {
		return fmt.Errorf("failed to get active trip: %w", err)
	}

	// 4. Determine geofence status
	geofenceData, err := h.determineGeofenceStatus(req, currentState, trip)
	if err != nil {
		return fmt.Errorf("failed to determine geofence: %w", err)
	}

	// 5. Determine new vehicle state using state machine
	newState := h.StateMachine.DetermineState(&models.StateDeterminationInput{
		Trip: trip,
		GPS: &models.GPSData{
			Lat:        req.Lat,
			Lng:        req.Lng,
			Speed:      req.Speed,
			Heading:    req.Heading,
			Accuracy:   req.Accuracy,
			LastUpdate: req.Timestamp,
		},
		Geofence: geofenceData,
	})

	// 6. Update vehicle runtime state in DB
	if err := h.updateVehicleRuntimeState(req, currentState, newState, geofenceData); err != nil {
		return fmt.Errorf("failed to update runtime state: %w", err)
	}

	// 7. Update Redis state (if available)
	if h.RedisVehicleService != nil {
		stateData := &services.VehicleStateData{
			VehicleID:      req.VehicleID,
			CurrentState:   newState,
			StateChangedAt: time.Now(),
			GeofenceStatus: geofenceData.Status,
			WarehouseID:    geofenceData.WarehouseID,
		}
		if trip != nil {
			stateData.TripID = &trip.ID
		}

		if err := h.RedisVehicleService.UpdateVehicleState(stateData); err != nil {
			fmt.Printf("⚠️  Failed to update Redis state: %v\n", err)
		}
	}

	return nil
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

// getCurrentVehicleState gets current vehicle state from DB
func (h *VehicleGPSHandler) getCurrentVehicleState(vehicleID uuid.UUID) (*models.VehicleRuntimeState, error) {
	query := `
		SELECT 
			vehicle_id,
			current_state,
			state_changed_at,
			lat,
			lng,
			speed,
			heading,
			accuracy,
			last_gps_at,
			last_in_geofence_at,
			last_out_geofence_at,
			current_geofence_status,
			current_warehouse_id
		FROM vehicle_runtime_states
		WHERE vehicle_id = $1
	`

	var state models.VehicleRuntimeState
	err := h.DB.QueryRow(query, vehicleID).Scan(
		&state.VehicleID,
		&state.CurrentState,
		&state.StateChangedAt,
		&state.Lat,
		&state.Lng,
		&state.Speed,
		&state.Heading,
		&state.Accuracy,
		&state.LastGPSAt,
		&state.LastInGeofenceAt,
		&state.LastOutGeofenceAt,
		&state.CurrentGeofenceStatus,
		&state.CurrentWarehouseID,
	)

	if err == sql.ErrNoRows {
		// Vehicle not found, create initial state
		return h.createInitialVehicleState(vehicleID)
	}

	if err != nil {
		return nil, err
	}

	return &state, nil
}

// createInitialVehicleState creates initial vehicle state
func (h *VehicleGPSHandler) createInitialVehicleState(vehicleID uuid.UUID) (*models.VehicleRuntimeState, error) {
	query := `
		INSERT INTO vehicle_runtime_states (
			vehicle_id,
			current_state,
			state_changed_at,
			current_geofence_status,
			created_at,
			updated_at
		) VALUES ($1, $2, NOW(), $3, NOW(), NOW())
		RETURNING vehicle_id, current_state, state_changed_at, current_geofence_status
	`

	var state models.VehicleRuntimeState
	err := h.DB.QueryRow(
		query,
		vehicleID,
		models.VehicleStateIdle,
		models.GeofenceUnknown,
	).Scan(
		&state.VehicleID,
		&state.CurrentState,
		&state.StateChangedAt,
		&state.CurrentGeofenceStatus,
	)

	if err != nil {
		return nil, err
	}

	return &state, nil
}

// getActiveTripForVehicle gets active trip for vehicle
func (h *VehicleGPSHandler) getActiveTripForVehicle(vehicleID uuid.UUID) (*models.Trip, error) {
	query := `
		SELECT 
			id,
			trip_code,
			status,
			origin_warehouse_id,
			destination_warehouse_id
		FROM trips
		WHERE vehicle_id = $1
		AND status IN ('pending_acceptance', 'assigned', 'in_progress')
		ORDER BY created_at DESC
		LIMIT 1
	`

	var trip models.Trip
	err := h.DB.QueryRow(query, vehicleID).Scan(
		&trip.ID,
		&trip.TripCode,
		&trip.Status,
		&trip.OriginWarehouseID,
		&trip.DestinationWarehouseID,
	)

	if err == sql.ErrNoRows {
		return nil, nil // No active trip
	}

	if err != nil {
		return nil, err
	}

	return &trip, nil
}

// determineGeofenceStatus determines geofence status
func (h *VehicleGPSHandler) determineGeofenceStatus(
	req *models.GPSUpdateRequest,
	currentState *models.VehicleRuntimeState,
	trip *models.Trip,
) (*models.GeofenceData, error) {
	// Determine which warehouse to check
	var warehouseID uuid.UUID
	var hasWarehouse bool
	if trip != nil {
		// Check origin or destination based on trip status
		if trip.Status == "assigned" || trip.Status == "in_progress" {
			warehouseID = trip.OriginWarehouseID
			hasWarehouse = true
		}
		// Could also check destination warehouse
	}

	if !hasWarehouse {
		// No warehouse to check, return unknown status
		return &models.GeofenceData{
			Status: models.GeofenceUnknown,
		}, nil
	}

	// Get warehouse location
	warehouse, err := h.getWarehouse(warehouseID)
	if err != nil {
		return nil, err
	}

	// Determine geofence status using geofence service
	return h.GeofenceService.BuildGeofenceData(
		req.Lat,
		req.Lng,
		warehouse,
		currentState.CurrentGeofenceStatus,
		currentState.LastInGeofenceAt,
		currentState.LastOutGeofenceAt,
	)
}

// getWarehouse gets warehouse by ID
func (h *VehicleGPSHandler) getWarehouse(warehouseID uuid.UUID) (*models.Warehouse, error) {
	query := `
		SELECT id, name, latitude, longitude
		FROM warehouses
		WHERE id = $1
	`

	var warehouse models.Warehouse
	err := h.DB.QueryRow(query, warehouseID).Scan(
		&warehouse.ID,
		&warehouse.Name,
		&warehouse.Latitude,
		&warehouse.Longitude,
	)

	if err != nil {
		return nil, err
	}

	return &warehouse, nil
}

// updateVehicleRuntimeState updates vehicle runtime state in DB
func (h *VehicleGPSHandler) updateVehicleRuntimeState(
	req *models.GPSUpdateRequest,
	currentState *models.VehicleRuntimeState,
	newState models.VehicleState,
	geofenceData *models.GeofenceData,
) error {
	// Determine if state changed
	stateChanged := currentState.CurrentState != newState

	query := `
		UPDATE vehicle_runtime_states
		SET 
			current_state = $1,
			state_changed_at = CASE WHEN $2 THEN NOW() ELSE state_changed_at END,
			lat = $3,
			lng = $4,
			speed = $5,
			heading = $6,
			accuracy = $7,
			last_gps_at = $8,
			last_in_geofence_at = $9,
			last_out_geofence_at = $10,
			current_geofence_status = $11,
			current_warehouse_id = $12,
			updated_at = NOW()
		WHERE vehicle_id = $13
	`

	_, err := h.DB.Exec(
		query,
		newState,
		stateChanged,
		req.Lat,
		req.Lng,
		req.Speed,
		req.Heading,
		req.Accuracy,
		req.Timestamp,
		geofenceData.LastInTime,
		geofenceData.LastOutTime,
		geofenceData.Status,
		geofenceData.WarehouseID,
		req.VehicleID,
	)

	return err
}

// =====================================================
// QUERY NEAREST VEHICLES (using Redis Geospatial)
// =====================================================

// GetNearestVehicles gets nearest vehicles to a location
// GET /api/vehicles/nearest?lat=10.123&lng=106.456&radius=5&limit=10
func (h *VehicleGPSHandler) GetNearestVehicles(c *gin.Context) {
	// Get company_id from context (set by AuthMiddleware)
	companyID, exists := c.Get("company_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Company ID not found"})
		return
	}

	// Parse query parameters
	var lat, lng, radius float64
	var limit int

	if _, err := fmt.Sscanf(c.Query("lat"), "%f", &lat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid lat parameter"})
		return
	}
	if _, err := fmt.Sscanf(c.Query("lng"), "%f", &lng); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid lng parameter"})
		return
	}
	if _, err := fmt.Sscanf(c.Query("radius"), "%f", &radius); err != nil {
		radius = 10.0 // Default 10km
	}
	if _, err := fmt.Sscanf(c.Query("limit"), "%d", &limit); err != nil {
		limit = 10 // Default 10 vehicles
	}

	// Use Redis if available
	if h.RedisVehicleService != nil {
		// Get nearest vehicles from Redis (no company filter in Redis)
		vehicles, err := h.RedisVehicleService.FindNearestVehicles(lat, lng, radius, limit*2) // Get more to filter
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query vehicles", "details": err.Error()})
			return
		}

		// Filter by company_id (verify vehicle belongs to company)
		filteredVehicles := []services.VehicleLocationData{}
		for _, v := range vehicles {
			// Verify vehicle belongs to company
			if h.vehicleBelongsToCompany(v.VehicleID, companyID.(uuid.UUID)) {
				filteredVehicles = append(filteredVehicles, v)
				if len(filteredVehicles) >= limit {
					break
				}
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"vehicles": filteredVehicles,
			"count":    len(filteredVehicles),
			"source":   "redis",
		})
		return
	}

	// Fallback to PostgreSQL (slower)
	c.JSON(http.StatusServiceUnavailable, gin.H{
		"error": "Redis not available, nearest vehicle query not supported",
	})
}

// vehicleBelongsToCompany checks if vehicle belongs to company
func (h *VehicleGPSHandler) vehicleBelongsToCompany(vehicleID, companyID uuid.UUID) bool {
	query := `SELECT 1 FROM vehicles WHERE id = $1 AND company_id = $2`
	var exists int
	err := h.DB.QueryRow(query, vehicleID, companyID).Scan(&exists)
	return err == nil
}
