package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/middleware"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// StartTripFuel - Driver records fuel at trip start
func (h *FuelHandler) StartTripFuel(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.FuelStartRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get trip info and driver record ID
	var tripStatus, tripCode string
	var vehicleID, tripDriverUserID, driverRecordID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT t.status, t.trip_code, t.vehicle_id, t.driver_id, d.id
		FROM trips t
		LEFT JOIN drivers d ON t.driver_id = d.user_id
		WHERE t.id = $1
	`, tripUUID).Scan(&tripStatus, &tripCode, &vehicleID, &tripDriverUserID, &driverRecordID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}

	// Verify driver owns this trip
	if tripDriverUserID != userUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not your trip"})
		return
	}

	// Check trip status (must be assigned or pending_acceptance)
	if tripStatus != "assigned" && tripStatus != "pending_acceptance" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Trip already started or completed"})
		return
	}

	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	now := time.Now()

	// Create fuel record
	fuelRecordID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO fuel_records (
			id, vehicle_id, driver_id, trip_id, record_type,
			fuel_amount, odometer_reading, photo_url, notes, recorded_at
		) VALUES ($1, $2, $3, $4, 'start', $5, $6, $7, $8, $9)
	`, fuelRecordID, vehicleID, driverRecordID, tripUUID, req.FuelStart,
		req.OdometerReading, req.PhotoURL, req.Notes, now)

	if err != nil {
		middleware.DetailedError(c, http.StatusInternalServerError, "Failed to create fuel record", err)
		return
	}

	// Create or update trip_fuel_summary
	_, err = tx.Exec(`
		INSERT INTO trip_fuel_summary (
			trip_id, vehicle_id, driver_id, fuel_start, fuel_start_photo_url,
			fuel_start_odometer, fuel_start_time
		) VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (trip_id) DO UPDATE SET
			fuel_start = EXCLUDED.fuel_start,
			fuel_start_photo_url = EXCLUDED.fuel_start_photo_url,
			fuel_start_odometer = EXCLUDED.fuel_start_odometer,
			fuel_start_time = EXCLUDED.fuel_start_time,
			updated_at = CURRENT_TIMESTAMP
	`, tripUUID, vehicleID, tripDriverUserID, req.FuelStart, req.PhotoURL,
		req.OdometerReading, now)

	if err != nil {
		middleware.DetailedError(c, http.StatusInternalServerError, "Failed to update fuel summary", err)
		return
	}

	// Update trip status to in_progress
	_, err = tx.Exec(`
		UPDATE trips 
		SET status = 'in_progress', actual_start_time = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, now, tripUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update trip status"})
		return
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":    "Fuel start recorded successfully",
		"trip_id":    tripUUID,
		"fuel_start": req.FuelStart,
		"status":     "in_progress",
	})
}

// RefuelDuringTrip - Driver records refueling during trip
func (h *FuelHandler) RefuelDuringTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	var req models.RefuelRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get trip info
	fmt.Printf("[EndTripFuel] Fetching trip info...\n")
	var tripStatus, tripCode string
	var vehicleID, driverID, managerID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT status, trip_code, vehicle_id, driver_id, manager_id
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&tripStatus, &tripCode, &vehicleID, &driverID, &managerID)

	if err == sql.ErrNoRows {
		fmt.Printf("[EndTripFuel] ERROR: Trip not found\n")
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to fetch trip: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Database error: %v", err)})
		return
	}

	fmt.Printf("[EndTripFuel] Trip: code=%s, status=%s, driver=%s\n", tripCode, tripStatus, driverID)

	// Verify driver owns this trip
	if driverID != userUUID {
		fmt.Printf("[EndTripFuel] ERROR: Driver mismatch. Expected: %s, Got: %s\n", driverID, userUUID)
		c.JSON(http.StatusForbidden, gin.H{"error": "Not your trip"})
		return
	}

	// Check trip status (must be in_progress)
	if tripStatus != "in_progress" {
		fmt.Printf("[EndTripFuel] ERROR: Invalid status: %s (expected: in_progress)\n", tripStatus)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Trip is not in progress"})
		return
	}

	fmt.Printf("[EndTripFuel] Starting transaction...\n")
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	now := time.Now()

	// Calculate price per liter if not provided
	pricePerLiter := req.PricePerLiter
	if pricePerLiter == nil && req.FuelAmount > 0 {
		calculated := req.FuelCost / req.FuelAmount
		pricePerLiter = &calculated
	}

	// Convert station location to JSON
	var stationLocationJSON *string
	if req.StationLocation != nil {
		jsonBytes, _ := json.Marshal(req.StationLocation)
		jsonStr := string(jsonBytes)
		stationLocationJSON = &jsonStr
	}

	// Create fuel record
	fuelRecordID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO fuel_records (
			id, vehicle_id, driver_id, trip_id, record_type,
			fuel_amount, fuel_cost, price_per_liter, station_name, station_location,
			receipt_url, odometer_reading, notes, recorded_at
		) VALUES ($1, $2, $3, $4, 'refuel', $5, $6, $7, $8, $9, $10, $11, $12, $13)
	`, fuelRecordID, vehicleID, driverID, tripUUID, req.FuelAmount, req.FuelCost,
		pricePerLiter, req.StationName, stationLocationJSON, req.ReceiptPhotoURL,
		req.OdometerReading, req.Notes, now)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create fuel record"})
		return
	}

	// Update trip_fuel_summary
	_, err = tx.Exec(`
		UPDATE trip_fuel_summary
		SET total_refueled = total_refueled + $1,
		    refuel_count = refuel_count + 1,
		    total_refuel_cost = total_refuel_cost + $2,
		    updated_at = CURRENT_TIMESTAMP
		WHERE trip_id = $3
	`, req.FuelAmount, req.FuelCost, tripUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update fuel summary"})
		return
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Notify manager
	stationInfo := "trạm xăng"
	if req.StationName != nil {
		stationInfo = *req.StationName
	}
	_ = CreateNotification(h.DB, managerID, "fuel",
		"Tài xế đổ xăng",
		fmt.Sprintf("Tài xế đã đổ %.1f lít xăng tại %s (%.0f VND) - Chuyến %s",
			req.FuelAmount, stationInfo, req.FuelCost, tripCode),
		map[string]interface{}{
			"trip_id":     tripUUID.String(),
			"fuel_amount": req.FuelAmount,
			"fuel_cost":   req.FuelCost,
		})

	c.JSON(http.StatusCreated, gin.H{
		"message":     "Refuel recorded successfully",
		"record_id":   fuelRecordID,
		"fuel_amount": req.FuelAmount,
	})
}


// EndTripFuel - Driver records fuel at trip end
func (h *FuelHandler) EndTripFuel(c *gin.Context) {
	tripID := c.Param("id")
	fmt.Printf("[EndTripFuel] Starting for trip: %s\n", tripID)
	
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Invalid trip ID: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)
	fmt.Printf("[EndTripFuel] User: %s\n", userUUID)

	var req models.FuelEndRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Invalid request body: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	fmt.Printf("[EndTripFuel] Request: fuel_end=%.2f, odometer=%v\n", req.FuelEnd, req.OdometerReading)

	// Get trip info
	var tripStatus, tripCode string
	var vehicleID, driverID, managerID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT status, trip_code, vehicle_id, driver_id, manager_id
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&tripStatus, &tripCode, &vehicleID, &driverID, &managerID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}

	// Verify driver owns this trip
	if driverID != userUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not your trip"})
		return
	}

	// Check trip status (must be in_progress)
	if tripStatus != "in_progress" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Trip is not in progress"})
		return
	}

	fmt.Printf("[EndTripFuel] Starting transaction...\n")
	tx, err := h.DB.Begin()
	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to start transaction: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	now := time.Now()

	// Create fuel record
	fmt.Printf("[EndTripFuel] Creating fuel record...\n")
	fmt.Printf("[EndTripFuel] Values: vehicle=%s, driver=%s, trip=%s\n", vehicleID, driverID, tripUUID)
	
	// Check if driver exists in users table
	var driverExists bool
	err = tx.QueryRow("SELECT EXISTS(SELECT 1 FROM users WHERE id = $1)", driverID).Scan(&driverExists)
	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to check driver existence: %v\n", err)
	} else {
		fmt.Printf("[EndTripFuel] Driver exists in users table: %v\n", driverExists)
	}
	
	fuelRecordID := uuid.New()
	_, err = tx.Exec(`
		INSERT INTO fuel_records (
			id, vehicle_id, driver_id, trip_id, record_type,
			fuel_amount, odometer_reading, photo_url, notes, recorded_at
		) VALUES ($1, $2, $3, $4, 'end', $5, $6, $7, $8, $9)
	`, fuelRecordID, vehicleID, driverID, tripUUID, req.FuelEnd,
		req.OdometerReading, req.PhotoURL, req.Notes, now)

	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to create fuel record: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to create fuel record: %v", err)})
		return
	}
	fmt.Printf("[EndTripFuel] Fuel record created: %s\n", fuelRecordID)

	// Update trip_fuel_summary
	fmt.Printf("[EndTripFuel] Updating fuel summary...\n")
	_, err = tx.Exec(`
		UPDATE trip_fuel_summary
		SET fuel_end = $1,
		    fuel_end_photo_url = $2,
		    fuel_end_odometer = $3,
		    fuel_end_time = $4,
		    updated_at = CURRENT_TIMESTAMP
		WHERE trip_id = $5
	`, req.FuelEnd, req.PhotoURL, req.OdometerReading, now, tripUUID)

	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to update fuel summary: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to update fuel summary: %v", err)})
		return
	}
	fmt.Printf("[EndTripFuel] Fuel summary updated\n")

	// Get updated fuel summary (triggers will calculate metrics)
	fmt.Printf("[EndTripFuel] Fetching updated fuel summary...\n")
	var summary models.TripFuelSummary
	err = tx.QueryRow(`
		SELECT fuel_start, total_refueled, fuel_end, fuel_consumed,
		       distance_traveled, fuel_efficiency, cost_per_km,
		       anomaly_detected, anomaly_reason
		FROM trip_fuel_summary
		WHERE trip_id = $1
	`, tripUUID).Scan(
		&summary.FuelStart, &summary.TotalRefueled, &summary.FuelEnd,
		&summary.FuelConsumed, &summary.DistanceTraveled, &summary.FuelEfficiency,
		&summary.CostPerKm, &summary.AnomalyDetected, &summary.AnomalyReason,
	)

	if err != nil {
		// Log error but don't fail - fuel summary might not be critical
		fmt.Printf("[EndTripFuel] WARNING: Failed to get fuel summary: %v\n", err)
		// Set default values
		defaultFuel := req.FuelEnd
		summary.FuelStart = &defaultFuel
		summary.FuelEnd = &defaultFuel
		defaultZero := 0.0
		summary.FuelConsumed = &defaultZero
		summary.TotalRefueled = 0.0 // Not a pointer
	} else {
		fmt.Printf("[EndTripFuel] Fuel summary: start=%.2f, end=%.2f, consumed=%.2f\n", 
			*summary.FuelStart, *summary.FuelEnd, *summary.FuelConsumed)
	}

	// Update trip status to completed
	// NOTE: This will trigger the inventory transfer automatically via trigger
	fmt.Printf("[EndTripFuel] Updating trip status to completed...\n")
	_, err = tx.Exec(`
		UPDATE trips 
		SET status = 'completed', actual_end_time = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, now, tripUUID)

	if err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to update trip status: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to update trip status: %v", err)})
		return
	}
	fmt.Printf("[EndTripFuel] Trip status updated to completed\n")

	// Verify cargo was delivered (if any cargo exists)
	fmt.Printf("[EndTripFuel] Verifying cargo delivery...\n")
	var cargoCount, deliveredCount int
	err = tx.QueryRow(`
		SELECT 
			COUNT(*) FILTER (WHERE status != 'cancelled') as total,
			COUNT(*) FILTER (WHERE status = 'delivered') as delivered
		FROM trip_cargo 
		WHERE trip_id = $1
	`, tripUUID).Scan(&cargoCount, &deliveredCount)

	if err == nil {
		fmt.Printf("[EndTripFuel] Cargo: total=%d, delivered=%d\n", cargoCount, deliveredCount)
		if cargoCount > 0 && deliveredCount != cargoCount {
			fmt.Printf("[EndTripFuel] WARNING: Not all cargo delivered. Total: %d, Delivered: %d\n", 
				cargoCount, deliveredCount)
		}
	} else {
		fmt.Printf("[EndTripFuel] WARNING: Failed to verify cargo: %v\n", err)
	}

	// Free up vehicle and driver
	fmt.Printf("[EndTripFuel] Freeing vehicle and driver...\n")
	_, _ = tx.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
	_, _ = tx.Exec("UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)

	fmt.Printf("[EndTripFuel] Committing transaction...\n")
	if err = tx.Commit(); err != nil {
		fmt.Printf("[EndTripFuel] ERROR: Failed to commit transaction: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to commit transaction: %v", err)})
		return
	}
	fmt.Printf("[EndTripFuel] Transaction committed successfully\n")

	// Notify manager
	fmt.Printf("[EndTripFuel] Sending notification to manager...\n")
	fuelConsumedValue := 0.0
	if summary.FuelConsumed != nil {
		fuelConsumedValue = *summary.FuelConsumed
	}
	notifMsg := fmt.Sprintf("Chuyến %s đã hoàn thành. Tiêu thụ: %.1f lít", tripCode, fuelConsumedValue)
	if summary.AnomalyDetected {
		notifMsg += " ⚠️ Phát hiện bất thường"
	}
	_ = CreateNotification(h.DB, managerID, "trip",
		"Chuyến đi hoàn thành",
		notifMsg,
		map[string]interface{}{
			"trip_id":          tripUUID.String(),
			"fuel_consumed":    fuelConsumedValue,
			"anomaly_detected": summary.AnomalyDetected,
		})

	fmt.Printf("[EndTripFuel] SUCCESS: Trip completed successfully\n")
	c.JSON(http.StatusOK, gin.H{
		"message": "Trip completed successfully",
		"trip_id": tripUUID,
		"fuel_summary": gin.H{
			"fuel_start":        summary.FuelStart,
			"total_refueled":    summary.TotalRefueled,
			"fuel_end":          summary.FuelEnd,
			"fuel_consumed":     summary.FuelConsumed,
			"distance_traveled": summary.DistanceTraveled,
			"fuel_efficiency":   summary.FuelEfficiency,
			"cost_per_km":       summary.CostPerKm,
			"anomaly_detected":  summary.AnomalyDetected,
			"anomaly_reason":    summary.AnomalyReason,
		},
		"status": "completed",
	})
}

// GetTripFuelSummary - Get fuel summary for a trip
func (h *FuelHandler) GetTripFuelSummary(c *gin.Context) {
	fmt.Printf("\n[FUEL] GetTripFuelSummary called for trip: %s\n", c.Param("id"))
	
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		fmt.Printf("[FUEL] ❌ Invalid trip ID format: %s\n", tripID)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	// Get fuel summary
	var summary models.TripFuelSummary
	err = h.DB.QueryRow(`
		SELECT 
			trip_id, vehicle_id, driver_id,
			fuel_start, fuel_start_photo_url, fuel_start_odometer, fuel_start_time,
			fuel_end, fuel_end_photo_url, fuel_end_odometer, fuel_end_time,
			total_refueled, refuel_count, total_refuel_cost,
			fuel_consumed, distance_traveled, fuel_efficiency, cost_per_km,
			anomaly_detected, anomaly_reason, reviewed_by, reviewed_at,
			created_at, updated_at
		FROM trip_fuel_summary
		WHERE trip_id = $1
	`, tripUUID).Scan(
		&summary.TripID, &summary.VehicleID, &summary.DriverID,
		&summary.FuelStart, &summary.FuelStartPhotoURL, &summary.FuelStartOdometer, &summary.FuelStartTime,
		&summary.FuelEnd, &summary.FuelEndPhotoURL, &summary.FuelEndOdometer, &summary.FuelEndTime,
		&summary.TotalRefueled, &summary.RefuelCount, &summary.TotalRefuelCost,
		&summary.FuelConsumed, &summary.DistanceTraveled, &summary.FuelEfficiency, &summary.CostPerKm,
		&summary.AnomalyDetected, &summary.AnomalyReason, &summary.ReviewedBy, &summary.ReviewedAt,
		&summary.CreatedAt, &summary.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		// Trip hasn't started yet, return empty summary
		fmt.Printf("[FUEL] ℹ️  No fuel summary found (trip not started yet)\n")
		c.JSON(http.StatusOK, gin.H{
			"summary": nil,
			"refuels": []interface{}{},
			"message": "Trip not started yet",
		})
		return
	}
	if err != nil {
		fmt.Printf("[FUEL] ❌ Database error: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error", "details": err.Error()})
		return
	}
	
	fmt.Printf("[FUEL] ✅ Fuel summary found\n")

	// Get refuel records
	rows, err := h.DB.Query(`
		SELECT 
			id, fuel_amount, fuel_cost, price_per_liter, station_name,
			station_location, receipt_url, odometer_reading, notes, recorded_at
		FROM fuel_records
		WHERE trip_id = $1 AND record_type = 'refuel'
		ORDER BY recorded_at ASC
	`, tripUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get refuel records"})
		return
	}
	defer rows.Close()

	refuels := []models.FuelRecord{}
	for rows.Next() {
		var record models.FuelRecord
		err := rows.Scan(
			&record.ID, &record.FuelAmount, &record.FuelCost, &record.PricePerLiter,
			&record.StationName, &record.StationLocation, &record.ReceiptURL,
			&record.OdometerReading, &record.Notes, &record.RecordedAt,
		)
		if err != nil {
			continue
		}
		refuels = append(refuels, record)
	}

	response := models.FuelSummaryResponse{
		TripFuelSummary: summary,
		Refuels:         refuels,
	}

	c.JSON(http.StatusOK, response)
}

// GetTripFuelRecords - Get all fuel records for a trip
func (h *FuelHandler) GetTripFuelRecords(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	rows, err := h.DB.Query(`
		SELECT 
			id, vehicle_id, driver_id, trip_id, record_type,
			fuel_amount, fuel_cost, price_per_liter, station_name, station_location,
			receipt_url, photo_url, odometer_reading, notes, recorded_at
		FROM fuel_records
		WHERE trip_id = $1
		ORDER BY recorded_at ASC
	`, tripUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	records := []models.FuelRecord{}
	for rows.Next() {
		var record models.FuelRecord
		err := rows.Scan(
			&record.ID, &record.VehicleID, &record.DriverID, &record.TripID, &record.RecordType,
			&record.FuelAmount, &record.FuelCost, &record.PricePerLiter, &record.StationName,
			&record.StationLocation, &record.ReceiptURL, &record.PhotoURL,
			&record.OdometerReading, &record.Notes, &record.RecordedAt,
		)
		if err != nil {
			continue
		}
		records = append(records, record)
	}

	c.JSON(http.StatusOK, records)
}
