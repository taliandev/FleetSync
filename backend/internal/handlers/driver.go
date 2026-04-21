package handlers

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type DriverHandler struct {
	DB           *sql.DB
	UsageService *services.UsageService
}

// GetDrivers retrieves all drivers with optional filters
func (h *DriverHandler) GetDrivers(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	status := c.Query("status")
	licenseType := c.Query("license_type")

	query := `
		SELECT d.id, d.user_id, d.full_name, d.phone, d.license_number, d.license_type, 
		       d.status, d.date_of_birth, d.address, d.emergency_contact, 
		       d.hire_date, d.created_at, d.updated_at, d.company_id,
		       vd.vehicle_id, vd.role, v.license_plate, v.vehicle_type,
		       u.email, u.avatar_url
		FROM drivers d
		LEFT JOIN vehicle_drivers vd ON d.id = vd.driver_id
		LEFT JOIN vehicles v ON vd.vehicle_id = v.id
		LEFT JOIN users u ON d.user_id = u.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND d.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND d.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if licenseType != "" {
		query += fmt.Sprintf(" AND d.license_type = $%d", argPos)
		args = append(args, licenseType)
		argPos++
	}

	query += " ORDER BY d.created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	drivers := []models.DriverWithVehicle{}
	for rows.Next() {
		var driver models.DriverWithVehicle
		var companyID *uuid.UUID
		err := rows.Scan(
			&driver.ID, &driver.UserID, &driver.FullName, &driver.Phone, &driver.LicenseNumber,
			&driver.LicenseType, &driver.Status, &driver.DateOfBirth, &driver.Address,
			&driver.EmergencyContact, &driver.HireDate, &driver.CreatedAt, &driver.UpdatedAt, &companyID,
			&driver.VehicleID, &driver.VehicleRole, &driver.LicensePlate, &driver.VehicleType,
			&driver.UserEmail, &driver.AvatarURL,
		)
		if err != nil {
			continue
		}
		driver.HasAccount = driver.UserID != nil
		drivers = append(drivers, driver)
	}

	c.JSON(http.StatusOK, drivers)
}

// GetDriver retrieves a single driver by ID
func (h *DriverHandler) GetDriver(c *gin.Context) {
	driverID := c.Param("id")
	driverUUID, err := uuid.Parse(driverID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver ID"})
		return
	}

	query := `
		SELECT d.id, d.user_id, d.full_name, d.phone, d.license_number, d.license_type, 
		       d.status, d.date_of_birth, d.address, d.emergency_contact, 
		       d.hire_date, d.created_at, d.updated_at,
		       vd.vehicle_id, vd.role, v.license_plate, v.vehicle_type,
		       u.email
		FROM drivers d
		LEFT JOIN vehicle_drivers vd ON d.id = vd.driver_id
		LEFT JOIN vehicles v ON vd.vehicle_id = v.id
		LEFT JOIN users u ON d.user_id = u.id
		WHERE d.id = $1
	`

	var driver models.DriverWithVehicle
	err = h.DB.QueryRow(query, driverUUID).Scan(
		&driver.ID, &driver.UserID, &driver.FullName, &driver.Phone, &driver.LicenseNumber,
		&driver.LicenseType, &driver.Status, &driver.DateOfBirth, &driver.Address,
		&driver.EmergencyContact, &driver.HireDate, &driver.CreatedAt, &driver.UpdatedAt,
		&driver.VehicleID, &driver.VehicleRole, &driver.LicensePlate, &driver.VehicleType,
		&driver.UserEmail,
	)

	driver.HasAccount = driver.UserID != nil

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Driver not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, driver)
}

// CreateDriver creates a new driver
func (h *DriverHandler) CreateDriver(c *gin.Context) {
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

	var req models.CreateDriverRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Parse optional dates
	var dob *time.Time
	if req.DateOfBirth != nil && *req.DateOfBirth != "" {
		parsed, err := time.Parse("2006-01-02", *req.DateOfBirth)
		if err == nil {
			dob = &parsed
		}
	}

	var hireDate time.Time
	if req.HireDate != nil && *req.HireDate != "" {
		parsed, err := time.Parse("2006-01-02", *req.HireDate)
		if err == nil {
			hireDate = parsed
		} else {
			hireDate = time.Now()
		}
	} else {
		hireDate = time.Now()
	}

	// Create user account if email and password provided
	var userID *uuid.UUID
	if req.Email != nil && *req.Email != "" && req.Password != nil && *req.Password != "" {
		// Hash password
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(*req.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
			return
		}

		// Create user
		var newUserID uuid.UUID
		userQuery := `
			INSERT INTO users (email, password_hash, full_name, phone, role, status)
			VALUES ($1, $2, $3, $4, 'driver', 'active')
			RETURNING id
		`
		err = h.DB.QueryRow(userQuery, *req.Email, string(hashedPassword), req.FullName, req.Phone).Scan(&newUserID)
		if err != nil {
			if strings.Contains(err.Error(), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user account"})
			return
		}
		userID = &newUserID
	}

	query := `
		INSERT INTO drivers (user_id, full_name, phone, license_number, license_type, date_of_birth, address, emergency_contact, hire_date, company_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, user_id, full_name, phone, license_number, license_type, status, date_of_birth, address, emergency_contact, hire_date, created_at
	`

	var driver models.Driver
	err := h.DB.QueryRow(query, userID, req.FullName, req.Phone, req.LicenseNumber, req.LicenseType,
		dob, req.Address, req.EmergencyContact, hireDate, *userCompanyID).Scan(
		&driver.ID, &driver.UserID, &driver.FullName, &driver.Phone, &driver.LicenseNumber,
		&driver.LicenseType, &driver.Status, &driver.DateOfBirth, &driver.Address,
		&driver.EmergencyContact, &driver.HireDate, &driver.CreatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Phone or license number already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create driver"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil {
		go func() {
			if err := h.UsageService.IncrementDriverCount(*userCompanyID); err != nil {
				log.Printf("Failed to increment driver count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusCreated, driver)
}

// UpdateDriver updates driver information
func (h *DriverHandler) UpdateDriver(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	driverID := c.Param("id")
	driverUUID, err := uuid.Parse(driverID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver ID"})
		return
	}

	var req models.UpdateDriverRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.FullName != nil {
		updates = append(updates, fmt.Sprintf("full_name = $%d", argPos))
		args = append(args, *req.FullName)
		argPos++
	}

	if req.Phone != nil {
		updates = append(updates, fmt.Sprintf("phone = $%d", argPos))
		args = append(args, *req.Phone)
		argPos++
	}

	if req.LicenseNumber != nil {
		updates = append(updates, fmt.Sprintf("license_number = $%d", argPos))
		args = append(args, *req.LicenseNumber)
		argPos++
	}

	if req.LicenseType != nil {
		updates = append(updates, fmt.Sprintf("license_type = $%d", argPos))
		args = append(args, *req.LicenseType)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++

		// If status changed to on_leave or inactive, unassign from vehicle
		if *req.Status == "on_leave" || *req.Status == "inactive" {
			// Get vehicles this driver is assigned to
			vehicleQuery := "SELECT vehicle_id FROM vehicle_drivers WHERE driver_id = $1"
			rows, err := h.DB.Query(vehicleQuery, driverUUID)
			if err == nil {
				defer rows.Close()
				vehicleIDs := []uuid.UUID{}
				for rows.Next() {
					var vehicleID uuid.UUID
					if err := rows.Scan(&vehicleID); err == nil {
						vehicleIDs = append(vehicleIDs, vehicleID)
					}
				}

				// Remove driver from vehicles
				_, _ = h.DB.Exec("DELETE FROM vehicle_drivers WHERE driver_id = $1", driverUUID)

				// Update vehicle status to available if no drivers left
				for _, vehicleID := range vehicleIDs {
					var count int
					h.DB.QueryRow("SELECT COUNT(*) FROM vehicle_drivers WHERE vehicle_id = $1", vehicleID).Scan(&count)
					if count == 0 {
						h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
					}
				}
			}
		}
	}

	if req.Address != nil {
		updates = append(updates, fmt.Sprintf("address = $%d", argPos))
		args = append(args, *req.Address)
		argPos++
	}

	if req.EmergencyContact != nil {
		updates = append(updates, fmt.Sprintf("emergency_contact = $%d", argPos))
		args = append(args, *req.EmergencyContact)
		argPos++
	}

	if req.DateOfBirth != nil && *req.DateOfBirth != "" {
		parsed, err := time.Parse("2006-01-02", *req.DateOfBirth)
		if err == nil {
			updates = append(updates, fmt.Sprintf("date_of_birth = $%d", argPos))
			args = append(args, parsed)
			argPos++
		}
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	args = append(args, driverUUID)

	query := "UPDATE drivers SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)
	argPos++

	// Add company isolation filter
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND company_id = $%d", argPos)
		args = append(args, *userCompanyID)
	}

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update driver"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Driver not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Driver updated successfully"})
}

// DeleteDriver soft deletes a driver
func (h *DriverHandler) DeleteDriver(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	driverID := c.Param("id")
	driverUUID, err := uuid.Parse(driverID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver ID"})
		return
	}

	// Get vehicles this driver is assigned to
	vehicleQuery := "SELECT vehicle_id FROM vehicle_drivers WHERE driver_id = $1"
	rows, err := h.DB.Query(vehicleQuery, driverUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	vehicleIDs := []uuid.UUID{}
	for rows.Next() {
		var vehicleID uuid.UUID
		if err := rows.Scan(&vehicleID); err == nil {
			vehicleIDs = append(vehicleIDs, vehicleID)
		}
	}

	// Remove driver from vehicles
	_, err = h.DB.Exec("DELETE FROM vehicle_drivers WHERE driver_id = $1", driverUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unassign driver"})
		return
	}

	// Update vehicle status to available if no drivers left
	for _, vehicleID := range vehicleIDs {
		var count int
		h.DB.QueryRow("SELECT COUNT(*) FROM vehicle_drivers WHERE vehicle_id = $1", vehicleID).Scan(&count)
		if count == 0 {
			h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleID)
		}
	}

	// Soft delete driver with company isolation
	query := "UPDATE drivers SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	args := []interface{}{driverUUID}
	
	if userCompanyID != nil {
		query += " AND company_id = $2"
		args = append(args, *userCompanyID)
	}
	
	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete driver"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Driver not found"})
		return
	}

	// Update usage tracking (non-blocking)
	if h.UsageService != nil && userCompanyID != nil {
		go func() {
			if err := h.UsageService.DecrementDriverCount(*userCompanyID); err != nil {
				log.Printf("Failed to decrement driver count: %v", err)
			}
		}()
	}

	c.JSON(http.StatusOK, gin.H{"message": "Driver deleted successfully"})
}

// AssignDriverToVehicle assigns a driver to a vehicle
func (h *DriverHandler) AssignDriverToVehicle(c *gin.Context) {
	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	var req models.AssignDriverRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate role
	if req.Role != "primary" && req.Role != "secondary" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Role must be 'primary' or 'secondary'"})
		return
	}

	// Check if driver exists and is available
	var driverStatus string
	err = h.DB.QueryRow("SELECT status FROM drivers WHERE id = $1", req.DriverID).Scan(&driverStatus)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Driver not found"})
		return
	}
	if driverStatus != "available" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Driver is not available"})
		return
	}

	// Check if vehicle exists
	var vehicleExists bool
	err = h.DB.QueryRow("SELECT EXISTS(SELECT 1 FROM vehicles WHERE id = $1)", vehicleUUID).Scan(&vehicleExists)
	if err != nil || !vehicleExists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}

	// Assign driver to vehicle
	query := `
		INSERT INTO vehicle_drivers (vehicle_id, driver_id, role)
		VALUES ($1, $2, $3)
		ON CONFLICT (vehicle_id, role) DO UPDATE SET driver_id = $2, assigned_at = CURRENT_TIMESTAMP
		RETURNING id
	`

	var assignmentID uuid.UUID
	err = h.DB.QueryRow(query, vehicleUUID, req.DriverID, req.Role).Scan(&assignmentID)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Driver already assigned to this vehicle"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to assign driver"})
		return
	}

	// Update driver status to assigned
	_, _ = h.DB.Exec("UPDATE drivers SET status = 'assigned' WHERE id = $1", req.DriverID)

	c.JSON(http.StatusOK, gin.H{"message": "Driver assigned successfully", "assignment_id": assignmentID})
}

// UnassignDriverFromVehicle removes a driver from a vehicle
func (h *DriverHandler) UnassignDriverFromVehicle(c *gin.Context) {
	vehicleID := c.Param("id")
	driverID := c.Param("driver_id")

	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	driverUUID, err := uuid.Parse(driverID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid driver ID"})
		return
	}

	// Remove assignment
	result, err := h.DB.Exec("DELETE FROM vehicle_drivers WHERE vehicle_id = $1 AND driver_id = $2", vehicleUUID, driverUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unassign driver"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assignment not found"})
		return
	}

	// Update driver status to available
	_, _ = h.DB.Exec("UPDATE drivers SET status = 'available' WHERE id = $1", driverUUID)

	// Check if vehicle has any drivers left, if not set to available
	var count int
	h.DB.QueryRow("SELECT COUNT(*) FROM vehicle_drivers WHERE vehicle_id = $1", vehicleUUID).Scan(&count)
	if count == 0 {
		h.DB.Exec("UPDATE vehicles SET status = 'available' WHERE id = $1", vehicleUUID)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Driver unassigned successfully"})
}

// GetVehicleDrivers gets all drivers assigned to a vehicle
func (h *DriverHandler) GetVehicleDrivers(c *gin.Context) {
	vehicleID := c.Param("id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vehicle ID"})
		return
	}

	query := `
		SELECT d.id, d.user_id, d.full_name, d.phone, d.license_number, d.license_type, 
		       d.status, vd.role, vd.assigned_at
		FROM drivers d
		INNER JOIN vehicle_drivers vd ON d.id = vd.driver_id
		WHERE vd.vehicle_id = $1
		ORDER BY vd.role
	`

	rows, err := h.DB.Query(query, vehicleUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	type DriverAssignment struct {
		ID            uuid.UUID  `json:"id"`
		UserID        *uuid.UUID `json:"user_id"`
		FullName      string     `json:"full_name"`
		Phone         string     `json:"phone"`
		LicenseNumber string     `json:"license_number"`
		LicenseType   string     `json:"license_type"`
		Status        string     `json:"status"`
		Role          string     `json:"role"`
		AssignedAt    time.Time  `json:"assigned_at"`
	}

	drivers := []DriverAssignment{}
	for rows.Next() {
		var driver DriverAssignment
		err := rows.Scan(&driver.ID, &driver.UserID, &driver.FullName, &driver.Phone, &driver.LicenseNumber,
			&driver.LicenseType, &driver.Status, &driver.Role, &driver.AssignedAt)
		if err != nil {
			continue
		}
		drivers = append(drivers, driver)
	}

	c.JSON(http.StatusOK, drivers)
}

// GetDriversByVehicle retrieves drivers assigned to a specific vehicle
func (h *DriverHandler) GetDriversByVehicle(c *gin.Context) {
	vehicleID := c.Param("vehicle_id")
	vehicleUUID, err := uuid.Parse(vehicleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID xe không hợp lệ"})
		return
	}

	query := `
		SELECT 
			d.id, d.user_id, d.full_name, d.phone, d.license_number, 
			d.license_type, d.status, vd.role,
			u.email
		FROM drivers d
		INNER JOIN vehicle_drivers vd ON d.id = vd.driver_id
		LEFT JOIN users u ON d.user_id = u.id
		WHERE vd.vehicle_id = $1
		ORDER BY vd.role
	`

	rows, err := h.DB.Query(query, vehicleUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn dữ liệu"})
		return
	}
	defer rows.Close()

	drivers := []map[string]interface{}{}
	for rows.Next() {
		var driverID, userID uuid.UUID
		var fullName, phone, licenseNumber, licenseType, status, role string
		var email sql.NullString

		err := rows.Scan(
			&driverID, &userID, &fullName, &phone, &licenseNumber,
			&licenseType, &status, &role, &email,
		)
		if err != nil {
			continue
		}

		driver := map[string]interface{}{
			"id":             driverID,
			"user_id":        userID,
			"full_name":      fullName,
			"phone":          phone,
			"license_number": licenseNumber,
			"license_type":   licenseType,
			"status":         status,
			"role":           role,
		}

		if email.Valid {
			driver["email"] = email.String
		}

		drivers = append(drivers, driver)
	}

	c.JSON(http.StatusOK, drivers)
}


// GetDriverStatistics retrieves statistics for a driver
func (h *DriverHandler) GetDriverStatistics(c *gin.Context) {
	// Get user ID from context (authenticated driver)
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userUUID := userID.(uuid.UUID)

	// Get time range from query params (default: all time)
	timeRange := c.DefaultQuery("range", "all") // all, month, week

	var startDate time.Time
	now := time.Now()
	
	switch timeRange {
	case "week":
		startDate = now.AddDate(0, 0, -7)
	case "month":
		startDate = now.AddDate(0, -1, 0)
	default:
		startDate = time.Time{} // All time
	}

	// Build query with optional date filter
	dateFilter := ""
	args := []interface{}{userUUID}
	if !startDate.IsZero() {
		dateFilter = " AND t.created_at >= $2"
		args = append(args, startDate)
	}

	// Get trip statistics
	var stats struct {
		TotalTrips      int     `json:"total_trips"`
		CompletedTrips  int     `json:"completed_trips"`
		InProgressTrips int     `json:"in_progress_trips"`
		TotalDistance   float64 `json:"total_distance"`
		TotalFuelUsed   float64 `json:"total_fuel_used"`
		TotalFuelCost   float64 `json:"total_fuel_cost"`
		AvgFuelEfficiency float64 `json:"avg_fuel_efficiency"`
	}

	query := `
		SELECT 
			COUNT(*) as total_trips,
			COUNT(*) FILTER (WHERE t.status = 'completed') as completed_trips,
			COUNT(*) FILTER (WHERE t.status = 'in_progress') as in_progress_trips,
			COALESCE(SUM(tfs.distance_traveled), 0) as total_distance,
			COALESCE(SUM(tfs.fuel_consumed), 0) as total_fuel_used,
			COALESCE(SUM(tfs.total_refuel_cost), 0) as total_fuel_cost,
			COALESCE(AVG(tfs.fuel_efficiency), 0) as avg_fuel_efficiency
		FROM trips t
		LEFT JOIN trip_fuel_summary tfs ON t.id = tfs.trip_id
		WHERE t.driver_id = $1` + dateFilter

	err := h.DB.QueryRow(query, args...).Scan(
		&stats.TotalTrips,
		&stats.CompletedTrips,
		&stats.InProgressTrips,
		&stats.TotalDistance,
		&stats.TotalFuelUsed,
		&stats.TotalFuelCost,
		&stats.AvgFuelEfficiency,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get statistics"})
		return
	}

	// Get recent trips
	recentQuery := `
		SELECT 
			t.id, t.trip_code, t.status, 
			COALESCE(ow.name, 'N/A') as origin,
			COALESCE(dw.name, 'N/A') as destination,
			t.actual_start_time, t.actual_end_time,
			tfs.fuel_consumed, tfs.distance_traveled, tfs.fuel_efficiency
		FROM trips t
		LEFT JOIN trip_fuel_summary tfs ON t.id = tfs.trip_id
		LEFT JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		WHERE t.driver_id = $1` + dateFilter + `
		ORDER BY t.created_at DESC
		LIMIT 5
	`

	rows, err := h.DB.Query(recentQuery, args...)
	if err != nil {
		fmt.Printf("[GetDriverStatistics] Failed to query recent trips: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to get recent trips: %v", err)})
		return
	}
	defer rows.Close()

	type RecentTrip struct {
		ID              uuid.UUID  `json:"id"`
		TripCode        string     `json:"trip_code"`
		Status          string     `json:"status"`
		Origin          string     `json:"origin"`
		Destination     string     `json:"destination"`
		StartTime       *time.Time `json:"start_time"`
		EndTime         *time.Time `json:"end_time"`
		FuelConsumed    *float64   `json:"fuel_consumed"`
		Distance        *float64   `json:"distance"`
		FuelEfficiency  *float64   `json:"fuel_efficiency"`
	}

	recentTrips := []RecentTrip{}
	for rows.Next() {
		var trip RecentTrip
		err := rows.Scan(
			&trip.ID, &trip.TripCode, &trip.Status, &trip.Origin, &trip.Destination,
			&trip.StartTime, &trip.EndTime,
			&trip.FuelConsumed, &trip.Distance, &trip.FuelEfficiency,
		)
		if err != nil {
			fmt.Printf("[GetDriverStatistics] Failed to scan trip row: %v\n", err)
			continue
		}
		recentTrips = append(recentTrips, trip)
	}
	
	// Check for errors from iterating over rows
	if err = rows.Err(); err != nil {
		fmt.Printf("[GetDriverStatistics] Error iterating rows: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Error reading trips: %v", err)})
		return
	}

	// Get fuel anomalies count
	var anomalyCount int
	anomalyQuery := `
		SELECT COUNT(*)
		FROM trip_fuel_summary tfs
		JOIN trips t ON tfs.trip_id = t.id
		WHERE t.driver_id = $1 
			AND tfs.anomaly_detected = true` + dateFilter

	err = h.DB.QueryRow(anomalyQuery, args...).Scan(&anomalyCount)
	if err != nil {
		anomalyCount = 0
	}

	response := gin.H{
		"statistics": stats,
		"recent_trips": recentTrips,
		"anomaly_count": anomalyCount,
		"time_range": timeRange,
	}

	c.JSON(http.StatusOK, response)
}
