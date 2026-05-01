package services

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

// =====================================================
// REDIS VEHICLE SERVICE
// =====================================================

// RedisVehicleService handles vehicle state in Redis for high-performance queries
type RedisVehicleService struct {
	client *redis.Client
	ctx    context.Context
	ttl    time.Duration // TTL for vehicle data (2 minutes)
}

// NewRedisVehicleService creates a new Redis vehicle service
func NewRedisVehicleService(client *redis.Client) *RedisVehicleService {
	return &RedisVehicleService{
		client: client,
		ctx:    context.Background(),
		ttl:    2 * time.Minute, // 2 minutes TTL
	}
}

// =====================================================
// REDIS KEY PATTERNS
// =====================================================

const (
	// Redis key patterns
	keyVehicleLocation  = "vehicle:location:%s"  // vehicle:location:{vehicle_id}
	keyVehicleState     = "vehicle:state:%s"     // vehicle:state:{vehicle_id}
	keyVehicleLocations = "vehicle:locations"    // Geospatial index
)

// =====================================================
// VEHICLE LOCATION DATA
// =====================================================

// VehicleLocationData represents vehicle location in Redis
type VehicleLocationData struct {
	VehicleID uuid.UUID `json:"vehicle_id"`
	Lat       float64   `json:"lat"`
	Lng       float64   `json:"lng"`
	Speed     float64   `json:"speed"`
	Heading   float64   `json:"heading"`
	Accuracy  float64   `json:"accuracy"`
	UpdatedAt time.Time `json:"updated_at"`
}

// VehicleStateData represents vehicle state in Redis
type VehicleStateData struct {
	VehicleID        uuid.UUID              `json:"vehicle_id"`
	CurrentState     models.VehicleState    `json:"current_state"`
	StateChangedAt   time.Time              `json:"state_changed_at"`
	TripID           *uuid.UUID             `json:"trip_id,omitempty"`
	GeofenceStatus   models.GeofenceStatus  `json:"geofence_status"`
	WarehouseID      *uuid.UUID             `json:"warehouse_id,omitempty"`
}

// =====================================================
// UPDATE VEHICLE LOCATION (with TTL)
// =====================================================

// UpdateVehicleLocation updates vehicle location in Redis with TTL
func (s *RedisVehicleService) UpdateVehicleLocation(data *VehicleLocationData) error {
	if s.client == nil {
		return fmt.Errorf("redis client not available")
	}

	// 1. Store location data as JSON with TTL
	locationKey := fmt.Sprintf(keyVehicleLocation, data.VehicleID.String())
	jsonData, err := json.Marshal(data)
	if err != nil {
		return fmt.Errorf("failed to marshal location data: %w", err)
	}

	if err := s.client.Set(s.ctx, locationKey, jsonData, s.ttl).Err(); err != nil {
		return fmt.Errorf("failed to set location: %w", err)
	}

	// 2. Update geospatial index (no TTL - will be cleaned by worker)
	// Note: Redis GEOADD doesn't support TTL, so we rely on worker cleanup
	if err := s.client.GeoAdd(s.ctx, keyVehicleLocations, &redis.GeoLocation{
		Name:      data.VehicleID.String(),
		Longitude: data.Lng,
		Latitude:  data.Lat,
	}).Err(); err != nil {
		return fmt.Errorf("failed to update geospatial index: %w", err)
	}

	return nil
}

// =====================================================
// UPDATE VEHICLE STATE (with TTL)
// =====================================================

// UpdateVehicleState updates vehicle state in Redis with TTL
func (s *RedisVehicleService) UpdateVehicleState(data *VehicleStateData) error {
	if s.client == nil {
		return fmt.Errorf("redis client not available")
	}

	stateKey := fmt.Sprintf(keyVehicleState, data.VehicleID.String())
	jsonData, err := json.Marshal(data)
	if err != nil {
		return fmt.Errorf("failed to marshal state data: %w", err)
	}

	if err := s.client.Set(s.ctx, stateKey, jsonData, s.ttl).Err(); err != nil {
		return fmt.Errorf("failed to set state: %w", err)
	}

	return nil
}

// =====================================================
// GET VEHICLE LOCATION
// =====================================================

// GetVehicleLocation retrieves vehicle location from Redis
func (s *RedisVehicleService) GetVehicleLocation(vehicleID uuid.UUID) (*VehicleLocationData, error) {
	if s.client == nil {
		return nil, fmt.Errorf("redis client not available")
	}

	locationKey := fmt.Sprintf(keyVehicleLocation, vehicleID.String())
	jsonData, err := s.client.Get(s.ctx, locationKey).Result()
	if err == redis.Nil {
		return nil, nil // Not found (expired or never set)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get location: %w", err)
	}

	var data VehicleLocationData
	if err := json.Unmarshal([]byte(jsonData), &data); err != nil {
		return nil, fmt.Errorf("failed to unmarshal location data: %w", err)
	}

	return &data, nil
}

// =====================================================
// GET VEHICLE STATE
// =====================================================

// GetVehicleState retrieves vehicle state from Redis
func (s *RedisVehicleService) GetVehicleState(vehicleID uuid.UUID) (*VehicleStateData, error) {
	if s.client == nil {
		return nil, fmt.Errorf("redis client not available")
	}

	stateKey := fmt.Sprintf(keyVehicleState, vehicleID.String())
	jsonData, err := s.client.Get(s.ctx, stateKey).Result()
	if err == redis.Nil {
		return nil, nil // Not found
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get state: %w", err)
	}

	var data VehicleStateData
	if err := json.Unmarshal([]byte(jsonData), &data); err != nil {
		return nil, fmt.Errorf("failed to unmarshal state data: %w", err)
	}

	return &data, nil
}

// =====================================================
// GEOSPATIAL QUERIES
// =====================================================

// FindNearestVehicles finds nearest vehicles to a location using Redis Geospatial
func (s *RedisVehicleService) FindNearestVehicles(
	lat, lng float64,
	radiusKm float64,
	limit int,
) ([]VehicleLocationData, error) {
	if s.client == nil {
		return nil, fmt.Errorf("redis client not available")
	}

	// Query geospatial index
	results, err := s.client.GeoRadius(s.ctx, keyVehicleLocations, lng, lat, &redis.GeoRadiusQuery{
		Radius:      radiusKm,
		Unit:        "km",
		WithCoord:   true,
		WithDist:    true,
		Count:       limit,
		Sort:        "ASC", // Nearest first
	}).Result()
	if err != nil {
		return nil, fmt.Errorf("failed to query geospatial index: %w", err)
	}

	// Fetch full location data for each vehicle
	vehicles := make([]VehicleLocationData, 0, len(results))
	for _, result := range results {
		vehicleID, err := uuid.Parse(result.Name)
		if err != nil {
			continue // Skip invalid UUID
		}

		locationData, err := s.GetVehicleLocation(vehicleID)
		if err != nil || locationData == nil {
			continue // Skip if data not found or error
		}

		vehicles = append(vehicles, *locationData)
	}

	return vehicles, nil
}

// =====================================================
// GET ALL ONLINE VEHICLES
// =====================================================

// GetAllOnlineVehicles returns all vehicles with valid location data in Redis
func (s *RedisVehicleService) GetAllOnlineVehicles() ([]VehicleLocationData, error) {
	if s.client == nil {
		return nil, fmt.Errorf("redis client not available")
	}

	// Get all location keys
	keys, err := s.client.Keys(s.ctx, "vehicle:location:*").Result()
	if err != nil {
		return nil, fmt.Errorf("failed to get vehicle keys: %w", err)
	}

	vehicles := make([]VehicleLocationData, 0, len(keys))
	for _, key := range keys {
		jsonData, err := s.client.Get(s.ctx, key).Result()
		if err != nil {
			continue // Skip if error
		}

		var data VehicleLocationData
		if err := json.Unmarshal([]byte(jsonData), &data); err != nil {
			continue // Skip if unmarshal error
		}

		vehicles = append(vehicles, data)
	}

	return vehicles, nil
}

// =====================================================
// DELETE VEHICLE DATA
// =====================================================

// DeleteVehicleData removes vehicle from Redis (for cleanup)
func (s *RedisVehicleService) DeleteVehicleData(vehicleID uuid.UUID) error {
	if s.client == nil {
		return fmt.Errorf("redis client not available")
	}

	locationKey := fmt.Sprintf(keyVehicleLocation, vehicleID.String())
	stateKey := fmt.Sprintf(keyVehicleState, vehicleID.String())

	// Delete location and state
	if err := s.client.Del(s.ctx, locationKey, stateKey).Err(); err != nil {
		return fmt.Errorf("failed to delete vehicle data: %w", err)
	}

	// Remove from geospatial index
	if err := s.client.ZRem(s.ctx, keyVehicleLocations, vehicleID.String()).Err(); err != nil {
		return fmt.Errorf("failed to remove from geospatial index: %w", err)
	}

	return nil
}

// =====================================================
// HEALTH CHECK
// =====================================================

// IsHealthy checks if Redis connection is healthy
func (s *RedisVehicleService) IsHealthy() bool {
	if s.client == nil {
		return false
	}

	ctx, cancel := context.WithTimeout(s.ctx, 2*time.Second)
	defer cancel()

	return s.client.Ping(ctx).Err() == nil
}

// =====================================================
// GET STATISTICS
// =====================================================

// GetStatistics returns Redis statistics
func (s *RedisVehicleService) GetStatistics() (map[string]interface{}, error) {
	if s.client == nil {
		return nil, fmt.Errorf("redis client not available")
	}

	// Count vehicles in geospatial index
	geoCount, err := s.client.ZCard(s.ctx, keyVehicleLocations).Result()
	if err != nil {
		return nil, fmt.Errorf("failed to get geo count: %w", err)
	}

	// Count location keys
	locationKeys, err := s.client.Keys(s.ctx, "vehicle:location:*").Result()
	if err != nil {
		return nil, fmt.Errorf("failed to get location keys: %w", err)
	}

	// Count state keys
	stateKeys, err := s.client.Keys(s.ctx, "vehicle:state:*").Result()
	if err != nil {
		return nil, fmt.Errorf("failed to get state keys: %w", err)
	}

	return map[string]interface{}{
		"geospatial_index_count": geoCount,
		"location_keys_count":    len(locationKeys),
		"state_keys_count":       len(stateKeys),
		"ttl_seconds":            int(s.ttl.Seconds()),
		"healthy":                s.IsHealthy(),
	}, nil
}
