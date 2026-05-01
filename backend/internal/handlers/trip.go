package handlers

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"time"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/Masterminds/squirrel"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type TripHandler struct {
	DB           *sql.DB
	UsageService *services.UsageService
}

// TripResponse represents the API response for a trip with nested objects
type TripResponse struct {
	ID                     uuid.UUID  `json:"id"`
	TripCode               string     `json:"trip_code"`
	VehicleID              uuid.UUID  `json:"vehicle_id"`
	DriverID               uuid.UUID  `json:"driver_id"`
	ManagerID              uuid.UUID  `json:"manager_id"`
	OriginWarehouseID      uuid.UUID  `json:"origin_warehouse_id"`
	DestinationWarehouseID uuid.UUID  `json:"destination_warehouse_id"`
	Status                 string     `json:"status"`
	ScheduledStartTime     time.Time  `json:"scheduled_start_time"`
	ActualStartTime        *time.Time `json:"actual_start_time,omitempty"`
	ScheduledEndTime       time.Time  `json:"scheduled_end_time"`
	ActualEndTime          *time.Time `json:"actual_end_time,omitempty"`
	EstimatedDistance      *float64   `json:"estimated_distance,omitempty"`
	ActualDistance         *float64   `json:"actual_distance,omitempty"`
	EstimatedDuration      *int       `json:"estimated_duration,omitempty"`
	ActualDuration         *int       `json:"actual_duration,omitempty"`
	Notes                  *string    `json:"notes,omitempty"`
	CreatedAt              time.Time  `json:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at"`
	Vehicle                *struct {
		LicensePlate string `json:"license_plate"`
		VehicleType  string `json:"vehicle_type"`
	} `json:"vehicle,omitempty"`
	Driver *struct {
		FullName string `json:"full_name"`
	} `json:"driver,omitempty"`
	OriginWarehouse *struct {
		Name string `json:"name"`
	} `json:"origin_warehouse,omitempty"`
	DestinationWarehouse *struct {
		Name string `json:"name"`
	} `json:"destination_warehouse,omitempty"`
}

// GetTrips retrieves trips with role-based access and filters
func (h *TripHandler) GetTrips(c *gin.Context) {
	userRole, _ := c.Get("user_role")
	userID, ok := c.Get("user_id")
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userIDUUID := userID.(uuid.UUID)

	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	// Query params
	status := c.Query("status")
	driverIDStr := c.Query("driver_id")

	// Build query with squirrel
	qb := squirrel.Select(`
		t.id, t.trip_code, t.vehicle_id, t.driver_id, t.manager_id,
		t.origin_warehouse_id, t.destination_warehouse_id, t.status,
		t.scheduled_start_time, t.actual_start_time, t.scheduled_end_time, t.actual_end_time,
		t.estimated_distance, t.actual_distance, t.estimated_duration, t.actual_duration,
		t.notes, t.created_at, t.updated_at,
		v.license_plate, v.vehicle_type,
		d.full_name as driver_name,
		ow.name as origin_name,
		dw.name as dest_name
	`).
		From("trips t").
		LeftJoin("vehicles v ON t.vehicle_id = v.id").
		LeftJoin("users d ON t.driver_id = d.id").
		LeftJoin("warehouses ow ON t.origin_warehouse_id = ow.id").
		LeftJoin("warehouses dw ON t.destination_warehouse_id = dw.id").
		OrderBy("t.created_at DESC").
		Limit(100)

	// Company isolation filter - direct company_id check (no JOIN needed after migration)
	if userCompanyID != nil {
		qb = qb.Where(squirrel.Eq{"t.company_id": *userCompanyID})
	}

	// Role-based filter
	switch userRole {
	case "driver":
		qb = qb.Where(squirrel.Eq{"t.driver_id": userIDUUID})
	case "manager":
		qb = qb.Where(squirrel.Eq{"t.manager_id": userIDUUID})
	}

	// Optional filters
	if status != "" {
		qb = qb.Where(squirrel.Eq{"t.status": status})
	}

	if driverIDStr != "" {
		if driverUUID, err := uuid.Parse(driverIDStr); err == nil {
			qb = qb.Where(squirrel.Eq{"t.driver_id": driverUUID})
		} else {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver_id format"})
			return
		}
	}

	// Build final SQL + args
	query, args, err := qb.PlaceholderFormat(squirrel.Dollar).ToSql()
	if err != nil {
		log.Printf("Build query error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to build query"})
		return
	}

	// Add context timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 10*time.Second)
	defer cancel()

	rows, err := h.DB.QueryContext(ctx, query, args...)
	if err != nil {
		log.Printf("Query error: %v, SQL: %s", err, query)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	var trips []TripResponse

	for rows.Next() {
		var t TripResponse
		
		// Use temporary variables for nullable fields
		var (
			vehiclePlate       *string
			vehicleType        *string
			driverName         *string
			originName         *string
			destName           *string
			actualStartTime    *time.Time
			actualEndTime      *time.Time
			estimatedDistance  *float64
			actualDistance     *float64
			estimatedDuration  *int64
			actualDuration     *int64
			notes              *string
		)

		err := rows.Scan(
			&t.ID, &t.TripCode, &t.VehicleID, &t.DriverID, &t.ManagerID,
			&t.OriginWarehouseID, &t.DestinationWarehouseID, &t.Status,
			&t.ScheduledStartTime, &actualStartTime, &t.ScheduledEndTime, &actualEndTime,
			&estimatedDistance, &actualDistance, &estimatedDuration, &actualDuration,
			&notes, &t.CreatedAt, &t.UpdatedAt,
			&vehiclePlate, &vehicleType, &driverName, &originName, &destName,
		)
		if err != nil {
			log.Printf("Scan trip error: %v", err)
			continue
		}

		// Convert nullables
		t.ActualStartTime = actualStartTime
		t.ActualEndTime = actualEndTime
		t.EstimatedDistance = estimatedDistance
		t.ActualDistance = actualDistance
		if estimatedDuration != nil {
			dur := int(*estimatedDuration)
			t.EstimatedDuration = &dur
		}
		if actualDuration != nil {
			dur := int(*actualDuration)
			t.ActualDuration = &dur
		}
		t.Notes = notes

		// Nested objects
		if vehiclePlate != nil && vehicleType != nil {
			t.Vehicle = &struct {
				LicensePlate string `json:"license_plate"`
				VehicleType  string `json:"vehicle_type"`
			}{LicensePlate: *vehiclePlate, VehicleType: *vehicleType}
		}
		if driverName != nil {
			t.Driver = &struct {
				FullName string `json:"full_name"`
			}{FullName: *driverName}
		}
		if originName != nil {
			t.OriginWarehouse = &struct{ Name string `json:"name"` }{Name: *originName}
		}
		if destName != nil {
			t.DestinationWarehouse = &struct{ Name string `json:"name"` }{Name: *destName}
		}

		trips = append(trips, t)
	}

	if err := rows.Err(); err != nil {
		log.Printf("Rows iteration error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error reading rows"})
		return
	}

	c.JSON(http.StatusOK, trips)
}

// TripDetailResponse represents detailed trip response with full warehouse info
type TripDetailResponse struct {
	ID                     uuid.UUID  `json:"id"`
	TripCode               string     `json:"trip_code"`
	VehicleID              uuid.UUID  `json:"vehicle_id"`
	DriverID               uuid.UUID  `json:"driver_id"`
	ManagerID              uuid.UUID  `json:"manager_id"`
	OriginWarehouseID      uuid.UUID  `json:"origin_warehouse_id"`
	DestinationWarehouseID uuid.UUID  `json:"destination_warehouse_id"`
	Status                 string     `json:"status"`
	ScheduledStartTime     time.Time  `json:"scheduled_start_time"`
	ActualStartTime        *time.Time `json:"actual_start_time,omitempty"`
	ScheduledEndTime       time.Time  `json:"scheduled_end_time"`
	ActualEndTime          *time.Time `json:"actual_end_time,omitempty"`
	EstimatedDistance      *float64   `json:"estimated_distance,omitempty"`
	ActualDistance         *float64   `json:"actual_distance,omitempty"`
	EstimatedDuration      *int       `json:"estimated_duration,omitempty"`
	ActualDuration         *int       `json:"actual_duration,omitempty"`
	Notes                  *string    `json:"notes,omitempty"`
	CreatedAt              time.Time  `json:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at"`
	Vehicle                *struct {
		LicensePlate string `json:"license_plate"`
		VehicleType  string `json:"vehicle_type"`
	} `json:"vehicle,omitempty"`
	Driver *struct {
		FullName string `json:"full_name"`
		Phone    string `json:"phone"`
	} `json:"driver,omitempty"`
	OriginWarehouse *struct {
		Name      string  `json:"name"`
		Address   string  `json:"address"`
		Latitude  float64 `json:"latitude"`
		Longitude float64 `json:"longitude"`
	} `json:"origin_warehouse,omitempty"`
	DestinationWarehouse *struct {
		Name      string  `json:"name"`
		Address   string  `json:"address"`
		Latitude  float64 `json:"latitude"`
		Longitude float64 `json:"longitude"`
	} `json:"destination_warehouse,omitempty"`
}

// GetTrip retrieves a single trip by ID with related data
func (h *TripHandler) GetTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}

	// Build query with squirrel
	qb := squirrel.Select(`
		t.id, t.trip_code, t.vehicle_id, t.driver_id, t.manager_id,
		t.origin_warehouse_id, t.destination_warehouse_id, t.status,
		t.scheduled_start_time, t.actual_start_time, t.scheduled_end_time, t.actual_end_time,
		t.estimated_distance, t.actual_distance, t.estimated_duration, t.actual_duration,
		t.notes, t.created_at, t.updated_at,
		v.license_plate, v.vehicle_type,
		d.full_name as driver_name, d.phone as driver_phone,
		ow.name as origin_name, ow.address as origin_address, ow.latitude as origin_lat, ow.longitude as origin_lng,
		dw.name as dest_name, dw.address as dest_address, dw.latitude as dest_lat, dw.longitude as dest_lng
	`).
		From("trips t").
		LeftJoin("vehicles v ON t.vehicle_id = v.id").
		LeftJoin("users d ON t.driver_id = d.id").
		LeftJoin("warehouses ow ON t.origin_warehouse_id = ow.id").
		LeftJoin("warehouses dw ON t.destination_warehouse_id = dw.id").
		Where(squirrel.Eq{"t.id": tripUUID})

	query, args, err := qb.PlaceholderFormat(squirrel.Dollar).ToSql()
	if err != nil {
		log.Printf("Build query error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to build query"})
		return
	}

	// Add context timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 5*time.Second)
	defer cancel()

	var t TripDetailResponse
	
	// Declare nullable fields using pointers
	var (
		vehiclePlate       *string
		vehicleType        *string
		driverName         *string
		driverPhone        *string
		originName         *string
		originAddr         *string
		originLat          *float64
		originLng          *float64
		destName           *string
		destAddr           *string
		destLat            *float64
		destLng            *float64
		actualStartTime    *time.Time
		actualEndTime      *time.Time
		estimatedDistance  *float64
		actualDistance     *float64
		estimatedDuration  *int64
		actualDuration     *int64
		notes              *string
	)

	err = h.DB.QueryRowContext(ctx, query, args...).Scan(
		&t.ID, &t.TripCode, &t.VehicleID, &t.DriverID, &t.ManagerID,
		&t.OriginWarehouseID, &t.DestinationWarehouseID, &t.Status,
		&t.ScheduledStartTime, &actualStartTime, &t.ScheduledEndTime, &actualEndTime,
		&estimatedDistance, &actualDistance, &estimatedDuration, &actualDuration,
		&notes, &t.CreatedAt, &t.UpdatedAt,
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
		log.Printf("Query error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Convert nullables
	t.ActualStartTime = actualStartTime
	t.ActualEndTime = actualEndTime
	t.EstimatedDistance = estimatedDistance
	t.ActualDistance = actualDistance
	if estimatedDuration != nil {
		dur := int(*estimatedDuration)
		t.EstimatedDuration = &dur
	}
	if actualDuration != nil {
		dur := int(*actualDuration)
		t.ActualDuration = &dur
	}
	t.Notes = notes

	// Build nested objects
	if vehiclePlate != nil && vehicleType != nil {
		t.Vehicle = &struct {
			LicensePlate string `json:"license_plate"`
			VehicleType  string `json:"vehicle_type"`
		}{
			LicensePlate: *vehiclePlate,
			VehicleType:  *vehicleType,
		}
	}

	if driverName != nil && driverPhone != nil {
		t.Driver = &struct {
			FullName string `json:"full_name"`
			Phone    string `json:"phone"`
		}{
			FullName: *driverName,
			Phone:    *driverPhone,
		}
	}

	if originName != nil && originAddr != nil && originLat != nil && originLng != nil {
		t.OriginWarehouse = &struct {
			Name      string  `json:"name"`
			Address   string  `json:"address"`
			Latitude  float64 `json:"latitude"`
			Longitude float64 `json:"longitude"`
		}{
			Name:      *originName,
			Address:   *originAddr,
			Latitude:  *originLat,
			Longitude: *originLng,
		}
	}

	if destName != nil && destAddr != nil && destLat != nil && destLng != nil {
		t.DestinationWarehouse = &struct {
			Name      string  `json:"name"`
			Address   string  `json:"address"`
			Latitude  float64 `json:"latitude"`
			Longitude float64 `json:"longitude"`
		}{
			Name:      *destName,
			Address:   *destAddr,
			Latitude:  *destLat,
			Longitude: *destLng,
		}
	}

	c.JSON(http.StatusOK, t)
}

// CreateTrip creates a new trip (Dispatcher only)
func (h *TripHandler) CreateTrip(c *gin.Context) {
	userID, _ := c.Get("user_id")
	dispatcherID := userID.(uuid.UUID)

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

	var req models.CreateTripRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate required fields
	if req.VehicleID == uuid.Nil || req.DriverID == uuid.Nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Xe và tài xế là bắt buộc"})
		return
	}

	if req.OriginWarehouseID == uuid.Nil || req.DestinationWarehouseID == uuid.Nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kho xuất phát và kho đích là bắt buộc"})
		return
	}

	if req.OriginWarehouseID == req.DestinationWarehouseID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kho xuất phát và kho đích phải khác nhau"})
		return
	}

	// Validate cargo items if provided
	if len(req.CargoItems) > 0 {
		for i, item := range req.CargoItems {
			if item.ProductID == uuid.Nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Sản phẩm #%d không hợp lệ", i+1)})
				return
			}
			if item.Quantity <= 0 {
				c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Số lượng sản phẩm #%d phải lớn hơn 0", i+1)})
				return
			}
		}
	}

	// Validate scheduled times
	// Parse datetime-local format (YYYY-MM-DDTHH:mm) from frontend
	// Frontend sends local Vietnam time (GMT+7)
	vietnamLoc, _ := time.LoadLocation("Asia/Ho_Chi_Minh")
	
	scheduledStart, err := time.ParseInLocation("2006-01-02T15:04", req.ScheduledStartTime, vietnamLoc)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian bắt đầu không hợp lệ"})
		return
	}

	scheduledEnd, err := time.ParseInLocation("2006-01-02T15:04", req.ScheduledEndTime, vietnamLoc)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian kết thúc không hợp lệ"})
		return
	}

	if scheduledEnd.Before(scheduledStart) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian kết thúc phải sau thời gian bắt đầu"})
		return
	}

	if scheduledStart.Before(time.Now()) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian bắt đầu phải trong tương lai"})
		return
	}

	// Check vehicle exists and is available
	var vehicleStatus string
	err = h.DB.QueryRow("SELECT status FROM vehicles WHERE id = $1", req.VehicleID).Scan(&vehicleStatus)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Xe không tồn tại"})
		return
	}
	if vehicleStatus != "available" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Xe không khả dụng (trạng thái: %s)", vehicleStatus)})
		return
	}

	// Check driver exists and is available
	var driverStatus string
	err = h.DB.QueryRow("SELECT status FROM drivers WHERE user_id = $1", req.DriverID).Scan(&driverStatus)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tài xế không tồn tại"})
		return
	}
	if driverStatus != "available" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Tài xế không khả dụng (trạng thái: %s)", driverStatus)})
		return
	}

	// Check for vehicle conflicts (overlapping trips)
	var conflictCount int
	conflictQuery := `
		SELECT COUNT(*) FROM trips 
		WHERE vehicle_id = $1 
		AND status IN ('assigned', 'in_progress')
		AND (
			(scheduled_start_time <= $2 AND scheduled_end_time >= $2)
			OR (scheduled_start_time <= $3 AND scheduled_end_time >= $3)
			OR (scheduled_start_time >= $2 AND scheduled_end_time <= $3)
		)
	`
	h.DB.QueryRow(conflictQuery, req.VehicleID, scheduledStart, scheduledEnd).Scan(&conflictCount)
	if conflictCount > 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Xe đã có lịch trình trùng với thời gian này"})
		return
	}

	// Check for driver conflicts
	h.DB.QueryRow(conflictQuery, req.DriverID, scheduledStart, scheduledEnd).Scan(&conflictCount)
	if conflictCount > 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tài xế đã có lịch trình trùng với thời gian này"})
		return
	}

	// Check if driver is assigned to this vehicle
	var assignedVehicleCount int
	err = h.DB.QueryRow(`
		SELECT COUNT(*) FROM vehicle_drivers vd
		INNER JOIN drivers d ON vd.driver_id = d.id
		WHERE d.user_id = $1 AND vd.vehicle_id = $2
	`, req.DriverID, req.VehicleID).Scan(&assignedVehicleCount)
	
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra phân công tài xế"})
		return
	}
	
	if assignedVehicleCount == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tài xế chưa được phân công cho xe này"})
		return
	}

	// Generate trip code
	tripCode := fmt.Sprintf("TRIP-%d", time.Now().Unix())

	// Calculate estimated distance and duration from route if provided
	var estimatedDistance, estimatedDuration sql.NullFloat64
	routeIDPtr := req.RouteID.ToPointer()
	if routeIDPtr != nil && *routeIDPtr != uuid.Nil {
		h.DB.QueryRow(`
			SELECT distance_km, estimated_duration_minutes 
			FROM routes WHERE id = $1
		`, routeIDPtr).Scan(&estimatedDistance, &estimatedDuration)
	}

	// Start transaction for trip creation with cargo
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể bắt đầu transaction"})
		return
	}
	defer tx.Rollback()

	// Create trip with pending_acceptance status
	tripID := uuid.New()
	query := `
		INSERT INTO trips (id, trip_code, company_id, vehicle_id, driver_id, manager_id,
		                  origin_warehouse_id, destination_warehouse_id, route_id, status,
		                  scheduled_start_time, scheduled_end_time, 
		                  estimated_distance, estimated_duration, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		RETURNING id, trip_code, created_at
	`

	var createdID uuid.UUID
	var createdCode string
	var createdAt time.Time
	err = tx.QueryRow(query,
		tripID, tripCode, *userCompanyID, req.VehicleID, req.DriverID, dispatcherID,
		req.OriginWarehouseID, req.DestinationWarehouseID, routeIDPtr, "pending_acceptance",
		scheduledStart, scheduledEnd, estimatedDistance, estimatedDuration, req.Notes,
	).Scan(&createdID, &createdCode, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Không thể tạo chuyến đi: %v", err)})
		return
	}

	// Process cargo items if provided
	totalWeight := 0.0
	totalVolume := 0.0
	cargoCount := 0
	
	if len(req.CargoItems) > 0 {
		for _, item := range req.CargoItems {
			// Check inventory availability
			var availableQty, reservedQty int
			var productName, productUnit string
			var productWeight, productVolume sql.NullFloat64
			
			err = tx.QueryRow(`
				SELECT 
					i.quantity, i.reserved_quantity,
					p.name, p.unit, p.weight_per_unit, p.volume_per_unit
				FROM inventory_items i
				INNER JOIN products p ON i.product_id = p.id
				WHERE i.warehouse_id = $1 AND i.product_id = $2
			`, req.OriginWarehouseID, item.ProductID).Scan(
				&availableQty, &reservedQty, &productName, &productUnit,
				&productWeight, &productVolume,
			)
			
			if err == sql.ErrNoRows {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Sản phẩm '%s' không có trong kho xuất phát", productName),
				})
				return
			}
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra tồn kho"})
				return
			}
			
			// Check if enough quantity available
			availableForReserve := availableQty - reservedQty
			if availableForReserve < int(item.Quantity) {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Sản phẩm '%s' không đủ số lượng (có sẵn: %d, yêu cầu: %.0f)", 
						productName, availableForReserve, item.Quantity),
				})
				return
			}
			
			// Calculate weight and volume
			itemWeight := 0.0
			itemVolume := 0.0
			if productWeight.Valid {
				itemWeight = productWeight.Float64 * item.Quantity
				totalWeight += itemWeight
			}
			if productVolume.Valid {
				itemVolume = productVolume.Float64 * item.Quantity
				totalVolume += itemVolume
			}
			
			// Create trip cargo record
			cargoID := uuid.New()
			_, err = tx.Exec(`
				INSERT INTO trip_cargo (
					id, trip_id, product_id, quantity, unit, weight, volume, status, notes, created_at, updated_at
				) VALUES ($1, $2, $3, $4, $5, $6, $7, 'planned', $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
			`, cargoID, createdID, item.ProductID, item.Quantity, productUnit,
				sql.NullFloat64{Float64: itemWeight, Valid: itemWeight > 0},
				sql.NullFloat64{Float64: itemVolume, Valid: itemVolume > 0},
				item.Notes)
			
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Không thể thêm hàng hóa vào chuyến: %v", err)})
				return
			}
			
			// Reserve inventory
			_, err = tx.Exec(`
				UPDATE inventory_items
				SET reserved_quantity = reserved_quantity + $1
				WHERE warehouse_id = $2 AND product_id = $3
			`, int(item.Quantity), req.OriginWarehouseID, item.ProductID)
			
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể đặt trước hàng hóa"})
				return
			}
			
			cargoCount++
		}
		
		// Check vehicle capacity if weight is calculated
		if totalWeight > 0 {
			var vehicleCapacityTons sql.NullFloat64
			tx.QueryRow("SELECT payload_capacity FROM vehicles WHERE id = $1", req.VehicleID).Scan(&vehicleCapacityTons)
			
			if vehicleCapacityTons.Valid {
				vehicleCapacityKg := vehicleCapacityTons.Float64 * 1000 // Convert tons to kg
				if totalWeight > vehicleCapacityKg {
					tx.Rollback()
					c.JSON(http.StatusBadRequest, gin.H{
						"error": fmt.Sprintf("Tổng trọng lượng (%.0f kg / %.2f tấn) vượt quá tải trọng xe (%.2f tấn)", 
							totalWeight, totalWeight/1000, vehicleCapacityTons.Float64),
					})
					return
				}
			}
		}
	}

	// Update vehicle status to in_use
	_, err = tx.Exec("UPDATE vehicles SET status = 'in_use' WHERE id = $1", req.VehicleID)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Không thể cập nhật trạng thái xe: %v", err)})
		return
	}

	// Update driver status to assigned
	_, err = tx.Exec("UPDATE drivers SET status = 'assigned' WHERE user_id = $1", req.DriverID)
	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Không thể cập nhật trạng thái tài xế: %v", err)})
		return
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể hoàn tất tạo chuyến"})
		return
	}

	// Send notification to driver for acceptance
	_ = CreateNotification(h.DB, req.DriverID, "trip_pending_acceptance",
		"Chuyến mới cần xác nhận",
		fmt.Sprintf("Bạn có chuyến %s với %d mặt hàng. Vui lòng xác nhận chấp nhận hoặc từ chối. Thời gian xuất phát: %s", 
			createdCode, cargoCount, scheduledStart.Format("15:04 02/01/2006")),
		map[string]interface{}{
			"trip_id":   createdID.String(),
			"trip_code": createdCode,
			"action_required": true,
		})

	response := gin.H{
		"id":         createdID,
		"trip_code":  createdCode,
		"created_at": createdAt,
		"message":    "Tạo chuyến đi thành công",
	}
	
	if cargoCount > 0 {
		response["cargo_count"] = cargoCount
		response["total_weight"] = totalWeight
		response["total_volume"] = totalVolume
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil {
		go func() {
			if err := h.UsageService.IncrementTripCount(*userCompanyID); err != nil {
				log.Printf("Failed to increment trip count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusCreated, response)
}

// UpdateTripStatus updates trip status with validation
func (h *TripHandler) UpdateTripStatus(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	var req models.UpdateTripStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get current trip data
	var currentStatus string
	var vehicleID, driverID, originWarehouseID, destWarehouseID uuid.UUID
	var tripCode string
	err = h.DB.QueryRow(`
		SELECT status, vehicle_id, driver_id, trip_code, origin_warehouse_id, destination_warehouse_id
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&currentStatus, &vehicleID, &driverID, &tripCode, &originWarehouseID, &destWarehouseID)
	
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Validate status transitions
	validTransitions := map[string][]string{
		"assigned":    {"in_progress", "cancelled"},
		"in_progress": {"completed", "cancelled"},
		"completed":   {},
		"cancelled":   {},
	}

	allowedStatuses, exists := validTransitions[currentStatus]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Trạng thái hiện tại không hợp lệ"})
		return
	}

	isValidTransition := false
	for _, allowed := range allowedStatuses {
		if req.Status == allowed {
			isValidTransition = true
			break
		}
	}

	if !isValidTransition {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Không thể chuyển từ trạng thái '%s' sang '%s'", currentStatus, req.Status),
		})
		return
	}

	userRole, _ := c.Get("user_role")
	userID, _ := c.Get("user_id")
	now := time.Now()

	// Check permissions
	if userRole == "driver" {
		// Driver can only start and complete their own trips
		if userID.(uuid.UUID) != driverID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Bạn không có quyền cập nhật chuyến này"})
			return
		}
		if req.Status != "in_progress" && req.Status != "completed" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Tài xế chỉ có thể bắt đầu hoặc hoàn thành chuyến"})
			return
		}
	}

	// Build update query
	query := "UPDATE trips SET status = $1, updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{req.Status}
	argPos := 2

	// Update timestamps based on status
	if req.Status == "in_progress" {
		query += fmt.Sprintf(", actual_start_time = $%d", argPos)
		args = append(args, now)
		argPos++
	} else if req.Status == "completed" {
		query += fmt.Sprintf(", actual_end_time = $%d", argPos)
		args = append(args, now)
		argPos++
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, tripUUID)

	// Execute update
	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật trạng thái"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}

	// Update related entities based on new status
	switch req.Status {
	case "in_progress":
		// Keep vehicle and driver as in_use/assigned
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'in_use' WHERE id = $1", vehicleID)
		_, _ = h.DB.Exec("UPDATE drivers SET status = 'assigned' WHERE user_id = $1", driverID)
		
		// Notify dispatcher
		var dispatcherID uuid.UUID
		if h.DB.QueryRow("SELECT manager_id FROM trips WHERE id = $1", tripUUID).Scan(&dispatcherID) == nil {
			_ = CreateNotification(h.DB, dispatcherID, "trip",
				"Chuyến đi đã bắt đầu",
				fmt.Sprintf("Chuyến %s đã bắt đầu lúc %s", tripCode, now.Format("15:04 02/01/2006")),
				map[string]interface{}{"trip_id": tripUUID.String()})
		}

	case "completed":
		// Free up vehicle and driver
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		_, _ = h.DB.Exec("UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)
		
		// AUTO STOCK MOVEMENT - Process cargo delivery
		if err := processCargoDelivery(h.DB, tripUUID, originWarehouseID, destWarehouseID, userID.(uuid.UUID)); err != nil {
			log.Printf("[UpdateTripStatus] WARNING: Failed to transfer inventory: %v", err)
		}
		
		// Notify dispatcher
		var dispatcherID uuid.UUID
		if h.DB.QueryRow("SELECT manager_id FROM trips WHERE id = $1", tripUUID).Scan(&dispatcherID) == nil {
			_ = CreateNotification(h.DB, dispatcherID, "trip",
				"Chuyến đi hoàn thành",
				fmt.Sprintf("Chuyến %s đã hoàn thành lúc %s", tripCode, now.Format("15:04 02/01/2006")),
				map[string]interface{}{"trip_id": tripUUID.String()})
		}

	case "cancelled":
		// Free up vehicle and driver
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		_, _ = h.DB.Exec("UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)
		
		// Unreserve cargo inventory
		h.unreserveTripCargo(tripUUID, originWarehouseID)
		
		// Notify both driver and manager
		_ = CreateNotification(h.DB, driverID, "trip",
			"Chuyến đi bị hủy",
			fmt.Sprintf("Chuyến %s đã bị hủy", tripCode),
			map[string]interface{}{"trip_id": tripUUID.String()})
		
		var dispatcherID uuid.UUID
		if h.DB.QueryRow("SELECT manager_id FROM trips WHERE id = $1", tripUUID).Scan(&dispatcherID) == nil {
			_ = CreateNotification(h.DB, dispatcherID, "trip",
				"Chuyến đi bị hủy",
				fmt.Sprintf("Chuyến %s đã bị hủy", tripCode),
				map[string]interface{}{"trip_id": tripUUID.String()})
		}
	}

	statusLabels := map[string]string{
		"assigned":    "Đã gán",
		"in_progress": "Đang thực hiện",
		"completed":   "Hoàn thành",
		"cancelled":   "Đã hủy",
	}

	c.JSON(http.StatusOK, gin.H{
		"message": fmt.Sprintf("Đã cập nhật trạng thái thành '%s'", statusLabels[req.Status]),
		"status":  req.Status,
	})
}

// UpdateTrip updates trip details (Manager/Admin only)
func (h *TripHandler) UpdateTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	// Check if trip exists and get current status
	var currentStatus string
	err = h.DB.QueryRow("SELECT status FROM trips WHERE id = $1", tripUUID).Scan(&currentStatus)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Only allow updates for pending or assigned trips
	if currentStatus != "assigned" && currentStatus != "pending" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Chỉ có thể chỉnh sửa chuyến ở trạng thái 'Chờ xử lý' hoặc 'Đã gán'"})
		return
	}

	var req models.UpdateTripRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate scheduled times if provided
	if req.ScheduledStartTime != "" && req.ScheduledEndTime != "" {
		// Parse datetime-local format from frontend (Vietnam timezone)
		vietnamLoc, _ := time.LoadLocation("Asia/Ho_Chi_Minh")
		
		scheduledStart, err := time.ParseInLocation("2006-01-02T15:04", req.ScheduledStartTime, vietnamLoc)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian bắt đầu không hợp lệ"})
			return
		}

		scheduledEnd, err := time.ParseInLocation("2006-01-02T15:04", req.ScheduledEndTime, vietnamLoc)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian kết thúc không hợp lệ"})
			return
		}

		if scheduledEnd.Before(scheduledStart) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Thời gian kết thúc phải sau thời gian bắt đầu"})
			return
		}
	}

	// Build update query dynamically
	query := "UPDATE trips SET updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{}
	argPos := 1

	if req.VehicleID != nil && *req.VehicleID != uuid.Nil {
		query += fmt.Sprintf(", vehicle_id = $%d", argPos)
		args = append(args, *req.VehicleID)
		argPos++
	}

	if req.DriverID != nil && *req.DriverID != uuid.Nil {
		query += fmt.Sprintf(", driver_id = $%d", argPos)
		args = append(args, *req.DriverID)
		argPos++
	}

	if req.OriginWarehouseID != nil && *req.OriginWarehouseID != uuid.Nil {
		query += fmt.Sprintf(", origin_warehouse_id = $%d", argPos)
		args = append(args, *req.OriginWarehouseID)
		argPos++
	}

	if req.DestinationWarehouseID != nil && *req.DestinationWarehouseID != uuid.Nil {
		query += fmt.Sprintf(", destination_warehouse_id = $%d", argPos)
		args = append(args, *req.DestinationWarehouseID)
		argPos++
	}

	if req.RouteID != nil {
		query += fmt.Sprintf(", route_id = $%d", argPos)
		args = append(args, *req.RouteID)
		argPos++
	}

	if req.ScheduledStartTime != "" {
		query += fmt.Sprintf(", scheduled_start_time = $%d", argPos)
		args = append(args, req.ScheduledStartTime)
		argPos++
	}

	if req.ScheduledEndTime != "" {
		query += fmt.Sprintf(", scheduled_end_time = $%d", argPos)
		args = append(args, req.ScheduledEndTime)
		argPos++
	}

	if req.Notes != nil {
		query += fmt.Sprintf(", notes = $%d", argPos)
		args = append(args, *req.Notes)
		argPos++
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, tripUUID)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật chuyến đi"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Cập nhật chuyến đi thành công"})
}

// DeleteTrip deletes a trip (Manager/Admin only)
func (h *TripHandler) DeleteTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	// Check if trip exists and get status
	var status string
	var vehicleID, driverID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT status, vehicle_id, driver_id 
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&status, &vehicleID, &driverID)
	
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Only allow deletion of pending or cancelled trips
	if status != "pending" && status != "cancelled" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Chỉ có thể xóa chuyến ở trạng thái 'Chờ xử lý' hoặc 'Đã hủy'"})
		return
	}

	// Get origin warehouse for unreserving
	var originWarehouseID uuid.UUID
	h.DB.QueryRow("SELECT origin_warehouse_id FROM trips WHERE id = $1", tripUUID).Scan(&originWarehouseID)

	// Unreserve cargo inventory if trip was assigned
	if status == "assigned" {
		h.unreserveTripCargo(tripUUID, originWarehouseID)
	}

	// Delete the trip (cascade will delete trip_cargo)
	result, err := h.DB.Exec("DELETE FROM trips WHERE id = $1", tripUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể xóa chuyến đi"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}

	// Free up resources if needed
	if status == "assigned" {
		_, _ = h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		_, _ = h.DB.Exec("UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Xóa chuyến đi thành công"})
}


// unreserveTripCargo handles inventory when trip is cancelled
func (h *TripHandler) unreserveTripCargo(tripID, warehouseID uuid.UUID) error {
	fmt.Printf("[unreserveTripCargo] Handling cancelled trip: %s\n", tripID)
	
	// Get all cargo items for this trip
	rows, err := h.DB.Query(`
		SELECT product_id, quantity, status
		FROM trip_cargo
		WHERE trip_id = $1 AND status != 'cancelled'
	`, tripID)
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var productID uuid.UUID
		var quantity float64
		var status string

		if err := rows.Scan(&productID, &quantity, &status); err != nil {
			continue
		}

		// If cargo was loaded (POD created), need to return to inventory
		if status == "loaded" || status == "in_transit" {
			fmt.Printf("[unreserveTripCargo] Cargo was loaded, returning to inventory: product=%s, qty=%.0f\n", productID, quantity)
			
			_, err = h.DB.Exec(`
				UPDATE inventory_items
				SET quantity = quantity + $1,
				    updated_at = CURRENT_TIMESTAMP
				WHERE warehouse_id = $2 AND product_id = $3
			`, int(quantity), warehouseID, productID)
			if err != nil {
				fmt.Printf("[unreserveTripCargo] ERROR: Failed to return inventory: %v\n", err)
			}

			// Log stock movement IN (return to warehouse)
			_, err = h.DB.Exec(`
				INSERT INTO stock_movements (
					id, warehouse_id, product_id, movement_type, quantity,
					trip_id, reference_number, reason, created_by
				) VALUES ($1, $2, $3, 'in', $4, $5, $6, $7, $8)
			`, uuid.New(), warehouseID, productID, int(quantity),
				tripID, fmt.Sprintf("TRIP-CANCEL-%s", tripID.String()[:8]),
				"Trip cancelled - cargo returned to warehouse", uuid.Nil)
		}
		// If status is 'planned', no inventory action needed (wasn't loaded yet)
	}

	// Update cargo status to cancelled
	_, err = h.DB.Exec(`
		UPDATE trip_cargo
		SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
		WHERE trip_id = $1 AND status != 'cancelled'
	`, tripID)

	fmt.Printf("[unreserveTripCargo] ✓ Cargo status updated to cancelled\n")
	return err
}

// processCargoDelivery is now a standalone function in fuel_trip.go
// It can be called from both TripHandler and FuelHandler
// See: backend/internal/handlers/fuel_trip.go


// AcceptTrip allows driver to accept a pending trip
func (h *TripHandler) AcceptTrip(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	userRole, _ := c.Get("user_role")
	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	fmt.Printf("[AcceptTrip] User: %s, Role: %s, Trip: %s\n", userUUID, userRole, tripUUID)

	// Only driver can accept
	if userRole != "driver" {
		c.JSON(http.StatusForbidden, gin.H{"error": fmt.Sprintf("Chỉ tài xế mới có thể chấp nhận chuyến (role hiện tại: %s)", userRole)})
		return
	}

	// Get trip info
	var currentStatus string
	var driverID, dispatcherID uuid.UUID
	var tripCode string
	err = h.DB.QueryRow(`
		SELECT status, driver_id, manager_id, trip_code
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&currentStatus, &driverID, &dispatcherID, &tripCode)
	
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Lỗi truy vấn dữ liệu: %v", err)})
		return
	}

	fmt.Printf("[AcceptTrip] Trip status: %s, Driver: %s, User: %s\n", currentStatus, driverID, userUUID)

	// Check if this driver owns the trip
	if driverID != userUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": fmt.Sprintf("Bạn không có quyền chấp nhận chuyến này (trip driver: %s, your id: %s)", driverID, userUUID)})
		return
	}

	// Check if trip is pending acceptance
	if currentStatus != "pending_acceptance" {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Chuyến đi không ở trạng thái chờ xác nhận (trạng thái hiện tại: %s)", currentStatus)})
		return
	}

	// Update trip status to assigned
	now := time.Now()
	result, err := h.DB.Exec(`
		UPDATE trips 
		SET status = 'assigned', accepted_at = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, now, tripUUID)
	
	if err != nil {
		fmt.Printf("[AcceptTrip] Update error: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Không thể cập nhật trạng thái: %v", err)})
		return
	}
	
	rowsAffected, _ := result.RowsAffected()
	fmt.Printf("[AcceptTrip] Updated %d rows\n", rowsAffected)

	// Get warehouse info for notifications
	var originWarehouseID uuid.UUID
	var originWarehouseName string
	var driverName string
	h.DB.QueryRow(`
		SELECT t.origin_warehouse_id, w.name, u.full_name
		FROM trips t
		JOIN warehouses w ON t.origin_warehouse_id = w.id
		JOIN users u ON t.driver_id = u.id
		WHERE t.id = $1
	`, tripUUID).Scan(&originWarehouseID, &originWarehouseName, &driverName)

	// Notify dispatcher
	_ = CreateNotification(h.DB, dispatcherID, "trip",
		"Tài xế đã chấp nhận chuyến",
		fmt.Sprintf("Tài xế %s đã chấp nhận chuyến %s", driverName, tripCode),
		map[string]interface{}{
			"trip_id": tripUUID.String(),
			"trip_code": tripCode,
		})

	// Get company_id for filtering
	var companyID uuid.UUID
	h.DB.QueryRow(`SELECT company_id FROM trips WHERE id = $1`, tripUUID).Scan(&companyID)

	// Notify dispatcher (same company only)
	fmt.Printf("[AcceptTrip] Querying dispatchers for company: %s\n", companyID)
	dispatcherRows, _ := h.DB.Query(`
		SELECT id, full_name FROM users WHERE role = 'dispatcher' AND company_id = $1 AND status = 'active'
	`, companyID)
	if dispatcherRows != nil {
		defer dispatcherRows.Close()
		dispatcherCount := 0
		for dispatcherRows.Next() {
			var dispatcherID uuid.UUID
			var dispatcherName string
			if dispatcherRows.Scan(&dispatcherID, &dispatcherName) == nil {
				dispatcherCount++
				fmt.Printf("[AcceptTrip] Sending notification to dispatcher: %s (%s)\n", dispatcherName, dispatcherID)
				err := CreateNotification(h.DB, dispatcherID, "trip",
					"Tài xế đã chấp nhận chuyến",
					fmt.Sprintf("Tài xế %s đã chấp nhận chuyến %s", driverName, tripCode),
					map[string]interface{}{
						"trip_id": tripUUID.String(),
						"trip_code": tripCode,
					})
				if err != nil {
					fmt.Printf("[AcceptTrip] Failed to create notification: %v\n", err)
				}
			}
		}
		fmt.Printf("[AcceptTrip] Sent notification to %d dispatchers\n", dispatcherCount)
	}

	// Notify origin warehouse managers
	whRows, _ := h.DB.Query(`
		SELECT DISTINCT u.id 
		FROM users u
		WHERE u.role IN ('warehouse_manager', 'warehouse_staff')
		AND $1 = ANY(u.warehouse_ids)
		AND u.status = 'active'
	`, originWarehouseID)
	if whRows != nil {
		defer whRows.Close()
		for whRows.Next() {
			var whManagerID uuid.UUID
			if whRows.Scan(&whManagerID) == nil {
				_ = CreateNotification(h.DB, whManagerID, "trip",
					"Tài xế sẽ đến lấy hàng",
					fmt.Sprintf("Tài xế %s đã chấp nhận chuyến %s và sẽ đến kho %s để lấy hàng", 
						driverName, tripCode, originWarehouseName),
					map[string]interface{}{
						"trip_id": tripUUID.String(),
						"trip_code": tripCode,
						"warehouse": originWarehouseName,
						"action_required": true,
					})
			}
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Đã chấp nhận chuyến đi",
		"status": "assigned",
		"accepted_at": now,
	})
}

// RequestRejection allows driver to request rejection with reason (needs manager approval)
func (h *TripHandler) RequestRejection(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	userRole, _ := c.Get("user_role")
	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	// Only driver can reject
	if userRole != "driver" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Chỉ tài xế mới có thể từ chối chuyến"})
		return
	}

	var req models.RequestRejectionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Vui lòng chọn danh mục và nhập lý do (tối thiểu 10 ký tự)"})
		return
	}

	// Get trip info
	var currentStatus string
	var driverID, dispatcherID, vehicleID uuid.UUID
	var tripCode string
	var originWarehouseID uuid.UUID
	err = h.DB.QueryRow(`
		SELECT status, driver_id, manager_id, trip_code, vehicle_id, origin_warehouse_id
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&currentStatus, &driverID, &dispatcherID, &tripCode, &vehicleID, &originWarehouseID)
	
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Check if this driver owns the trip
	if driverID != userUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Bạn không có quyền từ chối chuyến này"})
		return
	}

	// Check if trip is pending acceptance
	if currentStatus != "pending_acceptance" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Chuyến đi không ở trạng thái chờ xác nhận"})
		return
	}

	// Update trip status to pending_rejection (waiting manager approval)
	now := time.Now()
	_, err = h.DB.Exec(`
		UPDATE trips 
		SET status = 'pending_rejection', 
		    rejection_requested_at = $1, 
		    rejection_category = $2,
		    rejection_reason = $3, 
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
	`, now, req.Category, req.Reason, tripUUID)
	
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể gửi yêu cầu từ chối"})
		return
	}

	// Category labels for notification
	categoryLabels := map[string]string{
		"vehicle_issue":          "Xe hỏng",
		"personal_issue":         "Ốm/sự cố cá nhân",
		"overtime_violation":     "Quá tải, vi phạm luật thời gian lái xe",
		"restricted_area":        "Chưa được cấp phép vào địa bàn đặc biệt",
		"other":                  "Lý do khác",
	}

	// Notify dispatcher for approval
	_ = CreateNotification(h.DB, dispatcherID, "trip_rejection_request",
		"Tài xế yêu cầu từ chối chuyến",
		fmt.Sprintf("Tài xế yêu cầu từ chối chuyến %s. Danh mục: %s. Lý do: %s", 
			tripCode, categoryLabels[req.Category], req.Reason),
		map[string]interface{}{
			"trip_id":            tripUUID.String(),
			"trip_code":          tripCode,
			"rejection_category": req.Category,
			"rejection_reason":   req.Reason,
			"action_required":    true,
		})

	c.JSON(http.StatusOK, gin.H{
		"message": "Đã gửi yêu cầu từ chối. Chờ manager phê duyệt.",
		"status": "pending_rejection",
		"requested_at": now,
	})
}


// ApproveRejection allows manager to approve or deny driver's rejection request
func (h *TripHandler) ApproveRejection(c *gin.Context) {
	tripID := c.Param("id")
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID chuyến đi không hợp lệ"})
		return
	}

	userRole, _ := c.Get("user_role")
	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	// Only manager/admin can approve
	if userRole != "manager" && userRole != "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Chỉ manager mới có thể phê duyệt"})
		return
	}

	var req models.ApproveRejectionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get trip info
	var currentStatus string
	var driverID, vehicleID, originWarehouseID uuid.UUID
	var tripCode, rejectionReason string
	var rejectionCategory *string
	err = h.DB.QueryRow(`
		SELECT status, driver_id, vehicle_id, trip_code, origin_warehouse_id, rejection_reason, rejection_category
		FROM trips WHERE id = $1
	`, tripUUID).Scan(&currentStatus, &driverID, &vehicleID, &tripCode, &originWarehouseID, &rejectionReason, &rejectionCategory)
	
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy chuyến đi"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}

	// Check if trip is pending rejection
	if currentStatus != "pending_rejection" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Chuyến đi không ở trạng thái chờ phê duyệt từ chối"})
		return
	}

	now := time.Now()

	if req.Approved {
		// Manager approved rejection - reject the trip
		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể bắt đầu transaction"})
			return
		}
		defer tx.Rollback()

		// Update trip status to rejected
		_, err = tx.Exec(`
			UPDATE trips 
			SET status = 'rejected', 
			    rejected_at = $1, 
			    rejection_approved_by = $2,
			    updated_at = CURRENT_TIMESTAMP
			WHERE id = $3
		`, now, userUUID, tripUUID)
		
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật trạng thái"})
			return
		}

		// Free up vehicle and driver
		_, _ = tx.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		_, _ = tx.Exec("UPDATE drivers SET status = 'available' WHERE user_id = $1", driverID)

		// Unreserve cargo inventory
		h.unreserveTripCargo(tripUUID, originWarehouseID)

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể hoàn tất phê duyệt"})
			return
		}

		// Notify driver
		_ = CreateNotification(h.DB, driverID, "trip",
			"Yêu cầu từ chối đã được chấp thuận",
			fmt.Sprintf("Manager đã chấp thuận yêu cầu từ chối chuyến %s", tripCode),
			map[string]interface{}{
				"trip_id": tripUUID.String(),
				"trip_code": tripCode,
			})

		c.JSON(http.StatusOK, gin.H{
			"message": "Đã phê duyệt từ chối chuyến",
			"status": "rejected",
		})
	} else {
		// Manager denied rejection - back to pending_acceptance
		_, err = h.DB.Exec(`
			UPDATE trips 
			SET status = 'pending_acceptance',
			    rejection_requested_at = NULL,
			    rejection_category = NULL,
			    rejection_reason = NULL,
			    updated_at = CURRENT_TIMESTAMP
			WHERE id = $1
		`, tripUUID)
		
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể cập nhật trạng thái"})
			return
		}

		// Notify driver - must accept the trip
		notificationMsg := "Yêu cầu từ chối không được chấp thuận. Vui lòng chấp nhận chuyến đi."
		if req.Note != nil && *req.Note != "" {
			notificationMsg = fmt.Sprintf("Yêu cầu từ chối không được chấp thuận. Lý do: %s", *req.Note)
		}

		_ = CreateNotification(h.DB, driverID, "trip",
			"Yêu cầu từ chối bị từ chối",
			fmt.Sprintf("Manager không chấp thuận yêu cầu từ chối chuyến %s. %s", tripCode, notificationMsg),
			map[string]interface{}{
				"trip_id": tripUUID.String(),
				"trip_code": tripCode,
				"action_required": true,
			})

		c.JSON(http.StatusOK, gin.H{
			"message": "Đã từ chối yêu cầu. Driver phải chấp nhận chuyến.",
			"status": "pending_acceptance",
		})
	}
}

// CreateTripInternal creates a trip with full validation (used by both manual and smart trip)
// This is the unified trip creation logic
func (h *TripHandler) CreateTripInternal(
	req models.CreateTripRequest,
	companyID uuid.UUID,
	scheduledStart time.Time,
	scheduledEnd time.Time,
) (*models.Trip, error) {
	
	// Validate required fields
	if req.VehicleID == uuid.Nil || req.DriverID == uuid.Nil {
		return nil, fmt.Errorf("vehicle and driver are required")
	}

	if req.OriginWarehouseID == uuid.Nil || req.DestinationWarehouseID == uuid.Nil {
		return nil, fmt.Errorf("origin and destination warehouses are required")
	}

	if req.OriginWarehouseID == req.DestinationWarehouseID {
		return nil, fmt.Errorf("origin and destination must be different")
	}

	// Validate scheduled times
	if scheduledEnd.Before(scheduledStart) {
		return nil, fmt.Errorf("scheduled end must be after scheduled start")
	}

	if scheduledStart.Before(time.Now()) {
		return nil, fmt.Errorf("scheduled start must be in the future")
	}

	// Check vehicle exists and is available
	var vehicleStatus string
	err := h.DB.QueryRow("SELECT status FROM vehicles WHERE id = $1", req.VehicleID).Scan(&vehicleStatus)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("vehicle not found")
	}
	if vehicleStatus != "available" {
		return nil, fmt.Errorf("vehicle not available (status: %s)", vehicleStatus)
	}

	// Check driver exists and is available
	var driverStatus string
	err = h.DB.QueryRow("SELECT status FROM drivers WHERE user_id = $1", req.DriverID).Scan(&driverStatus)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("driver not found")
	}
	if driverStatus != "available" {
		return nil, fmt.Errorf("driver not available (status: %s)", driverStatus)
	}

	// Check for vehicle conflicts
	var conflictCount int
	conflictQuery := `
		SELECT COUNT(*) FROM trips 
		WHERE vehicle_id = $1 
		AND status IN ('assigned', 'in_progress', 'scheduled', 'pending_acceptance')
		AND (
			(scheduled_start_time <= $2 AND scheduled_end_time >= $2)
			OR (scheduled_start_time <= $3 AND scheduled_end_time >= $3)
			OR (scheduled_start_time >= $2 AND scheduled_end_time <= $3)
		)
	`
	h.DB.QueryRow(conflictQuery, req.VehicleID, scheduledStart, scheduledEnd).Scan(&conflictCount)
	if conflictCount > 0 {
		return nil, fmt.Errorf("vehicle has conflicting trips at this time")
	}

	// Check for driver conflicts
	h.DB.QueryRow(conflictQuery, req.DriverID, scheduledStart, scheduledEnd).Scan(&conflictCount)
	if conflictCount > 0 {
		return nil, fmt.Errorf("driver has conflicting trips at this time")
	}

	// Check if driver is assigned to vehicle
	var assignedVehicleCount int
	err = h.DB.QueryRow(`
		SELECT COUNT(*) FROM vehicle_drivers vd
		INNER JOIN drivers d ON vd.driver_id = d.id
		WHERE d.user_id = $1 AND vd.vehicle_id = $2
	`, req.DriverID, req.VehicleID).Scan(&assignedVehicleCount)

	if err != nil {
		return nil, fmt.Errorf("failed to check driver assignment")
	}

	if assignedVehicleCount == 0 {
		return nil, fmt.Errorf("driver not assigned to this vehicle")
	}

	// Generate trip code
	tripCode := fmt.Sprintf("TRIP-%d", time.Now().Unix())

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		return nil, fmt.Errorf("failed to start transaction")
	}
	defer tx.Rollback()

	// Create trip
	tripID := uuid.New()
	query := `
		INSERT INTO trips (id, trip_code, company_id, vehicle_id, driver_id,
		                  origin_warehouse_id, destination_warehouse_id, status,
		                  scheduled_start_time, scheduled_end_time, notes, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		RETURNING id, trip_code, created_at
	`

	var createdID uuid.UUID
	var createdCode string
	var createdAt time.Time
	err = tx.QueryRow(query,
		tripID, tripCode, companyID, req.VehicleID, req.DriverID,
		req.OriginWarehouseID, req.DestinationWarehouseID, "scheduled",
		scheduledStart, scheduledEnd, req.Notes,
	).Scan(&createdID, &createdCode, &createdAt)

	if err != nil {
		return nil, fmt.Errorf("failed to create trip: %w", err)
	}

	// Create cargo items
	for _, item := range req.CargoItems {
		cargoID := uuid.New()
		_, err = tx.Exec(`
			INSERT INTO trip_cargo (
				id, trip_id, product_id, quantity, status, created_at, updated_at
			) VALUES ($1, $2, $3, $4, 'planned', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		`, cargoID, createdID, item.ProductID, item.Quantity)

		if err != nil {
			return nil, fmt.Errorf("failed to create cargo: %w", err)
		}
	}

	// Update vehicle status
	_, err = tx.Exec("UPDATE vehicles SET status = 'assigned' WHERE id = $1", req.VehicleID)
	if err != nil {
		return nil, fmt.Errorf("failed to update vehicle status: %w", err)
	}

	// Update driver status
	_, err = tx.Exec("UPDATE drivers SET status = 'assigned' WHERE user_id = $1", req.DriverID)
	if err != nil {
		return nil, fmt.Errorf("failed to update driver status: %w", err)
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		return nil, fmt.Errorf("failed to commit transaction: %w", err)
	}

	// TODO: Create notification for driver (if notification handler exists)
	// notificationHandler := NewNotificationHandler(h.DB)
	// notificationHandler.CreateNotification(...)

	// Return trip object
	trip := &models.Trip{
		ID:                     createdID,
		TripCode:               createdCode,
		VehicleID:              req.VehicleID,
		DriverID:               req.DriverID,
		OriginWarehouseID:      req.OriginWarehouseID,
		DestinationWarehouseID: req.DestinationWarehouseID,
		ScheduledStartTime:     &scheduledStart,
		ScheduledEndTime:       &scheduledEnd,
		Status:                 "scheduled",
		CreatedAt:              createdAt,
		UpdatedAt:              createdAt,
	}

	return trip, nil
}
