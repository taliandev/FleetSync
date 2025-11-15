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
		SELECT t.id, t.trip_code, t.vehicle_id, t.driver_id, t.manager_id,
		       t.origin_warehouse_id, t.destination_warehouse_id, t.status,
		       t.scheduled_start_time, t.actual_start_time, t.scheduled_end_time, t.actual_end_time,
		       t.estimated_distance, t.actual_distance, t.estimated_duration, t.actual_duration,
		       t.notes, t.created_at, t.updated_at
		FROM trips t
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

	trips := []models.Trip{}
	for rows.Next() {
		var trip models.Trip
		err := rows.Scan(
			&trip.ID, &trip.TripCode, &trip.VehicleID, &trip.DriverID, &trip.ManagerID,
			&trip.OriginWarehouseID, &trip.DestinationWarehouseID, &trip.Status,
			&trip.ScheduledStartTime, &trip.ActualStartTime, &trip.ScheduledEndTime, &trip.ActualEndTime,
			&trip.EstimatedDistance, &trip.ActualDistance, &trip.EstimatedDuration, &trip.ActualDuration,
			&trip.Notes, &trip.CreatedAt, &trip.UpdatedAt,
		)
		if err != nil {
			continue
		}
		trips = append(trips, trip)
	}

	c.JSON(http.StatusOK, trips)
}

// GetTrip retrieves a single trip by ID
func (h *TripHandler) GetTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	var trip models.Trip
	query := `
		SELECT id, trip_code, vehicle_id, driver_id, manager_id,
		       origin_warehouse_id, destination_warehouse_id, status,
		       scheduled_start_time, actual_start_time, scheduled_end_time, actual_end_time,
		       estimated_distance, actual_distance, estimated_duration, actual_duration,
		       notes, created_at, updated_at
		FROM trips
		WHERE id = $1
	`
	err = h.DB.QueryRow(query, tripUUID).Scan(
		&trip.ID, &trip.TripCode, &trip.VehicleID, &trip.DriverID, &trip.ManagerID,
		&trip.OriginWarehouseID, &trip.DestinationWarehouseID, &trip.Status,
		&trip.ScheduledStartTime, &trip.ActualStartTime, &trip.ScheduledEndTime, &trip.ActualEndTime,
		&trip.EstimatedDistance, &trip.ActualDistance, &trip.EstimatedDuration, &trip.ActualDuration,
		&trip.Notes, &trip.CreatedAt, &trip.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, trip)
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
		                  origin_warehouse_id, destination_warehouse_id, status,
		                  scheduled_start_time, scheduled_end_time, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, trip_code, created_at
	`

	var createdID uuid.UUID
	var createdCode string
	var createdAt time.Time
	err := h.DB.QueryRow(query,
		tripID, tripCode, req.VehicleID, req.DriverID, managerID,
		req.OriginWarehouseID, req.DestinationWarehouseID, "assigned",
		req.ScheduledStartTime, req.ScheduledEndTime, req.Notes,
	).Scan(&createdID, &createdCode, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create trip"})
		return
	}

	// Update vehicle status
	_, _ = h.DB.Exec("UPDATE vehicles SET status = 'in_use', current_driver_id = $1 WHERE id = $2",
		req.DriverID, req.VehicleID)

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
	case "in_progress", "assigned":
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'in_use' WHERE id = $1", vehicleID)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Trip status updated"})
}
