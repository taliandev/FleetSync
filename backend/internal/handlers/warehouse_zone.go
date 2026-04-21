package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type WarehouseZoneHandler struct {
	DB *sql.DB
}

type CreateWarehouseZoneRequest struct {
	ZoneName     string   `json:"zone_name" binding:"required"`
	ZoneCode     string   `json:"zone_code" binding:"required"`
	ZoneType     string   `json:"zone_type" binding:"required"`
	Capacity     *float64 `json:"capacity"`
	CurrentUsage *float64 `json:"current_usage"`
	Status       string   `json:"status"`
	Notes        *string  `json:"notes"`
}

type UpdateWarehouseZoneRequest struct {
	ZoneName     *string  `json:"zone_name"`
	ZoneType     *string  `json:"zone_type"`
	Capacity     *float64 `json:"capacity"`
	CurrentUsage *float64 `json:"current_usage"`
	Status       *string  `json:"status"`
	Notes        *string  `json:"notes"`
}

// GetWarehouseZones retrieves all zones for a warehouse
func (h *WarehouseZoneHandler) GetWarehouseZones(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	status := c.Query("status")
	zoneType := c.Query("zone_type")

	query := `
		SELECT id, warehouse_id, zone_name, zone_code, zone_type, capacity, current_usage, status, notes, created_at, updated_at
		FROM warehouse_zones
		WHERE warehouse_id = $1
	`

	args := []interface{}{warehouseUUID}
	argPos := 2

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if zoneType != "" {
		query += fmt.Sprintf(" AND zone_type = $%d", argPos)
		args = append(args, zoneType)
		argPos++
	}

	query += " ORDER BY zone_code ASC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	zones := []models.WarehouseZone{}
	for rows.Next() {
		var zone models.WarehouseZone
		err := rows.Scan(
			&zone.ID, &zone.WarehouseID, &zone.ZoneName, &zone.ZoneCode,
			&zone.ZoneType, &zone.Capacity, &zone.CurrentUsage, &zone.Status,
			&zone.Notes, &zone.CreatedAt, &zone.UpdatedAt,
		)
		if err != nil {
			continue
		}
		zones = append(zones, zone)
	}

	c.JSON(http.StatusOK, zones)
}

// GetWarehouseZone retrieves a single zone by ID
func (h *WarehouseZoneHandler) GetWarehouseZone(c *gin.Context) {
	zoneID := c.Param("id")
	zoneUUID, err := uuid.Parse(zoneID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid zone ID"})
		return
	}

	var zone models.WarehouseZone
	query := `
		SELECT id, warehouse_id, zone_name, zone_code, zone_type, capacity, current_usage, status, notes, created_at, updated_at
		FROM warehouse_zones
		WHERE id = $1
	`
	err = h.DB.QueryRow(query, zoneUUID).Scan(
		&zone.ID, &zone.WarehouseID, &zone.ZoneName, &zone.ZoneCode,
		&zone.ZoneType, &zone.Capacity, &zone.CurrentUsage, &zone.Status,
		&zone.Notes, &zone.CreatedAt, &zone.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Zone not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, zone)
}

// CreateWarehouseZone creates a new zone
func (h *WarehouseZoneHandler) CreateWarehouseZone(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	var req CreateWarehouseZoneRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set default status if not provided
	if req.Status == "" {
		req.Status = "active"
	}

	// Set default current usage if not provided
	if req.CurrentUsage == nil {
		defaultUsage := 0.0
		req.CurrentUsage = &defaultUsage
	}

	// Validate zone capacity against warehouse total capacity
	if req.Capacity != nil && *req.Capacity > 0 {
		// Get warehouse total capacity
		var warehouseTotalCapacity *float64
		err := h.DB.QueryRow(`
			SELECT total_capacity FROM warehouses WHERE id = $1
		`, warehouseUUID).Scan(&warehouseTotalCapacity)
		
		if err != nil && err != sql.ErrNoRows {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check warehouse capacity"})
			return
		}

		if warehouseTotalCapacity != nil && *warehouseTotalCapacity > 0 {
			// Get sum of existing zones capacity
			var existingZonesCapacity float64
			err = h.DB.QueryRow(`
				SELECT COALESCE(SUM(capacity), 0) 
				FROM warehouse_zones 
				WHERE warehouse_id = $1 AND status != 'inactive'
			`, warehouseUUID).Scan(&existingZonesCapacity)
			
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate zones capacity"})
				return
			}

			// Check if new zone capacity would exceed warehouse capacity
			totalZonesCapacity := existingZonesCapacity + *req.Capacity
			if totalZonesCapacity > *warehouseTotalCapacity {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf(
						"Tổng dung lượng các khu vực (%.2f m³) vượt quá dung lượng kho (%.2f m³). Còn lại: %.2f m³",
						totalZonesCapacity,
						*warehouseTotalCapacity,
						*warehouseTotalCapacity-existingZonesCapacity,
					),
				})
				return
			}
		}
	}

	query := `
		INSERT INTO warehouse_zones (warehouse_id, zone_name, zone_code, zone_type, capacity, current_usage, status, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, warehouse_id, zone_name, zone_code, zone_type, capacity, current_usage, status, notes, created_at, updated_at
	`

	var zone models.WarehouseZone
	err = h.DB.QueryRow(query,
		warehouseUUID, req.ZoneName, req.ZoneCode, req.ZoneType,
		req.Capacity, req.CurrentUsage, req.Status, req.Notes,
	).Scan(
		&zone.ID, &zone.WarehouseID, &zone.ZoneName, &zone.ZoneCode,
		&zone.ZoneType, &zone.Capacity, &zone.CurrentUsage, &zone.Status,
		&zone.Notes, &zone.CreatedAt, &zone.UpdatedAt,
	)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Zone code already exists for this warehouse"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create zone"})
		return
	}

	c.JSON(http.StatusCreated, zone)
}

// UpdateWarehouseZone updates zone information
func (h *WarehouseZoneHandler) UpdateWarehouseZone(c *gin.Context) {
	zoneID := c.Param("id")
	zoneUUID, err := uuid.Parse(zoneID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid zone ID"})
		return
	}

	var req UpdateWarehouseZoneRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate capacity if being updated
	if req.Capacity != nil && *req.Capacity > 0 {
		// Get current zone info and warehouse_id
		var currentCapacity *float64
		var warehouseID uuid.UUID
		err := h.DB.QueryRow(`
			SELECT capacity, warehouse_id FROM warehouse_zones WHERE id = $1
		`, zoneUUID).Scan(&currentCapacity, &warehouseID)
		
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Zone not found"})
			return
		}

		// Get warehouse total capacity
		var warehouseTotalCapacity *float64
		err = h.DB.QueryRow(`
			SELECT total_capacity FROM warehouses WHERE id = $1
		`, warehouseID).Scan(&warehouseTotalCapacity)
		
		if err != nil && err != sql.ErrNoRows {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check warehouse capacity"})
			return
		}

		if warehouseTotalCapacity != nil && *warehouseTotalCapacity > 0 {
			// Get sum of other zones capacity (excluding current zone)
			var otherZonesCapacity float64
			err = h.DB.QueryRow(`
				SELECT COALESCE(SUM(capacity), 0) 
				FROM warehouse_zones 
				WHERE warehouse_id = $1 AND id != $2 AND status != 'inactive'
			`, warehouseID, zoneUUID).Scan(&otherZonesCapacity)
			
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate zones capacity"})
				return
			}

			// Check if updated capacity would exceed warehouse capacity
			totalZonesCapacity := otherZonesCapacity + *req.Capacity
			if totalZonesCapacity > *warehouseTotalCapacity {
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf(
						"Tổng dung lượng các khu vực (%.2f m³) vượt quá dung lượng kho (%.2f m³). Còn lại: %.2f m³",
						totalZonesCapacity,
						*warehouseTotalCapacity,
						*warehouseTotalCapacity-otherZonesCapacity,
					),
				})
				return
			}
		}
	}

	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.ZoneName != nil {
		updates = append(updates, fmt.Sprintf("zone_name = $%d", argPos))
		args = append(args, *req.ZoneName)
		argPos++
	}

	if req.ZoneType != nil {
		updates = append(updates, fmt.Sprintf("zone_type = $%d", argPos))
		args = append(args, *req.ZoneType)
		argPos++
	}

	if req.Capacity != nil {
		updates = append(updates, fmt.Sprintf("capacity = $%d", argPos))
		args = append(args, *req.Capacity)
		argPos++
	}

	if req.CurrentUsage != nil {
		updates = append(updates, fmt.Sprintf("current_usage = $%d", argPos))
		args = append(args, *req.CurrentUsage)
		argPos++
	}

	if req.Status != nil {
		updates = append(updates, fmt.Sprintf("status = $%d", argPos))
		args = append(args, *req.Status)
		argPos++
	}

	if req.Notes != nil {
		updates = append(updates, fmt.Sprintf("notes = $%d", argPos))
		args = append(args, *req.Notes)
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	args = append(args, zoneUUID)

	query := "UPDATE warehouse_zones SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)

	// Debug logging
	fmt.Printf("Update query: %s\n", query)
	fmt.Printf("Update args: %v\n", args)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		fmt.Printf("Update error: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update zone"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Zone not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Zone updated successfully"})
}

// DeleteWarehouseZone deletes a zone
func (h *WarehouseZoneHandler) DeleteWarehouseZone(c *gin.Context) {
	zoneID := c.Param("id")
	zoneUUID, err := uuid.Parse(zoneID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid zone ID"})
		return
	}

	// Soft delete by setting status to inactive
	query := "UPDATE warehouse_zones SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
	result, err := h.DB.Exec(query, zoneUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete zone"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Zone not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Zone deleted successfully"})
}

// GetWarehouseZoneStats retrieves statistics for a zone
func (h *WarehouseZoneHandler) GetWarehouseZoneStats(c *gin.Context) {
	zoneID := c.Param("id")
	zoneUUID, err := uuid.Parse(zoneID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid zone ID"})
		return
	}

	stats := make(map[string]interface{})

	// Get zone info
	var zone models.WarehouseZone
	err = h.DB.QueryRow(`
		SELECT id, warehouse_id, zone_name, zone_code, zone_type, capacity, current_usage, status
		FROM warehouse_zones
		WHERE id = $1
	`, zoneUUID).Scan(
		&zone.ID, &zone.WarehouseID, &zone.ZoneName, &zone.ZoneCode,
		&zone.ZoneType, &zone.Capacity, &zone.CurrentUsage, &zone.Status,
	)

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Zone not found"})
		return
	}

	stats["zone"] = zone

	// Calculate utilization percentage
	if zone.Capacity != nil && *zone.Capacity > 0 && zone.CurrentUsage != nil {
		utilization := (*zone.CurrentUsage / *zone.Capacity) * 100
		stats["utilization_percentage"] = utilization
	} else {
		stats["utilization_percentage"] = 0
	}

	// Count inventory items in this zone (if location field matches zone code)
	var itemCount int
	h.DB.QueryRow(`
		SELECT COUNT(*) 
		FROM inventory_items 
		WHERE warehouse_id = $1 AND location = $2
	`, zone.WarehouseID, zone.ZoneCode).Scan(&itemCount)
	stats["item_count"] = itemCount

	c.JSON(http.StatusOK, stats)
}

// GetWarehouseAvailableCapacity returns available capacity for creating zones
func (h *WarehouseZoneHandler) GetWarehouseAvailableCapacity(c *gin.Context) {
	warehouseID := c.Param("id")
	warehouseUUID, err := uuid.Parse(warehouseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
		return
	}

	result := make(map[string]interface{})

	// Get warehouse total capacity
	var warehouseTotalCapacity *float64
	err = h.DB.QueryRow(`
		SELECT total_capacity FROM warehouses WHERE id = $1
	`, warehouseUUID).Scan(&warehouseTotalCapacity)
	
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
		return
	}

	result["total_capacity"] = warehouseTotalCapacity

	if warehouseTotalCapacity != nil && *warehouseTotalCapacity > 0 {
		// Get sum of existing zones capacity
		var usedCapacity float64
		err = h.DB.QueryRow(`
			SELECT COALESCE(SUM(capacity), 0) 
			FROM warehouse_zones 
			WHERE warehouse_id = $1 AND status != 'inactive'
		`, warehouseUUID).Scan(&usedCapacity)
		
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate zones capacity"})
			return
		}

		availableCapacity := *warehouseTotalCapacity - usedCapacity
		result["used_capacity"] = usedCapacity
		result["available_capacity"] = availableCapacity
		result["utilization_percentage"] = (usedCapacity / *warehouseTotalCapacity) * 100
	} else {
		result["used_capacity"] = 0
		result["available_capacity"] = nil
		result["utilization_percentage"] = 0
	}

	c.JSON(http.StatusOK, result)
}
