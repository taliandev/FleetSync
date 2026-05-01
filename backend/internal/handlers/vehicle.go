package handlers

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type VehicleHandler struct {
	DB           *sql.DB
	UsageService *services.UsageService
}

// GetVehicles retrieves all vehicles with optional warehouse filtering
func (h *VehicleHandler) GetVehicles(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	status := c.Query("status")
	warehouseID := c.Query("warehouse_id") // ⭐ NEW: Filter by current warehouse location

	// ⭐ Join with vehicle_runtime_states to get current warehouse location
	query := `
		SELECT 
			v.id, v.license_plate, v.vehicle_type, v.payload_capacity, v.status, 
			v.created_at, v.updated_at, v.company_id,
			vrs.current_warehouse_id,
			vd.driver_id
		FROM vehicles v
		LEFT JOIN vehicle_runtime_states vrs ON v.id = vrs.vehicle_id
		LEFT JOIN vehicle_drivers vd ON v.id = vd.vehicle_id AND vd.role = 'primary'
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND v.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND v.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	// ⭐ NEW: Filter by warehouse location
	if warehouseID != "" {
		warehouseUUID, err := uuid.Parse(warehouseID)
		if err == nil {
			query += fmt.Sprintf(" AND vrs.current_warehouse_id = $%d", argPos)
			args = append(args, warehouseUUID)
			argPos++
		}
	}

	query += " ORDER BY v.created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	vehicles := []models.Vehicle{}
	for rows.Next() {
		var vehicle models.Vehicle
		var companyID *uuid.UUID
		var currentWarehouseID *uuid.UUID
		var driverID *uuid.UUID
		
		err := rows.Scan(
			&vehicle.ID, &vehicle.LicensePlate, &vehicle.VehicleType,
			&vehicle.PayloadCapacity, &vehicle.Status,
			&vehicle.CreatedAt, &vehicle.UpdatedAt, &companyID,
			&currentWarehouseID, &driverID,
		)
		if err != nil {
			continue
		}
		
		// ⭐ Set driver_id if available
		vehicle.CurrentDriverID = driverID
		
		vehicles = append(vehicles, vehicle)
	}

	c.JSON(http.StatusOK, vehicles)
}

// GetVehicle retrieves a single vehicle by ID with assigned drivers
func (h *VehicleHandler) GetVehicle(c *gin.Context) {
	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	var vehicle models.Vehicle
	query := `
		SELECT id, license_plate, vehicle_type, payload_capacity, status, created_at, updated_at
		FROM vehicles
		WHERE id = $1
	`
	err = h.DB.QueryRow(query, vehicleUUID).Scan(
		&vehicle.ID, &vehicle.LicensePlate, &vehicle.VehicleType,
		&vehicle.PayloadCapacity, &vehicle.Status,
		&vehicle.CreatedAt, &vehicle.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Get assigned drivers
	driversQuery := `
		SELECT d.id, d.full_name, d.phone, d.license_number, vd.role
		FROM drivers d
		INNER JOIN vehicle_drivers vd ON d.id = vd.driver_id
		WHERE vd.vehicle_id = $1
		ORDER BY vd.role
	`
	rows, err := h.DB.Query(driversQuery, vehicleUUID)
	if err == nil {
		defer rows.Close()
		type AssignedDriver struct {
			ID            string `json:"id"`
			FullName      string `json:"full_name"`
			Phone         string `json:"phone"`
			LicenseNumber string `json:"license_number"`
			Role          string `json:"role"`
		}
		drivers := []AssignedDriver{}
		for rows.Next() {
			var driver AssignedDriver
			if err := rows.Scan(&driver.ID, &driver.FullName, &driver.Phone, &driver.LicenseNumber, &driver.Role); err == nil {
				drivers = append(drivers, driver)
			}
		}
		
		response := gin.H{
			"id":               vehicle.ID,
			"license_plate":    vehicle.LicensePlate,
			"vehicle_type":     vehicle.VehicleType,
			"payload_capacity": vehicle.PayloadCapacity,
			"status":           vehicle.Status,
			"created_at":       vehicle.CreatedAt,
			"updated_at":       vehicle.UpdatedAt,
			"drivers":          drivers,
		}
		c.JSON(http.StatusOK, response)
		return
	}

	c.JSON(http.StatusOK, vehicle)
}

// CreateVehicle creates a new vehicle (Admin only)
func (h *VehicleHandler) CreateVehicle(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	if userCompanyID == nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Company ID required"})
		return
	}

	var req models.CreateVehicleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := `
		INSERT INTO vehicles (license_plate, vehicle_type, payload_capacity, status, company_id)
		VALUES ($1, $2, $3, 'available', $4)
		RETURNING id, license_plate, vehicle_type, payload_capacity, status, created_at
	`

	var vehicle models.Vehicle
	err := h.DB.QueryRow(query, req.LicensePlate, req.VehicleType, req.PayloadCapacity, *userCompanyID).Scan(
		&vehicle.ID, &vehicle.LicensePlate, &vehicle.VehicleType,
		&vehicle.PayloadCapacity, &vehicle.Status, &vehicle.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "License plate already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create vehicle"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil {
		go func() {
			if err := h.UsageService.IncrementVehicleCount(*userCompanyID); err != nil {
				log.Printf("Failed to increment vehicle count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusCreated, vehicle)
}

// UpdateVehicle updates vehicle information (Admin only)
func (h *VehicleHandler) UpdateVehicle(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	var req models.UpdateVehicleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.VehicleType != nil {
		updates = append(updates, fmt.Sprintf("vehicle_type = $%d", argPos))
		args = append(args, *req.VehicleType)
		argPos++
	}

	if req.PayloadCapacity != nil {
		updates = append(updates, fmt.Sprintf("payload_capacity = $%d", argPos))
		args = append(args, *req.PayloadCapacity)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")

	query := "UPDATE vehicles SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, vehicleUUID)
	argPos++

	// Add company isolation filter
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND company_id = $%d", argPos)
		args = append(args, *userCompanyID)
	}

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update vehicle"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vehicle updated successfully"})
}

// DeleteVehicle deletes a vehicle (Admin only)
func (h *VehicleHandler) DeleteVehicle(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	// Soft delete by setting status to inactive with company isolation
	query := "UPDATE vehicles SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	args := []interface{}{vehicleUUID}
	
	if userCompanyID != nil {
		query += " AND company_id = $2"
		args = append(args, *userCompanyID)
	}
	
	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete vehicle"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil && userCompanyID != nil {
		go func() {
			if err := h.UsageService.DecrementVehicleCount(*userCompanyID); err != nil {
				log.Printf("Failed to decrement vehicle count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vehicle deleted successfully"})
}
