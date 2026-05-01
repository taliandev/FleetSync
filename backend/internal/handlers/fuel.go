package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type FuelHandler struct {
	DB *sql.DB
}

// CreateRefuel creates a new refuel record
func (h *FuelHandler) CreateRefuel(c *gin.Context) {
	// Get company ID from context
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	if userCompanyID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Company ID không tồn tại"})
		return
	}

	var req models.CreateRefuelRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify vehicle belongs to company
	var vehicleCompanyID uuid.UUID
	err := h.DB.QueryRow("SELECT company_id FROM vehicles WHERE id = $1", req.VehicleID).Scan(&vehicleCompanyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Xe không tồn tại"})
		return
	}
	if vehicleCompanyID != *userCompanyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Xe không thuộc công ty của bạn"})
		return
	}

	// Calculate price per liter
	pricePerLiter := req.FuelCost / req.FuelAmount

	// Parse recorded_at
	var recordedAt time.Time
	if req.RecordedAt != nil && *req.RecordedAt != "" {
		parsed, err := time.Parse(time.RFC3339, *req.RecordedAt)
		if err == nil {
			recordedAt = parsed
		} else {
			recordedAt = time.Now()
		}
	} else {
		recordedAt = time.Now()
	}

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Insert fuel record with company_id
	query := `
		INSERT INTO fuel_records (
			company_id, vehicle_id, driver_id, trip_id, record_type,
			fuel_amount, fuel_cost, price_per_liter,
			station_name, station_location, receipt_url,
			odometer_reading, notes, recorded_at
		) VALUES ($1, $2, $3, $4, 'refuel', $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, created_at
	`

	var fuelRecord models.FuelRecord
	err = tx.QueryRow(query,
		*userCompanyID, req.VehicleID, req.DriverID, req.TripID,
		req.FuelAmount, req.FuelCost, pricePerLiter,
		req.StationName, req.StationLocation, req.ReceiptURL,
		req.OdometerReading, req.Notes, recordedAt,
	).Scan(&fuelRecord.ID, &fuelRecord.CreatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create refuel record"})
		return
	}

	// Update or create vehicle fuel status
	statusQuery := `
		INSERT INTO vehicle_fuel_status (
			vehicle_id, current_fuel_level, last_refuel_date,
			last_odometer_reading, total_fuel_cost, total_fuel_amount
		) VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (vehicle_id) DO UPDATE SET
			current_fuel_level = vehicle_fuel_status.current_fuel_level + $2,
			last_refuel_date = $3,
			last_odometer_reading = $4,
			total_fuel_cost = vehicle_fuel_status.total_fuel_cost + $5,
			total_fuel_amount = vehicle_fuel_status.total_fuel_amount + $6,
			updated_at = CURRENT_TIMESTAMP
	`

	_, err = tx.Exec(statusQuery,
		req.VehicleID, req.FuelAmount, recordedAt,
		req.OdometerReading, req.FuelCost, req.FuelAmount,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update fuel status"})
		return
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Check if fuel level is low and send notification to managers
	var currentLevel, tankCapacity float64
	var vehiclePlate string
	err = h.DB.QueryRow(`
		SELECT vfs.current_fuel_level, vfs.tank_capacity, v.license_plate
		FROM vehicle_fuel_status vfs
		JOIN vehicles v ON vfs.vehicle_id = v.id
		WHERE vfs.vehicle_id = $1
	`, req.VehicleID).Scan(&currentLevel, &tankCapacity, &vehiclePlate)

	if err == nil && tankCapacity > 0 {
		fuelPercentage := (currentLevel / tankCapacity) * 100
		if fuelPercentage < 20 {
			// Send low fuel notification to all dispatchers in the same company
			dispatcherRows, err := h.DB.Query(`
				SELECT id, full_name FROM users 
				WHERE role = 'dispatcher' AND company_id = $1 AND status = 'active'
			`, *userCompanyID)
			if err == nil {
				defer dispatcherRows.Close()
				for dispatcherRows.Next() {
					var dispatcherID uuid.UUID
					var dispatcherName string
					if err := dispatcherRows.Scan(&dispatcherID, &dispatcherName); err == nil {
						notifData := map[string]interface{}{
							"vehicle_id": req.VehicleID,
							"fuel_level": fuelPercentage,
						}
						_ = CreateNotification(h.DB, dispatcherID, "fuel",
							"Cảnh báo nhiên liệu thấp",
							fmt.Sprintf("Xe %s có mức nhiên liệu thấp (%.1f%%). Cần đổ thêm nhiên liệu.", vehiclePlate, fuelPercentage),
							notifData,
						)
					}
				}
			}
		}
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Refuel record created successfully",
		"id":      fuelRecord.ID,
	})
}

// GetFuelRecords retrieves fuel records with filters
func (h *FuelHandler) GetFuelRecords(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	vehicleID := c.Query("vehicle_id")
	driverID := c.Query("driver_id")
	recordType := c.Query("record_type")
	startDate := c.Query("start_date")
	endDate := c.Query("end_date")

	query := `
		SELECT 
			fr.id, fr.vehicle_id, fr.driver_id, fr.trip_id, fr.record_type,
			fr.fuel_amount, fr.fuel_cost, fr.price_per_liter,
			fr.station_name, fr.station_location, fr.receipt_url,
			fr.odometer_reading, fr.distance_traveled, fr.fuel_efficiency,
			fr.notes, fr.recorded_at, fr.created_at, fr.updated_at,
			v.license_plate, d.full_name, t.trip_code
		FROM fuel_records fr
		INNER JOIN vehicles v ON fr.vehicle_id = v.id
		LEFT JOIN drivers d ON fr.driver_id = d.id
		LEFT JOIN trips t ON fr.trip_id = t.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND fr.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if vehicleID != "" {
		query += fmt.Sprintf(" AND fr.vehicle_id = $%d", argPos)
		args = append(args, vehicleID)
		argPos++
	}

	if driverID != "" {
		query += fmt.Sprintf(" AND fr.driver_id = $%d", argPos)
		args = append(args, driverID)
		argPos++
	}

	if recordType != "" {
		query += fmt.Sprintf(" AND fr.record_type = $%d", argPos)
		args = append(args, recordType)
		argPos++
	}

	if startDate != "" {
		query += fmt.Sprintf(" AND fr.recorded_at >= $%d", argPos)
		args = append(args, startDate)
		argPos++
	}

	if endDate != "" {
		query += fmt.Sprintf(" AND fr.recorded_at <= $%d", argPos)
		args = append(args, endDate)
		argPos++
	}

	query += " ORDER BY fr.recorded_at DESC LIMIT 100"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	records := []models.FuelRecordWithDetails{}
	for rows.Next() {
		var record models.FuelRecordWithDetails
		err := rows.Scan(
			&record.ID, &record.VehicleID, &record.DriverID, &record.TripID, &record.RecordType,
			&record.FuelAmount, &record.FuelCost, &record.PricePerLiter,
			&record.StationName, &record.StationLocation, &record.ReceiptURL,
			&record.OdometerReading, &record.DistanceTraveled, &record.FuelEfficiency,
			&record.Notes, &record.RecordedAt, &record.CreatedAt, &record.UpdatedAt,
			&record.VehicleLicensePlate, &record.DriverName, &record.TripCode,
		)
		if err != nil {
			continue
		}
		records = append(records, record)
	}

	c.JSON(http.StatusOK, records)
}

// GetVehicleFuelStatus retrieves fuel status for a vehicle
func (h *FuelHandler) GetVehicleFuelStatus(c *gin.Context) {
	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	query := `
		SELECT 
			vehicle_id, current_fuel_level, tank_capacity,
			last_refuel_date, last_odometer_reading,
			average_fuel_efficiency, total_fuel_cost,
			total_fuel_amount, total_distance, updated_at
		FROM vehicle_fuel_status
		WHERE vehicle_id = $1
	`

	var status models.VehicleFuelStatus
	err = h.DB.QueryRow(query, vehicleUUID).Scan(
		&status.VehicleID, &status.CurrentFuelLevel, &status.TankCapacity,
		&status.LastRefuelDate, &status.LastOdometerReading,
		&status.AverageFuelEfficiency, &status.TotalFuelCost,
		&status.TotalFuelAmount, &status.TotalDistance, &status.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		// Return default status if not found
		status = models.VehicleFuelStatus{
			VehicleID:           vehicleUUID,
			CurrentFuelLevel:    0,
			TankCapacity:        100,
			LastOdometerReading: 0,
			TotalFuelCost:       0,
			TotalFuelAmount:     0,
			TotalDistance:       0,
		}
		c.JSON(http.StatusOK, status)
		return
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, status)
}

// GetFuelStatistics retrieves fuel statistics
func (h *FuelHandler) GetFuelStatistics(c *gin.Context) {
	vehicleID := c.Query("vehicle_id")
	startDate := c.Query("start_date")
	endDate := c.Query("end_date")

	query := `
		SELECT 
			COALESCE(SUM(fuel_cost), 0) as total_cost,
			COALESCE(SUM(fuel_amount), 0) as total_amount,
			COALESCE(SUM(distance_traveled), 0) as total_distance,
			COALESCE(AVG(fuel_efficiency), 0) as average_efficiency,
			COALESCE(AVG(price_per_liter), 0) as average_price,
			COUNT(*) as refuel_count
		FROM fuel_records
		WHERE record_type = 'refuel'
	`

	args := []interface{}{}
	argPos := 1

	if vehicleID != "" {
		query += fmt.Sprintf(" AND vehicle_id = $%d", argPos)
		args = append(args, vehicleID)
		argPos++
	}

	if startDate != "" {
		query += fmt.Sprintf(" AND recorded_at >= $%d", argPos)
		args = append(args, startDate)
		argPos++
	}

	if endDate != "" {
		query += fmt.Sprintf(" AND recorded_at <= $%d", argPos)
		args = append(args, endDate)
		argPos++
	}

	var stats models.FuelStatistics
	err := h.DB.QueryRow(query, args...).Scan(
		&stats.TotalCost, &stats.TotalAmount, &stats.TotalDistance,
		&stats.AverageEfficiency, &stats.AveragePricePerLiter, &stats.RefuelCount,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// DeleteFuelRecord deletes a fuel record
func (h *FuelHandler) DeleteFuelRecord(c *gin.Context) {
	recordID := c.Param("id")
	recordUUID, err := uuid.Parse(recordID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid record ID"})
		return
	}

	// Get record details before deleting
	var vehicleID uuid.UUID
	var fuelAmount, fuelCost float64
	err = h.DB.QueryRow(`
		SELECT vehicle_id, fuel_amount, fuel_cost 
		FROM fuel_records 
		WHERE id = $1 AND record_type = 'refuel'
	`, recordUUID).Scan(&vehicleID, &fuelAmount, &fuelCost)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Record not found"})
		return
	}

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Delete record
	_, err = tx.Exec("DELETE FROM fuel_records WHERE id = $1", recordUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete record"})
		return
	}

	// Update vehicle fuel status
	_, err = tx.Exec(`
		UPDATE vehicle_fuel_status SET
			current_fuel_level = GREATEST(current_fuel_level - $1, 0),
			total_fuel_cost = GREATEST(total_fuel_cost - $2, 0),
			total_fuel_amount = GREATEST(total_fuel_amount - $1, 0),
			updated_at = CURRENT_TIMESTAMP
		WHERE vehicle_id = $3
	`, fuelAmount, fuelCost, vehicleID)

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Record deleted successfully"})
}
