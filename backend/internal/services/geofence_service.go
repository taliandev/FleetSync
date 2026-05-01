package services

import (
	"fmt"
	"math"
	"time"

	"slog-backend/internal/models"
)

// GeofenceService handles geofencing logic with hysteresis
type GeofenceService struct {
	config *models.GeofenceConfig
}

// NewGeofenceService creates a new geofence service
func NewGeofenceService(config *models.GeofenceConfig) *GeofenceService {
	if config == nil {
		config = &models.DefaultGeofenceConfig
	}
	return &GeofenceService{
		config: config,
	}
}

// =====================================================
// DISTANCE CALCULATION (Haversine Formula)
// =====================================================

// CalculateDistance calculates distance between two points in meters
// Uses Haversine formula for accuracy
func (s *GeofenceService) CalculateDistance(lat1, lng1, lat2, lng2 float64) float64 {
	const earthRadiusMeters = 6371000 // Earth radius in meters

	// Convert to radians
	lat1Rad := lat1 * math.Pi / 180
	lat2Rad := lat2 * math.Pi / 180
	deltaLat := (lat2 - lat1) * math.Pi / 180
	deltaLng := (lng2 - lng1) * math.Pi / 180

	// Haversine formula
	a := math.Sin(deltaLat/2)*math.Sin(deltaLat/2) +
		math.Cos(lat1Rad)*math.Cos(lat2Rad)*
			math.Sin(deltaLng/2)*math.Sin(deltaLng/2)

	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))

	distance := earthRadiusMeters * c
	return distance
}

// =====================================================
// GEOFENCE STATUS DETERMINATION (with Hysteresis)
// =====================================================

// DetermineGeofenceStatus determines if vehicle is inside/outside geofence
// Implements hysteresis to prevent state flapping
func (s *GeofenceService) DetermineGeofenceStatus(
	vehicleLat, vehicleLng float64,
	warehouseLat, warehouseLng float64,
	currentStatus models.GeofenceStatus,
	lastInTime, lastOutTime *time.Time,
) (models.GeofenceStatus, error) {

	// Calculate distance to warehouse
	distance := s.CalculateDistance(vehicleLat, vehicleLng, warehouseLat, warehouseLng)

	fmt.Printf("🔍 [GEOFENCE] Distance: %.2fm, Current: %s\n", distance, currentStatus)

	// Hysteresis logic
	switch currentStatus {
	case models.GeofenceOutside, models.GeofenceUnknown:
		// Currently outside, check if should enter
		if distance < float64(s.config.EnterRadiusMeters) {
			// Inside enter radius
			if lastInTime == nil {
				// First time inside, record timestamp
				fmt.Printf("✅ [GEOFENCE] First time inside radius, waiting for threshold\n")
				return models.GeofenceOutside, nil // Don't change yet
			}

			// Check if been inside long enough
			durationInside := time.Since(*lastInTime)
			thresholdDuration := time.Duration(s.config.EnterThresholdSec) * time.Second

			if durationInside >= thresholdDuration {
				// Confirmed inside
				fmt.Printf("🎯 [GEOFENCE] ENTERED (duration: %.0fs >= threshold: %.0fs)\n",
					durationInside.Seconds(), thresholdDuration.Seconds())
				return models.GeofenceInside, nil
			}

			fmt.Printf("⏳ [GEOFENCE] Inside but waiting (%.0fs / %.0fs)\n",
				durationInside.Seconds(), thresholdDuration.Seconds())
			return models.GeofenceOutside, nil // Still waiting
		}

		// Still outside
		return models.GeofenceOutside, nil

	case models.GeofenceInside:
		// Currently inside, check if should exit
		if distance > float64(s.config.ExitRadiusMeters) {
			// Outside exit radius (with buffer)
			if lastOutTime == nil {
				// First time outside, record timestamp
				fmt.Printf("⚠️  [GEOFENCE] First time outside radius, waiting for threshold\n")
				return models.GeofenceInside, nil // Don't change yet
			}

			// Check if been outside long enough
			durationOutside := time.Since(*lastOutTime)
			thresholdDuration := time.Duration(s.config.ExitThresholdSec) * time.Second

			if durationOutside >= thresholdDuration {
				// Confirmed outside
				fmt.Printf("🚪 [GEOFENCE] EXITED (duration: %.0fs >= threshold: %.0fs)\n",
					durationOutside.Seconds(), thresholdDuration.Seconds())
				return models.GeofenceOutside, nil
			}

			fmt.Printf("⏳ [GEOFENCE] Outside but waiting (%.0fs / %.0fs)\n",
				durationOutside.Seconds(), thresholdDuration.Seconds())
			return models.GeofenceInside, nil // Still waiting
		}

		// Still inside
		return models.GeofenceInside, nil
	}

	return models.GeofenceUnknown, nil
}

// =====================================================
// GEOFENCE DATA BUILDER
// =====================================================

// BuildGeofenceData builds complete geofence data for state determination
func (s *GeofenceService) BuildGeofenceData(
	vehicleLat, vehicleLng float64,
	warehouse *models.Warehouse,
	currentStatus models.GeofenceStatus,
	lastInTime, lastOutTime *time.Time,
) (*models.GeofenceData, error) {

	if warehouse == nil {
		return &models.GeofenceData{
			Status: models.GeofenceUnknown,
		}, nil
	}

	// Calculate distance
	distance := s.CalculateDistance(
		vehicleLat, vehicleLng,
		warehouse.Latitude, warehouse.Longitude,
	)

	// Determine new status
	newStatus, err := s.DetermineGeofenceStatus(
		vehicleLat, vehicleLng,
		warehouse.Latitude, warehouse.Longitude,
		currentStatus,
		lastInTime, lastOutTime,
	)
	if err != nil {
		return nil, err
	}

	// Calculate durations
	var durationInside, durationOutside time.Duration
	if lastInTime != nil {
		durationInside = time.Since(*lastInTime)
	}
	if lastOutTime != nil {
		durationOutside = time.Since(*lastOutTime)
	}

	return &models.GeofenceData{
		Status:              newStatus,
		DistanceToWarehouse: distance,
		WarehouseID:         &warehouse.ID,
		LastInTime:          lastInTime,
		LastOutTime:         lastOutTime,
		DurationInside:      durationInside,
		DurationOutside:     durationOutside,
	}, nil
}

// =====================================================
// FIND NEAREST WAREHOUSE
// =====================================================

// FindNearestWarehouse finds the nearest warehouse to vehicle location
func (s *GeofenceService) FindNearestWarehouse(
	vehicleLat, vehicleLng float64,
	warehouses []*models.Warehouse,
) (*models.Warehouse, float64) {

	if len(warehouses) == 0 {
		return nil, 0
	}

	var nearestWarehouse *models.Warehouse
	minDistance := math.MaxFloat64

	for _, warehouse := range warehouses {
		distance := s.CalculateDistance(
			vehicleLat, vehicleLng,
			warehouse.Latitude, warehouse.Longitude,
		)

		if distance < minDistance {
			minDistance = distance
			nearestWarehouse = warehouse
		}
	}

	return nearestWarehouse, minDistance
}

// =====================================================
// CHECK IF VEHICLE IS MOVING
// =====================================================

// IsMoving checks if vehicle is considered "moving" based on speed
func (s *GeofenceService) IsMoving(speed float64) bool {
	return speed >= s.config.MinSpeedKmh
}

// =====================================================
// GEOFENCE VALIDATION
// =====================================================

// ValidateGeofenceConfig validates geofence configuration
func ValidateGeofenceConfig(config *models.GeofenceConfig) error {
	if config.EnterRadiusMeters <= 0 {
		return fmt.Errorf("enter radius must be positive")
	}
	if config.ExitRadiusMeters <= config.EnterRadiusMeters {
		return fmt.Errorf("exit radius must be greater than enter radius (hysteresis buffer)")
	}
	if config.EnterThresholdSec <= 0 {
		return fmt.Errorf("enter threshold must be positive")
	}
	if config.ExitThresholdSec <= 0 {
		return fmt.Errorf("exit threshold must be positive")
	}
	if config.MinSpeedKmh < 0 {
		return fmt.Errorf("min speed cannot be negative")
	}
	return nil
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

// GetConfig returns current geofence configuration
func (s *GeofenceService) GetConfig() *models.GeofenceConfig {
	return s.config
}

// UpdateConfig updates geofence configuration
func (s *GeofenceService) UpdateConfig(config *models.GeofenceConfig) error {
	if err := ValidateGeofenceConfig(config); err != nil {
		return err
	}
	s.config = config
	return nil
}

// CalculateBearing calculates bearing between two points in degrees
func (s *GeofenceService) CalculateBearing(lat1, lng1, lat2, lng2 float64) float64 {
	lat1Rad := lat1 * math.Pi / 180
	lat2Rad := lat2 * math.Pi / 180
	deltaLng := (lng2 - lng1) * math.Pi / 180

	y := math.Sin(deltaLng) * math.Cos(lat2Rad)
	x := math.Cos(lat1Rad)*math.Sin(lat2Rad) -
		math.Sin(lat1Rad)*math.Cos(lat2Rad)*math.Cos(deltaLng)

	bearing := math.Atan2(y, x) * 180 / math.Pi
	bearing = math.Mod(bearing+360, 360) // Normalize to 0-360

	return bearing
}

// IsWithinGeofence checks if point is within geofence radius
func (s *GeofenceService) IsWithinGeofence(
	vehicleLat, vehicleLng float64,
	warehouseLat, warehouseLng float64,
	radiusMeters int,
) bool {
	distance := s.CalculateDistance(vehicleLat, vehicleLng, warehouseLat, warehouseLng)
	return distance <= float64(radiusMeters)
}
