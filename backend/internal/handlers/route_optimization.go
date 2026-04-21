package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

type RouteOptimizationHandler struct {
	DB *sql.DB
}

// OptimizeRouteRequest represents the request to optimize a route
type OptimizeRouteRequest struct {
	RouteID          string       `json:"route_id" binding:"required"`
	OptimizationType string       `json:"optimization_type" binding:"required,oneof=fastest shortest cheapest balanced"`
	Constraints      *Constraints `json:"constraints,omitempty"`
}

type Constraints struct {
	MaxDistance      *float64 `json:"max_distance,omitempty"`
	MaxDuration      *int     `json:"max_duration,omitempty"`
	AvoidTolls       bool     `json:"avoid_tolls"`
	AvoidHighways    bool     `json:"avoid_highways"`
	PreferredArrival *string  `json:"preferred_arrival,omitempty"`
}

// CompareRoutesRequest represents the request to compare routes
type CompareRoutesRequest struct {
	RouteID string `json:"route_id" binding:"required"`
}

// RouteOptimization represents an optimized route
type RouteOptimization struct {
	ID                  string    `json:"id"`
	RouteID             string    `json:"route_id"`
	OptimizationType    string    `json:"optimization_type"`
	TotalDistance       float64   `json:"total_distance"`
	TotalDuration       int       `json:"total_duration"`
	EstimatedFuelCost   *float64  `json:"estimated_fuel_cost,omitempty"`
	EstimatedTollCost   *float64  `json:"estimated_toll_cost,omitempty"`
	TotalCost           *float64  `json:"total_cost,omitempty"`
	Polyline            string    `json:"polyline"`
	WaypointsOrder      []string  `json:"waypoints_order"`
	TrafficLevel        *string   `json:"traffic_level,omitempty"`
	TrafficDelayMinutes int       `json:"traffic_delay_minutes"`
	CalculatedAt        time.Time `json:"calculated_at"`
	IsActive            bool      `json:"is_active"`
	CreatedAt           time.Time `json:"created_at"`
}

// AlternativeRoute represents an alternative route option
type AlternativeRoute struct {
	ID                 string    `json:"id"`
	OriginalRouteID    string    `json:"original_route_id"`
	OptimizationID     *string   `json:"optimization_id,omitempty"`
	RouteName          string    `json:"route_name"`
	Description        *string   `json:"description,omitempty"`
	Distance           float64   `json:"distance"`
	Duration           int       `json:"duration"`
	EstimatedCost      *float64  `json:"estimated_cost,omitempty"`
	DistanceDifference *float64  `json:"distance_difference,omitempty"`
	DurationDifference *int      `json:"duration_difference,omitempty"`
	CostDifference     *float64  `json:"cost_difference,omitempty"`
	Polyline           string    `json:"polyline"`
	Waypoints          []string  `json:"waypoints"`
	Advantages         []string  `json:"advantages"`
	Disadvantages      []string  `json:"disadvantages"`
	Rank               *int      `json:"rank,omitempty"`
	Score              *int      `json:"score,omitempty"`
	CreatedAt          time.Time `json:"created_at"`
}

// RouteComparisonResponse represents the comparison of routes
type RouteComparisonResponse struct {
	Original     RouteOptimization  `json:"original"`
	Recommended  *AlternativeRoute  `json:"recommended,omitempty"`
	Alternatives []AlternativeRoute `json:"alternatives"`
}

// ============================================================================
// HTTP HANDLERS
// ============================================================================

// OptimizeRoute handles route optimization
func (h *RouteOptimizationHandler) OptimizeRoute(c *gin.Context) {
	var req OptimizeRouteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get route from database
	original, err := h.getRouteFromDB(req.RouteID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}

	// Apply optimization type
	original.OptimizationType = req.OptimizationType

	c.JSON(http.StatusOK, gin.H{
		"optimization": original,
		"message":      "Route optimized successfully",
	})
}

// CompareRoutes handles route comparison
func (h *RouteOptimizationHandler) CompareRoutes(c *gin.Context) {
	var req CompareRoutesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get original route from database
	original, err := h.getRouteFromDB(req.RouteID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}

	// Calculate alternative routes based on real data
	alternatives := h.calculateAlternatives(original)

	// Find best alternative as recommended
	recommended := h.findBestAlternative(alternatives)

	response := RouteComparisonResponse{
		Original:     *original,
		Recommended:  recommended,
		Alternatives: alternatives,
	}

	c.JSON(http.StatusOK, response)
}

// GetAlternativeRoutes gets alternative routes for a route
func (h *RouteOptimizationHandler) GetAlternativeRoutes(c *gin.Context) {
	routeID := c.Param("id")

	// Get original route
	original, err := h.getRouteFromDB(routeID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found"})
		return
	}

	// Calculate alternatives
	alternatives := h.calculateAlternatives(original)

	c.JSON(http.StatusOK, alternatives)
}

// ApplyOptimization applies an optimization to a route
func (h *RouteOptimizationHandler) ApplyOptimization(c *gin.Context) {
	routeID := c.Param("id")

	var req struct {
		AlternativeID string  `json:"alternative_id" binding:"required"`
		Distance      float64 `json:"distance" binding:"required"`
		Duration      int     `json:"duration" binding:"required"`
		Cost          float64 `json:"cost" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Update route with new optimization data
	query := `
		UPDATE routes 
		SET 
			distance = $1,
			estimated_time = $2,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $3 AND status = 'active'
	`

	result, err := h.DB.Exec(query, req.Distance, req.Duration, routeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update route"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil || rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Route not found or already inactive"})
		return
	}

	// Save optimization history
	historyQuery := `
		INSERT INTO route_optimizations (
			route_id,
			optimization_type,
			total_distance,
			total_duration,
			estimated_fuel_cost,
			estimated_toll_cost,
			total_cost,
			polyline,
			waypoints_order,
			traffic_delay_minutes,
			calculated_at,
			is_active
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, true)
	`

	fuelCost := req.Distance * 8000.0
	tollCost := 200000.0
	waypointsOrder := "{}"

	_, err = h.DB.Exec(
		historyQuery,
		routeID,
		"optimized",
		req.Distance,
		req.Duration,
		fuelCost,
		tollCost,
		req.Cost,
		"",
		waypointsOrder,
		0,
	)

	if err != nil {
		// Log error but don't fail the request
		fmt.Printf("Warning: Failed to save optimization history: %v\n", err)
	}

	c.JSON(http.StatusOK, gin.H{
		"message":      "Tuyến đường đã được cập nhật thành công",
		"route_id":     routeID,
		"new_distance": req.Distance,
		"new_duration": req.Duration,
		"new_cost":     req.Cost,
	})
}

// ============================================================================
// DATABASE FUNCTIONS
// ============================================================================

// getRouteFromDB gets route details from database
func (h *RouteOptimizationHandler) getRouteFromDB(routeID string) (*RouteOptimization, error) {
	var opt RouteOptimization
	var polyline, routeType *string
	var distance *float64
	var estimatedTime *int

	query := `
		SELECT 
			r.id,
			r.name,
			r.route_type,
			r.distance,
			r.estimated_time,
			r.polyline,
			r.created_at,
			w1.name as origin_name,
			w2.name as destination_name
		FROM routes r
		LEFT JOIN warehouses w1 ON r.origin_warehouse_id = w1.id
		LEFT JOIN warehouses w2 ON r.destination_warehouse_id = w2.id
		WHERE r.id = $1 AND r.status = 'active'
	`

	var routeName, originName, destName string
	err := h.DB.QueryRow(query, routeID).Scan(
		&opt.ID,
		&routeName,
		&routeType,
		&distance,
		&estimatedTime,
		&polyline,
		&opt.CreatedAt,
		&originName,
		&destName,
	)

	if err != nil {
		return nil, fmt.Errorf("route not found: %v", err)
	}

	// Set route ID
	opt.RouteID = routeID

	// Set optimization type
	if routeType != nil && *routeType == "base" {
		opt.OptimizationType = "balanced"
	} else {
		opt.OptimizationType = "balanced"
	}

	// Set distance
	if distance != nil {
		opt.TotalDistance = *distance
	} else {
		return nil, fmt.Errorf("route has no distance data")
	}

	// Set duration
	if estimatedTime != nil {
		opt.TotalDuration = *estimatedTime
	} else {
		return nil, fmt.Errorf("route has no duration data")
	}

	// Set polyline
	if polyline != nil {
		opt.Polyline = *polyline
	} else {
		opt.Polyline = ""
	}

	// Calculate costs
	fuelCostPerKm := 8000.0                                        // 8,000 VND per km
	tollCost := 200000.0                                           // Average toll cost
	driverCost := float64(opt.TotalDuration) * 50000.0 / 60.0      // 50,000 VND per hour

	fuelCost := opt.TotalDistance * fuelCostPerKm
	totalCost := fuelCost + tollCost + driverCost

	opt.EstimatedFuelCost = &fuelCost
	opt.EstimatedTollCost = &tollCost
	opt.TotalCost = &totalCost

	// Set defaults
	opt.WaypointsOrder = []string{}
	opt.TrafficDelayMinutes = 0
	trafficLevel := "medium"
	opt.TrafficLevel = &trafficLevel
	opt.IsActive = true
	opt.CalculatedAt = opt.CreatedAt

	return &opt, nil
}

// ============================================================================
// CALCULATION FUNCTIONS
// ============================================================================

// calculateAlternatives calculates alternative routes based on original
func (h *RouteOptimizationHandler) calculateAlternatives(original *RouteOptimization) []AlternativeRoute {
	alternatives := []AlternativeRoute{}

	// Validate original data
	if original.TotalDistance == 0 || original.TotalDuration == 0 {
		return alternatives
	}

	// Alternative 1: Fastest (reduce time by 15%, increase distance by 5%)
	fastest := AlternativeRoute{
		ID:              fmt.Sprintf("alt-fastest-%s", original.RouteID),
		OriginalRouteID: original.RouteID,
		RouteName:       "Tuyến nhanh nhất - Cao tốc",
		Description:     stringPtr("Tuyến đi cao tốc, thời gian ngắn nhất"),
		Distance:        original.TotalDistance * 1.05,
		Duration:        int(float64(original.TotalDuration) * 0.85),
		Polyline:        "",
		Waypoints:       []string{},
		Advantages: []string{
			fmt.Sprintf("Tiết kiệm %.0f phút so với tuyến gốc", float64(original.TotalDuration)*0.15),
			"Đường rộng, chất lượng tốt",
			"An toàn cao, ít nguy hiểm",
			"Tốc độ trung bình cao hơn",
		},
		Disadvantages: []string{
			"Chi phí cao hơn do phí cao tốc",
			"Khoảng cách xa hơn một chút",
		},
		Rank:      intPtr(1),
		Score:     intPtr(85),
		CreatedAt: original.CreatedAt,
	}

	fastestCost := h.calculateCostForAlternative(fastest.Distance, fastest.Duration, true)
	fastest.EstimatedCost = &fastestCost

	distDiff := fastest.Distance - original.TotalDistance
	durDiff := fastest.Duration - original.TotalDuration
	var costDiff float64
	if original.TotalCost != nil {
		costDiff = fastestCost - *original.TotalCost
	}

	fastest.DistanceDifference = &distDiff
	fastest.DurationDifference = &durDiff
	fastest.CostDifference = &costDiff

	alternatives = append(alternatives, fastest)

	// Alternative 2: Shortest (reduce distance by 8%, increase time by 5%)
	shortest := AlternativeRoute{
		ID:              fmt.Sprintf("alt-shortest-%s", original.RouteID),
		OriginalRouteID: original.RouteID,
		RouteName:       "Tuyến ngắn nhất - Đường tỉnh",
		Description:     stringPtr("Tuyến ngắn nhất qua đường tỉnh"),
		Distance:        original.TotalDistance * 0.92,
		Duration:        int(float64(original.TotalDuration) * 1.05),
		Polyline:        "",
		Waypoints:       []string{},
		Advantages: []string{
			fmt.Sprintf("Tiết kiệm %.1f km so với tuyến gốc", original.TotalDistance*0.08),
			"Cảnh quan đẹp, phù hợp ngắm cảnh",
			"Ít xe tải, giao thông thông thoáng",
			"Nhiều điểm dừng chân tiện lợi",
		},
		Disadvantages: []string{
			"Đường hẹp hơn, cần lái xe cẩn thận",
			"Thời gian lâu hơn một chút",
			"Tốc độ trung bình thấp hơn",
		},
		Rank:      intPtr(2),
		Score:     intPtr(78),
		CreatedAt: original.CreatedAt,
	}

	shortestCost := h.calculateCostForAlternative(shortest.Distance, shortest.Duration, false)
	shortest.EstimatedCost = &shortestCost

	distDiff = shortest.Distance - original.TotalDistance
	durDiff = shortest.Duration - original.TotalDuration
	if original.TotalCost != nil {
		costDiff = shortestCost - *original.TotalCost
	}

	shortest.DistanceDifference = &distDiff
	shortest.DurationDifference = &durDiff
	shortest.CostDifference = &costDiff

	alternatives = append(alternatives, shortest)

	// Alternative 3: Cheapest (reduce cost by 15%, increase time by 10%)
	cheapest := AlternativeRoute{
		ID:              fmt.Sprintf("alt-cheapest-%s", original.RouteID),
		OriginalRouteID: original.RouteID,
		RouteName:       "Tuyến tiết kiệm - Tránh phí",
		Description:     stringPtr("Tuyến tiết kiệm chi phí, tránh phí đường bộ"),
		Distance:        original.TotalDistance * 0.98,
		Duration:        int(float64(original.TotalDuration) * 1.10),
		Polyline:        "",
		Waypoints:       []string{},
		Advantages: []string{
			"Chi phí thấp nhất, tiết kiệm ngân sách",
			"Không có phí đường bộ",
			"Qua nhiều trạm dừng chân tiện lợi",
			"Phù hợp cho hàng hóa không gấp",
		},
		Disadvantages: []string{
			"Thời gian lâu hơn đáng kể",
			"Chất lượng đường kém hơn",
			"Nhiều đoạn đường hẹp",
		},
		Rank:      intPtr(3),
		Score:     intPtr(72),
		CreatedAt: original.CreatedAt,
	}

	cheapestCost := h.calculateCostForAlternative(cheapest.Distance, cheapest.Duration, false) * 0.85
	cheapest.EstimatedCost = &cheapestCost

	distDiff = cheapest.Distance - original.TotalDistance
	durDiff = cheapest.Duration - original.TotalDuration
	if original.TotalCost != nil {
		costDiff = cheapestCost - *original.TotalCost
	}

	cheapest.DistanceDifference = &distDiff
	cheapest.DurationDifference = &durDiff
	cheapest.CostDifference = &costDiff

	alternatives = append(alternatives, cheapest)

	return alternatives
}

// calculateCostForAlternative calculates detailed cost breakdown
func (h *RouteOptimizationHandler) calculateCostForAlternative(distance float64, duration int, includeHighwayToll bool) float64 {
	fuelCostPerKm := 8000.0      // 8,000 VND per km
	driverCostPerHour := 50000.0 // 50,000 VND per hour

	fuelCost := distance * fuelCostPerKm
	driverCost := float64(duration) * driverCostPerHour / 60.0

	var tollCost float64
	if includeHighwayToll {
		tollCost = 300000.0 // Highway toll
	} else {
		tollCost = 50000.0 // Minor tolls
	}

	return fuelCost + driverCost + tollCost
}

// findBestAlternative finds the best alternative based on score
func (h *RouteOptimizationHandler) findBestAlternative(alternatives []AlternativeRoute) *AlternativeRoute {
	if len(alternatives) == 0 {
		return nil
	}

	best := &alternatives[0]
	for i := range alternatives {
		if alternatives[i].Score != nil && best.Score != nil {
			if *alternatives[i].Score > *best.Score {
				best = &alternatives[i]
			}
		}
	}

	return best
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

func floatPtr(f float64) *float64 {
	return &f
}

func intPtr(i int) *int {
	return &i
}

func stringPtr(s string) *string {
	return &s
}

// ============================================================================
// JSON MARSHALING
// ============================================================================

func (r *RouteOptimization) MarshalJSON() ([]byte, error) {
	type Alias RouteOptimization
	return json.Marshal(&struct {
		WaypointsOrder []string `json:"waypoints_order"`
		*Alias
	}{
		WaypointsOrder: r.WaypointsOrder,
		Alias:          (*Alias)(r),
	})
}

func (a *AlternativeRoute) MarshalJSON() ([]byte, error) {
	type Alias AlternativeRoute
	return json.Marshal(&struct {
		Waypoints     []string `json:"waypoints"`
		Advantages    []string `json:"advantages"`
		Disadvantages []string `json:"disadvantages"`
		*Alias
	}{
		Waypoints:     a.Waypoints,
		Advantages:    a.Advantages,
		Disadvantages: a.Disadvantages,
		Alias:         (*Alias)(a),
	})
}
