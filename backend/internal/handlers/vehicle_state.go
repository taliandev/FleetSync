package handlers

import (
	"database/sql"
	"net/http"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// VehicleStateHandler handles vehicle state queries
type VehicleStateHandler struct {
	DB                  *sql.DB
	RedisVehicleService *services.RedisVehicleService
}

// NewVehicleStateHandler creates a new vehicle state handler
func NewVehicleStateHandler(db *sql.DB, redisVehicleService *services.RedisVehicleService) *VehicleStateHandler {
	return &VehicleStateHandler{
		DB:                  db,
		RedisVehicleService: redisVehicleService,
	}
}

// GetAllVehicleStates returns all vehicle states
// GET /api/vehicles/states
func (h *VehicleStateHandler) GetAllVehicleStates(c *gin.Context) {
	// Get company_id from context (set by AuthMiddleware)
	companyID, exists := c.Get("company_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Company ID not found"})
		return
	}

	query := `
		SELECT 
			vrs.vehicle_id,
			v.license_plate,
			vrs.current_state,
			vrs.state_changed_at,
			vrs.lat,
			vrs.lng,
			vrs.speed,
			vrs.heading,
			vrs.last_gps_at,
			vrs.current_geofence_status,
			vrs.current_warehouse_id,
			w.name as warehouse_name,
			w.code as warehouse_code,
			t.id as trip_id,
			t.trip_code
		FROM vehicle_runtime_states vrs
		INNER JOIN vehicles v ON vrs.vehicle_id = v.id
		LEFT JOIN warehouses w ON vrs.current_warehouse_id = w.id
		LEFT JOIN trips t ON v.id = t.vehicle_id 
			AND t.status IN ('pending_acceptance', 'assigned', 'in_progress')
		WHERE v.company_id = $1
		ORDER BY v.license_plate
	`

	rows, err := h.DB.Query(query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query vehicles", "details": err.Error()})
		return
	}
	defer rows.Close()

	vehicles := []models.VehicleStateResponse{}

	for rows.Next() {
		var vehicle models.VehicleStateResponse
		var warehouseName, warehouseCode, tripCode sql.NullString
		var tripID, warehouseID sql.NullString

		err := rows.Scan(
			&vehicle.VehicleID,
			&vehicle.LicensePlate,
			&vehicle.CurrentState,
			&vehicle.StateChangedAt,
			&vehicle.Lat,
			&vehicle.Lng,
			&vehicle.Speed,
			&vehicle.Heading,
			&vehicle.LastGPSAt,
			&vehicle.GeofenceStatus,
			&warehouseID,
			&warehouseName,
			&warehouseCode,
			&tripID,
			&tripCode,
		)
		if err != nil {
			continue
		}

		// Set warehouse info
		if warehouseID.Valid {
			whID, _ := uuid.Parse(warehouseID.String)
			vehicle.CurrentWarehouseID = &whID
			vehicle.CurrentWarehouse = &models.Warehouse{
				ID:   whID,
				Name: warehouseName.String,
				Code: warehouseCode.String,
			}
		}

		// Set trip info
		if tripID.Valid {
			tID, _ := uuid.Parse(tripID.String)
			vehicle.CurrentTripID = &tID
			vehicle.CurrentTripCode = &tripCode.String
		}

		// Calculate online status
		vehicle.IsOnline = vehicle.LastGPSAt != nil && vehicle.MinutesSinceGPS() < 5

		vehicles = append(vehicles, vehicle)
	}

	// Calculate statistics
	onlineCount := 0
	offlineCount := 0
	for _, v := range vehicles {
		if v.IsOnline {
			onlineCount++
		} else {
			offlineCount++
		}
	}

	// Convert to JSON-friendly format with minutes_since_gps
	type VehicleResponse struct {
		models.VehicleStateResponse
		MinutesSinceGPS float64 `json:"minutes_since_gps"`
	}
	
	vehicleResponses := make([]VehicleResponse, len(vehicles))
	for i, v := range vehicles {
		vehicleResponses[i] = VehicleResponse{
			VehicleStateResponse: v,
			MinutesSinceGPS:      v.MinutesSinceGPS(),
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"vehicles":      vehicleResponses,
		"count":         len(vehicles),
		"online_count":  onlineCount,
		"offline_count": offlineCount,
	})
}

// GetVehicleState returns state for a single vehicle
// GET /api/vehicles/:id/state
func (h *VehicleStateHandler) GetVehicleState(c *gin.Context) {
	vehicleID := c.Param("id")
	
	// Get company_id from context
	companyID, exists := c.Get("company_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Company ID not found"})
		return
	}

	query := `
		SELECT 
			vrs.vehicle_id,
			v.license_plate,
			vrs.current_state,
			vrs.state_changed_at,
			vrs.lat,
			vrs.lng,
			vrs.speed,
			vrs.heading,
			vrs.last_gps_at,
			vrs.current_geofence_status,
			vrs.current_warehouse_id,
			w.name as warehouse_name,
			w.code as warehouse_code,
			t.id as trip_id,
			t.trip_code
		FROM vehicle_runtime_states vrs
		INNER JOIN vehicles v ON vrs.vehicle_id = v.id
		LEFT JOIN warehouses w ON vrs.current_warehouse_id = w.id
		LEFT JOIN trips t ON v.id = t.vehicle_id 
			AND t.status IN ('pending_acceptance', 'assigned', 'in_progress')
		WHERE vrs.vehicle_id = $1 AND v.company_id = $2
	`

	var vehicle models.VehicleStateResponse
	var warehouseName, warehouseCode, tripCode sql.NullString
	var tripID, warehouseID sql.NullString

	err := h.DB.QueryRow(query, vehicleID, companyID).Scan(
		&vehicle.VehicleID,
		&vehicle.LicensePlate,
		&vehicle.CurrentState,
		&vehicle.StateChangedAt,
		&vehicle.Lat,
		&vehicle.Lng,
		&vehicle.Speed,
		&vehicle.Heading,
		&vehicle.LastGPSAt,
		&vehicle.GeofenceStatus,
		&warehouseID,
		&warehouseName,
		&warehouseCode,
		&tripID,
		&tripCode,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query vehicle", "details": err.Error()})
		return
	}

	// Set warehouse info
	if warehouseID.Valid {
		whID, _ := uuid.Parse(warehouseID.String)
		vehicle.CurrentWarehouseID = &whID
		vehicle.CurrentWarehouse = &models.Warehouse{
			ID:   whID,
			Name: warehouseName.String,
			Code: warehouseCode.String,
		}
	}

	// Set trip info
	if tripID.Valid {
		tID, _ := uuid.Parse(tripID.String)
		vehicle.CurrentTripID = &tID
		vehicle.CurrentTripCode = &tripCode.String
	}

	// Calculate online status
	vehicle.IsOnline = vehicle.LastGPSAt != nil && vehicle.MinutesSinceGPS() < 5

	// Create response with minutes_since_gps
	type VehicleResponse struct {
		models.VehicleStateResponse
		MinutesSinceGPS float64 `json:"minutes_since_gps"`
	}

	c.JSON(http.StatusOK, VehicleResponse{
		VehicleStateResponse: vehicle,
		MinutesSinceGPS:      vehicle.MinutesSinceGPS(),
	})
}

// GetVehicleStatistics returns vehicle statistics
// GET /api/vehicles/statistics
func (h *VehicleStateHandler) GetVehicleStatistics(c *gin.Context) {
	// Get company_id from context
	companyID, exists := c.Get("company_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Company ID not found"})
		return
	}

	query := `
		SELECT 
			COUNT(*) as total,
			COUNT(CASE WHEN vrs.last_gps_at > NOW() - INTERVAL '5 minutes' THEN 1 END) as online,
			COUNT(CASE WHEN vrs.last_gps_at <= NOW() - INTERVAL '5 minutes' OR vrs.last_gps_at IS NULL THEN 1 END) as offline,
			vrs.current_state,
			COUNT(*) as state_count
		FROM vehicle_runtime_states vrs
		INNER JOIN vehicles v ON vrs.vehicle_id = v.id
		WHERE v.company_id = $1
		GROUP BY vrs.current_state
	`

	rows, err := h.DB.Query(query, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query statistics", "details": err.Error()})
		return
	}
	defer rows.Close()

	var total, online, offline int
	byState := make(map[string]int)

	for rows.Next() {
		var t, o, off int
		var state string
		var stateCount int

		err := rows.Scan(&t, &o, &off, &state, &stateCount)
		if err != nil {
			continue
		}

		total = t
		online = o
		offline = off
		byState[state] = stateCount
	}

	c.JSON(http.StatusOK, gin.H{
		"total":    total,
		"online":   online,
		"offline":  offline,
		"by_state": byState,
	})
}
