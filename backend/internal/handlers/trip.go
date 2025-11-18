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

type TripHandler struct {
	DB *sql.DB
}

// GetTrips retrieves trips with optional filters
func (h *TripHandler) GetTrips(c *gin.Context) {
	userRole, _ := c.Get("user_role")
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	status := c.Query("status")
	driverID := c.Query("driver_id")

	query := `
		SELECT 
			t.id, t.trip_code, t.vehicle_id, t.driver_id, t.manager_id,
			t.origin_warehouse_id, t.destination_warehouse_id, t.status,
			t.scheduled_start_time, t.actual_start_time, t.scheduled_end_time, t.actual_end_time,
			t.estimated_distance, t.actual_distance, t.estimated_duration, t.actual_duration,
			t.notes, t.created_at, t.updated_at,
			v.license_plate, v.vehicle_type,
			d.full_name as driver_name,
			ow.name as origin_name,
			dw.name as dest_name
		FROM trips t
		LEFT JOIN vehicles v ON t.vehicle_id = v.id
		LEFT JOIN users d ON t.driver_id = d.id
		LEFT JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by role
	if userRole == "driver" {
		query += fmt.Sprintf(" AND t.driver_id = $%d", argPos)
		args = append(args, userIDUUID)
		argPos++
	} else if userRole == "manager" {
		query += fmt.Sprintf(" AND t.manager_id = $%d", argPos)
		args = append(args, userIDUUID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND t.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if driverID != "" {
		driverUUID, err := uuid.Parse(driverID)
		if err == nil {
			query += fmt.Sprintf(" AND t.driver_id = $%d", argPos)
			args = append(args, driverUUID)
			argPos++
		}
	}

	query += " ORDER BY t.created_at DESC LIMIT 100"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	trips := []map[string]interface{}{}
	for rows.Next() {
		var trip models.Trip
		var vehiclePlate, vehicleType, driverName, originName, destName sql.NullString

		err := rows.Scan(
			&trip.ID, &trip.TripCode, &trip.VehicleID, &trip.DriverID, &trip.ManagerID,
			&trip.OriginWarehouseID, &trip.DestinationWarehouseID, &trip.Status,
			&trip.ScheduledStartTime, &trip.ActualStartTime, &trip.ScheduledEndTime, &trip.ActualEndTime,
			&trip.EstimatedDistance, &trip.ActualDistance, &trip.EstimatedDuration, &trip.ActualDuration,
			&trip.Notes, &trip.CreatedAt, &trip.UpdatedAt,
			&vehiclePlate, &vehicleType, &driverName, &originName, &destName,
		)
		if err != nil {
			continue
		}

		tripData := map[string]interface{}{
			"id":                       trip.ID,
			"trip_code":                trip.TripCode,
			"vehicle_id":               trip.VehicleID,
			"driver_id":                trip.DriverID,
			"manager_id":               trip.ManagerID,
			"origin_warehouse_id":      trip.OriginWarehouseID,
			"destination_warehouse_id": trip.DestinationWarehouseID,
			"status":                   trip.Status,
			"scheduled_start_time":     trip.ScheduledStartTime,
			"actual_start_time":        trip.ActualStartTime,
			"scheduled_end_time":       trip.ScheduledEndTime,
			"actual_end_time":          trip.ActualEndTime,
			"estimated_distance":       trip.EstimatedDistance,
			"actual_distance":          trip.ActualDistance,
			"estimated_duration":       trip.EstimatedDuration,
			"actual_duration":          trip.ActualDuration,
			"notes":                    trip.Notes,
			"created_at":               trip.CreatedAt,
			"updated_at":               trip.UpdatedAt,
		}

		if vehiclePlate.Valid {
			tripData["vehicle"] = map[string]interface{}{
				"license_plate": vehiclePlate.String,
				"vehicle_type":  vehicleType.String,
			}
		}

		if driverName.Valid {
			tripData["driver"] = map[string]interface{}{
				"full_name": driverName.String,
			}
		}

		if originName.Valid {
			tripData["origin_warehouse"] = map[string]interface{}{
				"name": originName.String,
			}
		}

		if destName.Valid {
			tripData["destination_warehouse"] = map[string]interface{}{
				"name": destName.String,
			}
		}

		trips = append(trips, tripData)
	}

	c.JSON(http.StatusOK, trips)
}

// GetTrip retrieves a single trip by ID with related data
func (h *TripHandler) GetTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	query := `
		SELECT 
			t.id, t.trip_code, t.vehicle_id, t.driver_id, t.manager_id,
			t.origin_warehouse_id, t.destination_warehouse_id, t.status,
			t.scheduled_start_time, t.actual_start_time, t.scheduled_end_time, t.actual_end_time,
			t.estimated_distance, t.actual_distance, t.estimated_duration, t.actual_duration,
			t.notes, t.created_at, t.updated_at,
			v.license_plate, v.vehicle_type,
			d.full_name as driver_name, d.phone as driver_phone,
			ow.name as origin_name, ow.address as origin_address, ow.latitude as origin_lat, ow.longitude as origin_lng,
			dw.name as dest_name, dw.address as dest_address, dw.latitude as dest_lat, dw.longitude as dest_lng
		FROM trips t
		LEFT JOIN vehicles v ON t.vehicle_id = v.id
		LEFT JOIN users d ON t.driver_id = d.id
		LEFT JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		WHERE t.id = $1
	`

	var trip models.Trip
	var vehiclePlate, vehicleType, driverName, driverPhone sql.NullString
	var originName, originAddr, destName, destAddr sql.NullString
	var originLat, originLng, destLat, destLng sql.NullFloat64

	err = h.DB.QueryRow(query, tripUUID).Scan(
		&trip.ID, &trip.TripCode, &trip.VehicleID, &trip.DriverID, &trip.ManagerID,
		&trip.OriginWarehouseID, &trip.DestinationWarehouseID, &trip.Status,
		&trip.ScheduledStartTime, &trip.ActualStartTime, &trip.ScheduledEndTime, &trip.ActualEndTime,
		&trip.EstimatedDistance, &trip.ActualDistance, &trip.EstimatedDuration, &trip.ActualDuration,
		&trip.Notes, &trip.CreatedAt, &trip.UpdatedAt,
		&vehiclePlate, &vehicleType,
		&driverName, &driverPhone,
		&originName, &originAddr, &originLat, &originLng,
		&destName, &destAddr, &destLat, &destLng,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Build response with nested objects
	response := map[string]interface{}{
		"id":                       trip.ID,
		"trip_code":                trip.TripCode,
		"vehicle_id":               trip.VehicleID,
		"driver_id":                trip.DriverID,
		"manager_id":               trip.ManagerID,
		"origin_warehouse_id":      trip.OriginWarehouseID,
		"destination_warehouse_id": trip.DestinationWarehouseID,
		"status":                   trip.Status,
		"scheduled_start_time":     trip.ScheduledStartTime,
		"actual_start_time":        trip.ActualStartTime,
		"scheduled_end_time":       trip.ScheduledEndTime,
		"actual_end_time":          trip.ActualEndTime,
		"estimated_distance":       trip.EstimatedDistance,
		"actual_distance":          trip.ActualDistance,
		"estimated_duration":       trip.EstimatedDuration,
		"actual_duration":          trip.ActualDuration,
		"notes":                    trip.Notes,
		"created_at":               trip.CreatedAt,
		"updated_at":               trip.UpdatedAt,
	}

	if vehiclePlate.Valid {
		response["vehicle"] = map[string]interface{}{
			"license_plate": vehiclePlate.String,
			"vehicle_type":  vehicleType.String,
		}
	}

	if driverName.Valid {
		response["driver"] = map[string]interface{}{
			"full_name": driverName.String,
			"phone":     driverPhone.String,
		}
	}

	if originName.Valid {
		response["origin_warehouse"] = map[string]interface{}{
			"name":      originName.String,
			"address":   originAddr.String,
			"latitude":  originLat.Float64,
			"longitude": originLng.Float64,
		}
	}

	if destName.Valid {
		response["destination_warehouse"] = map[string]interface{}{
			"name":      destName.String,
			"address":   destAddr.String,
			"latitude":  destLat.Float64,
			"longitude": destLng.Float64,
		}
	}

	c.JSON(http.StatusOK, response)
}

// CreateTrip creates a new trip (Manager/Admin only)
func (h *TripHandler) CreateTrip(c *gin.Context) {
	userID, _ := c.Get("user_id")
	managerID := userID.(uuid.UUID)

	var req models.CreateTripRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Generate trip code
	tripCode := fmt.Sprintf("TRIP-%d", time.Now().Unix())

	tripID := uuid.New()
	query := `
		INSERT INTO trips (id, trip_code, vehicle_id, driver_id, manager_id,
		                  origin_warehouse_id, destination_warehouse_id, route_id, status,
		                  scheduled_start_time, scheduled_end_time, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id, trip_code, created_at
	`

	var createdID uuid.UUID
	var createdCode string
	var createdAt time.Time
	err := h.DB.QueryRow(query,
		tripID, tripCode, req.VehicleID, req.DriverID, managerID,
		req.OriginWarehouseID, req.DestinationWarehouseID, req.RouteID, "assigned",
		req.ScheduledStartTime, req.ScheduledEndTime, req.Notes,
	).Scan(&createdID, &createdCode, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip"})
		return
	}

	// Update vehicle status
	_, _ = h.DB.Exec("UPDATE vehicles SET status = 'in_use', current_driver_id = $1 WHERE id = $2",
		req.DriverID, req.VehicleID)

	// Send notification to driver
	_ = CreateNotification(h.DB, req.DriverID, "trip_assigned",
		"Chuyến mới được giao",
		fmt.Sprintf("Bạn được giao chuyến %s. Vui lòng xác nhận.", createdCode),
		map[string]interface{}{
			"trip_id":   createdID.String(),
			"trip_code": createdCode,
		})

	c.JSON(http.StatusCreated, gin.H{
		"id":         createdID,
		"trip_code":  createdCode,
		"created_at": createdAt,
	})
}

// UpdateTripStatus updates trip status
func (h *TripHandler) UpdateTripStatus(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var vehicleID uuid.UUID
	if err := h.DB.QueryRow("SELECT vehicle_id FROM trips WHERE id = $1", tripUUID).Scan(&vehicleID); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to load trip"})
		return
	}

	var req models.UpdateTripStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userRole, _ := c.Get("user_role")
	now := time.Now()

	query := "UPDATE trips SET status = $1, updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{req.Status}
	argPos := 2

	// Driver can only start/end trips
	if userRole == "driver" {
		if req.Status == "in_progress" {
			query += fmt.Sprintf(", actual_start_time = $%d", argPos)
			args = append(args, now)
			argPos++
		} else if req.Status == "completed" {
			query += fmt.Sprintf(", actual_end_time = $%d", argPos)
			args = append(args, now)
			argPos++
		}
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, tripUUID)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}

	switch req.Status {
	case "completed", "cancelled":
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'available', current_driver_id = NULL WHERE id = $1", vehicleID)
		
		// Send notification to managers
		var tripCode string
		var driverID uuid.UUID
		h.DB.QueryRow("SELECT trip_code, driver_id FROM trips WHERE id = $1", tripUUID).Scan(&tripCode, &driverID)
		
		managerRows, err := h.DB.Query("SELECT id FROM users WHERE role = 'manager'")
		if err == nil {
			defer managerRows.Close()
			for managerRows.Next() {
				var managerID uuid.UUID
				if err := managerRows.Scan(&managerID); err == nil {
					notifData := map[string]interface{}{
						"trip_id": tripUUID,
					}
					title := "Chuyến đi hoàn thành"
					message := fmt.Sprintf("Chuyến %s đã hoàn thành.", tripCode)
					if req.Status == "cancelled" {
						title = "Chuyến đi bị hủy"
						message = fmt.Sprintf("Chuyến %s đã bị hủy.", tripCode)
					}
					_ = CreateNotification(h.DB, managerID, "trip", title, message, notifData)
				}
			}
		}
	case "in_progress", "assigned":
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'in_use' WHERE id = $1", vehicleID)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Trip status updated"})
}
