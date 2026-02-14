package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type RouteHandler struct {
	DB *sql.DB
}

// GetRoutes retrieves all routes with optional filters
func (h *RouteHandler) GetRoutes(c *gin.Context) {
	// Get company ID from context for company isolation
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}

	status := c.Query("status")
	routeType := c.Query("route_type")

	query := `
		SELECT r.id, r.route_code, r.name, r.origin_warehouse_id, r.destination_warehouse_id,
		       r.waypoints, r.polyline, r.estimated_time, r.distance, r.status, r.route_type,
		       r.base_route_id, r.notes, r.created_by, r.created_at, r.updated_at,
		       ow.name as origin_name, ow.address as origin_address,
		       dw.name as dest_name, dw.address as dest_address
		FROM routes r
		LEFT JOIN warehouses ow ON r.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON r.destination_warehouse_id = dw.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Filter by company for company isolation
	if userCompanyID != nil {
		query += fmt.Sprintf(" AND r.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	}

	if status != "" {
		query += fmt.Sprintf(" AND r.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if routeType != "" {
		query += fmt.Sprintf(" AND r.route_type = $%d", argPos)
		args = append(args, routeType)
		argPos++
	}

	query += " ORDER BY r.created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	routes := []map[string]interface{}{}
	for rows.Next() {
		var route models.Route
		var originName, originAddr, destName, destAddr sql.NullString

		err := rows.Scan(
			&route.ID, &route.RouteCode, &route.Name, &route.OriginWarehouseID, &route.DestinationWarehouseID,
			&route.Waypoints, &route.Polyline, &route.EstimatedTime, &route.Distance, &route.Status, &route.RouteType,
			&route.BaseRouteID, &route.Notes, &route.CreatedBy, &route.CreatedAt, &route.UpdatedAt,
			&originName, &originAddr, &destName, &destAddr,
		)
		if err != nil {
			continue
		}

		routeData := map[string]interface{}{
			"id":                       route.ID,
			"route_code":               route.RouteCode,
			"name":                     route.Name,
			"origin_warehouse_id":      route.OriginWarehouseID,
			"destination_warehouse_id": route.DestinationWarehouseID,
			"polyline":                 route.Polyline,
			"estimated_time":           route.EstimatedTime,
			"distance":                 route.Distance,
			"status":                   route.Status,
			"route_type":               route.RouteType,
			"base_route_id":            route.BaseRouteID,
			"notes":                    route.Notes,
			"created_at":               route.CreatedAt,
			"updated_at":               route.UpdatedAt,
		}

		// Parse waypoints JSON
		var waypoints []models.Waypoint
		if route.Waypoints != "" {
			if err := json.Unmarshal([]byte(route.Waypoints), &waypoints); err == nil {
				routeData["waypoints"] = waypoints
			}
		}

		if originName.Valid {
			routeData["origin_warehouse"] = map[string]interface{}{
				"name":    originName.String,
				"address": originAddr.String,
			}
		}

		if destName.Valid {
			routeData["destination_warehouse"] = map[string]interface{}{
				"name":    destName.String,
				"address": destAddr.String,
			}
		}

		routes = append(routes, routeData)
	}

	c.JSON(http.StatusOK, routes)
}

// GetRoute retrieves a single route by ID
func (h *RouteHandler) GetRoute(c *gin.Context) {
	routeID := c.Param("id")
	routeUUID, err := uuid.Parse(routeID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid route ID"})
		return
	}

	query := `
		SELECT r.id, r.route_code, r.name, r.origin_warehouse_id, r.destination_warehouse_id,
		       r.waypoints, r.polyline, r.estimated_time, r.distance, r.status, r.route_type,
		       r.base_route_id, r.notes, r.created_by, r.created_at, r.updated_at,
		       ow.name as origin_name, ow.address as origin_address, ow.latitude as origin_lat, ow.longitude as origin_lng,
		       dw.name as dest_name, dw.address as dest_address, dw.latitude as dest_lat, dw.longitude as dest_lng
		FROM routes r
		LEFT JOIN warehouses ow ON r.origin_warehouse_id = ow.id
		LEFT JOIN warehouses dw ON r.destination_warehouse_id = dw.id
		WHERE r.id = $1
	`

	var route models.Route
	var originName, originAddr, destName, destAddr sql.NullString
	var originLat, originLng, destLat, destLng sql.NullFloat64

	err = h.DB.QueryRow(query, routeUUID).Scan(
		&route.ID, &route.RouteCode, &route.Name, &route.OriginWarehouseID, &route.DestinationWarehouseID,
		&route.Waypoints, &route.Polyline, &route.EstimatedTime, &route.Distance, &route.Status, &route.RouteType,
		&route.BaseRouteID, &route.Notes, &route.CreatedBy, &route.CreatedAt, &route.UpdatedAt,
		&originName, &originAddr, &originLat, &originLng,
		&destName, &destAddr, &destLat, &destLng,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	response := map[string]interface{}{
		"id":                       route.ID,
		"route_code":               route.RouteCode,
		"name":                     route.Name,
		"origin_warehouse_id":      route.OriginWarehouseID,
		"destination_warehouse_id": route.DestinationWarehouseID,
		"polyline":                 route.Polyline,
		"estimated_time":           route.EstimatedTime,
		"distance":                 route.Distance,
		"status":                   route.Status,
		"route_type":               route.RouteType,
		"base_route_id":            route.BaseRouteID,
		"notes":                    route.Notes,
		"created_at":               route.CreatedAt,
		"updated_at":               route.UpdatedAt,
	}

	// Parse waypoints
	var waypoints []models.Waypoint
	if route.Waypoints != "" {
		if err := json.Unmarshal([]byte(route.Waypoints), &waypoints); err == nil {
			response["waypoints"] = waypoints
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

// CreateRoute creates a new route
func (h *RouteHandler) CreateRoute(c *gin.Context) {
	userID, _ := c.Get("user_id")
	createdBy := userID.(uuid.UUID)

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

	var req models.CreateRouteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify warehouses belong to the same company
	var originCompanyID, destCompanyID uuid.UUID
	err := h.DB.QueryRow("SELECT company_id FROM warehouses WHERE id = $1", req.OriginWarehouseID).Scan(&originCompanyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kho xuất phát không tồn tại"})
		return
	}
	err = h.DB.QueryRow("SELECT company_id FROM warehouses WHERE id = $1", req.DestinationWarehouseID).Scan(&destCompanyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Kho đích không tồn tại"})
		return
	}

	if originCompanyID != *userCompanyID || destCompanyID != *userCompanyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Kho không thuộc công ty của bạn"})
		return
	}

	// Generate route code
	routeCode := fmt.Sprintf("ROUTE-%d", time.Now().Unix())

	// Marshal waypoints to JSON
	waypointsJSON, err := json.Marshal(req.Waypoints)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid waypoints format"})
		return
	}

	routeID := uuid.New()
	query := `
		INSERT INTO routes (id, route_code, company_id, name, origin_warehouse_id, destination_warehouse_id,
		                   waypoints, estimated_time, distance, status, route_type, notes, created_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, route_code, created_at
	`

	var createdID uuid.UUID
	var createdCode string
	var createdAt time.Time
	err = h.DB.QueryRow(query,
		routeID, routeCode, *userCompanyID, req.Name, req.OriginWarehouseID, req.DestinationWarehouseID,
		waypointsJSON, req.EstimatedTime, req.Distance, "active", req.RouteType, req.Notes, createdBy,
	).Scan(&createdID, &createdCode, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create route"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":         createdID,
		"route_code": createdCode,
		"created_at": createdAt,
	})
}

// UpdateRoute updates an existing route
func (h *RouteHandler) UpdateRoute(c *gin.Context) {
	routeID := c.Param("id")
	routeUUID, err := uuid.Parse(routeID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid route ID"})
		return
	}

	var req models.UpdateRouteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := "UPDATE routes SET updated_at = CURRENT_TIMESTAMP"
	args := []interface{}{}
	argPos := 1

	if req.Name != nil {
		query += fmt.Sprintf(", name = $%d", argPos)
		args = append(args, *req.Name)
		argPos++
	}

	if req.Status != nil {
		query += fmt.Sprintf(", status = $%d", argPos)
		args = append(args, *req.Status)
		argPos++
	}

	if req.Notes != nil {
		query += fmt.Sprintf(", notes = $%d", argPos)
		args = append(args, *req.Notes)
		argPos++
	}

	query += fmt.Sprintf(" WHERE id = $%d", argPos)
	args = append(args, routeUUID)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Route updated successfully"})
}

// DeleteRoute deletes a route
func (h *RouteHandler) DeleteRoute(c *gin.Context) {
	routeID := c.Param("id")
	routeUUID, err := uuid.Parse(routeID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid route ID"})
		return
	}

	result, err := h.DB.Exec("DELETE FROM routes WHERE id = $1", routeUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Route deleted successfully"})
}
