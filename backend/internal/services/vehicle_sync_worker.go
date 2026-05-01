package services

import (
	"database/sql"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"
)

// =====================================================
// SYNC WORKER
// =====================================================

// VehicleSyncWorker syncs vehicle data from Redis to PostgreSQL periodically
type VehicleSyncWorker struct {
	redisService *RedisVehicleService
	db           *sql.DB
	interval     time.Duration
	stopChan     chan struct{}
}

// NewVehicleSyncWorker creates a new sync worker
func NewVehicleSyncWorker(redisService *RedisVehicleService, db *sql.DB, interval time.Duration) *VehicleSyncWorker {
	return &VehicleSyncWorker{
		redisService: redisService,
		db:           db,
		interval:     interval,
		stopChan:     make(chan struct{}),
	}
}

// Start starts the sync worker
func (w *VehicleSyncWorker) Start() {
	log.Printf("🔄 [SYNC WORKER] Starting (interval: %v)", w.interval)

	ticker := time.NewTicker(w.interval)
	defer ticker.Stop()

	// Run immediately on start
	w.syncOnce()

	for {
		select {
		case <-ticker.C:
			w.syncOnce()
		case <-w.stopChan:
			log.Println("🛑 [SYNC WORKER] Stopping...")
			return
		}
	}
}

// Stop stops the sync worker
func (w *VehicleSyncWorker) Stop() {
	close(w.stopChan)
}

// syncOnce performs one sync cycle
func (w *VehicleSyncWorker) syncOnce() {
	startTime := time.Now()
	log.Println("🔄 [SYNC WORKER] Starting sync cycle...")

	// Get all online vehicles from Redis
	vehicles, err := w.redisService.GetAllOnlineVehicles()
	if err != nil {
		log.Printf("⚠️  [SYNC WORKER] Failed to get vehicles from Redis: %v", err)
		return
	}

	if len(vehicles) == 0 {
		log.Println("ℹ️  [SYNC WORKER] No vehicles to sync")
		return
	}

	// Sync each vehicle to PostgreSQL
	successCount := 0
	errorCount := 0

	for _, vehicle := range vehicles {
		if err := w.syncVehicle(vehicle); err != nil {
			log.Printf("⚠️  [SYNC WORKER] Failed to sync vehicle %s: %v", vehicle.VehicleID, err)
			errorCount++
		} else {
			successCount++
		}
	}

	duration := time.Since(startTime)
	log.Printf("✅ [SYNC WORKER] Sync complete: %d success, %d errors, took %.2fs",
		successCount, errorCount, duration.Seconds())
}

// syncVehicle syncs a single vehicle to PostgreSQL
func (w *VehicleSyncWorker) syncVehicle(vehicle VehicleLocationData) error {
	// Get vehicle state from Redis
	stateData, err := w.redisService.GetVehicleState(vehicle.VehicleID)
	if err != nil {
		return fmt.Errorf("failed to get state: %w", err)
	}

	// Update PostgreSQL
	query := `
		UPDATE vehicle_runtime_states
		SET 
			lat = $1,
			lng = $2,
			speed = $3,
			heading = $4,
			accuracy = $5,
			last_gps_at = $6,
			updated_at = NOW()
		WHERE vehicle_id = $7
	`

	result, err := w.db.Exec(
		query,
		vehicle.Lat,
		vehicle.Lng,
		vehicle.Speed,
		vehicle.Heading,
		vehicle.Accuracy,
		vehicle.UpdatedAt,
		vehicle.VehicleID,
	)
	if err != nil {
		return fmt.Errorf("failed to update location: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("failed to get rows affected: %w", err)
	}

	if rowsAffected == 0 {
		// Vehicle not found in DB, insert it
		return w.insertVehicle(vehicle, stateData)
	}

	// Update state if available
	if stateData != nil {
		if err := w.updateVehicleState(stateData); err != nil {
			return fmt.Errorf("failed to update state: %w", err)
		}
	}

	return nil
}

// insertVehicle inserts a new vehicle runtime state
func (w *VehicleSyncWorker) insertVehicle(vehicle VehicleLocationData, stateData *VehicleStateData) error {
	currentState := "idle"
	geofenceStatus := "unknown"
	var warehouseID *uuid.UUID

	if stateData != nil {
		currentState = string(stateData.CurrentState)
		geofenceStatus = string(stateData.GeofenceStatus)
		warehouseID = stateData.WarehouseID
	}

	query := `
		INSERT INTO vehicle_runtime_states (
			vehicle_id,
			current_state,
			state_changed_at,
			lat,
			lng,
			speed,
			heading,
			accuracy,
			last_gps_at,
			current_geofence_status,
			current_warehouse_id,
			created_at,
			updated_at
		) VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
	`

	_, err := w.db.Exec(
		query,
		vehicle.VehicleID,
		currentState,
		vehicle.Lat,
		vehicle.Lng,
		vehicle.Speed,
		vehicle.Heading,
		vehicle.Accuracy,
		vehicle.UpdatedAt,
		geofenceStatus,
		warehouseID,
	)

	return err
}

// updateVehicleState updates vehicle state in PostgreSQL
func (w *VehicleSyncWorker) updateVehicleState(stateData *VehicleStateData) error {
	query := `
		UPDATE vehicle_runtime_states
		SET 
			current_state = $1,
			state_changed_at = $2,
			current_geofence_status = $3,
			current_warehouse_id = $4,
			updated_at = NOW()
		WHERE vehicle_id = $5
	`

	_, err := w.db.Exec(
		query,
		string(stateData.CurrentState),
		stateData.StateChangedAt,
		string(stateData.GeofenceStatus),
		stateData.WarehouseID,
		stateData.VehicleID,
	)

	return err
}

// =====================================================
// CLEANUP WORKER (removes stale entries from geospatial index)
// =====================================================

// CleanupStaleVehicles removes vehicles from geospatial index if they don't have location data
func (w *VehicleSyncWorker) CleanupStaleVehicles() error {
	if w.redisService.client == nil {
		return fmt.Errorf("redis client not available")
	}

	log.Println("🧹 [CLEANUP] Checking for stale vehicles in geospatial index...")

	// Get all members from geospatial index
	members, err := w.redisService.client.ZRange(w.redisService.ctx, keyVehicleLocations, 0, -1).Result()
	if err != nil {
		return fmt.Errorf("failed to get geospatial members: %w", err)
	}

	removedCount := 0
	for _, member := range members {
		vehicleID, err := uuid.Parse(member)
		if err != nil {
			continue
		}

		// Check if location data exists
		locationData, err := w.redisService.GetVehicleLocation(vehicleID)
		if err != nil || locationData == nil {
			// Location data expired or not found, remove from geospatial index
			if err := w.redisService.client.ZRem(w.redisService.ctx, keyVehicleLocations, member).Err(); err != nil {
				log.Printf("⚠️  [CLEANUP] Failed to remove %s from geospatial index: %v", member, err)
			} else {
				removedCount++
			}
		}
	}

	if removedCount > 0 {
		log.Printf("🧹 [CLEANUP] Removed %d stale vehicles from geospatial index", removedCount)
	} else {
		log.Println("✅ [CLEANUP] No stale vehicles found")
	}

	return nil
}
