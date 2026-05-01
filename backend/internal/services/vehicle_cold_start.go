package services

import (
	"database/sql"
	"fmt"
	"log"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
)

// =====================================================
// COLD START RECOVERY
// =====================================================

// ColdStartRecovery loads recent vehicle states from PostgreSQL into Redis
// This is called on server startup to restore state after Redis restart
func (s *RedisVehicleService) ColdStartRecovery(db *sql.DB) error {
	if s.client == nil {
		log.Println("⚠️  [COLD START] Redis not available, skipping recovery")
		return nil
	}

	log.Println("🔄 [COLD START] Starting recovery from PostgreSQL...")
	startTime := time.Now()

	// Load vehicles that were online in last 10 minutes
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
			current_geofence_status,
			current_warehouse_id
		FROM vehicle_runtime_states
		WHERE last_gps_at > NOW() - INTERVAL '10 minutes'
		ORDER BY last_gps_at DESC
	`

	rows, err := db.Query(query)
	if err != nil {
		return fmt.Errorf("failed to query vehicle states: %w", err)
	}
	defer rows.Close()

	loadedCount := 0
	errorCount := 0

	for rows.Next() {
		var (
			vehicleID             uuid.UUID
			currentState          string
			stateChangedAt        time.Time
			lat                   *float64
			lng                   *float64
			speed                 *float64
			heading               *float64
			accuracy              *float64
			lastGPSAt             *time.Time
			currentGeofenceStatus string
			currentWarehouseID    *uuid.UUID
		)

		if err := rows.Scan(
			&vehicleID,
			&currentState,
			&stateChangedAt,
			&lat,
			&lng,
			&speed,
			&heading,
			&accuracy,
			&lastGPSAt,
			&currentGeofenceStatus,
			&currentWarehouseID,
		); err != nil {
			log.Printf("⚠️  [COLD START] Failed to scan row: %v", err)
			errorCount++
			continue
		}

		// Skip if no GPS data
		if lat == nil || lng == nil || lastGPSAt == nil {
			continue
		}

		// Load location data into Redis
		locationData := &VehicleLocationData{
			VehicleID: vehicleID,
			Lat:       *lat,
			Lng:       *lng,
			Speed:     getFloat64OrZero(speed),
			Heading:   getFloat64OrZero(heading),
			Accuracy:  getFloat64OrZero(accuracy),
			UpdatedAt: *lastGPSAt,
		}

		if err := s.UpdateVehicleLocation(locationData); err != nil {
			log.Printf("⚠️  [COLD START] Failed to load location for vehicle %s: %v", vehicleID, err)
			errorCount++
			continue
		}

		// Load state data into Redis
		stateData := &VehicleStateData{
			VehicleID:      vehicleID,
			CurrentState:   models.VehicleState(currentState),
			StateChangedAt: stateChangedAt,
			GeofenceStatus: models.GeofenceStatus(currentGeofenceStatus),
			WarehouseID:    currentWarehouseID,
		}

		if err := s.UpdateVehicleState(stateData); err != nil {
			log.Printf("⚠️  [COLD START] Failed to load state for vehicle %s: %v", vehicleID, err)
			errorCount++
			continue
		}

		loadedCount++
	}

	if err := rows.Err(); err != nil {
		return fmt.Errorf("error iterating rows: %w", err)
	}

	duration := time.Since(startTime)
	log.Printf("✅ [COLD START] Recovery complete: %d vehicles loaded, %d errors, took %.2fs",
		loadedCount, errorCount, duration.Seconds())

	return nil
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

func getFloat64OrZero(val *float64) float64 {
	if val == nil {
		return 0
	}
	return *val
}
