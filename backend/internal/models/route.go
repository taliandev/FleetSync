package models

import (
	"time"

	"github.com/google/uuid"
)

// Route represents a route between warehouses
type Route struct {
	ID                     uuid.UUID  `json:"id" db:"id"`
	RouteCode              string     `json:"route_code" db:"route_code"`
	Name                   string     `json:"name" db:"name"`
	OriginWarehouseID      *uuid.UUID `json:"origin_warehouse_id" db:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID `json:"destination_warehouse_id" db:"destination_warehouse_id"`
	Waypoints              string     `json:"-" db:"waypoints"`                                // JSONB in DB
	WaypointsData          []Waypoint `json:"waypoints,omitempty" db:"-"`                      // Parsed waypoints
	Polyline               *string    `json:"polyline,omitempty" db:"polyline"`                // Encoded polyline
	EstimatedTime          *int       `json:"estimated_time,omitempty" db:"estimated_time"`    // minutes
	Distance               *float64   `json:"distance,omitempty" db:"distance"`                // km
	Status                 string     `json:"status" db:"status"`                              // active, inactive, archived
	RouteType              *string    `json:"route_type,omitempty" db:"route_type"`            // base, alternate
	BaseRouteID            *uuid.UUID `json:"base_route_id,omitempty" db:"base_route_id"`      
	OptimizationScore      *float64   `json:"optimization_score,omitempty" db:"optimization_score"` // AI score 0-100
	OptimizedBy            *string    `json:"optimized_by,omitempty" db:"optimized_by"`        // ai, manual
	OptimizationAlgorithm  *string    `json:"optimization_algorithm,omitempty" db:"optimization_algorithm"`
	LastOptimizedAt        *time.Time `json:"last_optimized_at,omitempty" db:"last_optimized_at"`
	Notes                  *string    `json:"notes,omitempty" db:"notes"`
	CreatedBy              *uuid.UUID `json:"created_by,omitempty" db:"created_by"`
	CreatedAt              time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at" db:"updated_at"`
}

// Waypoint represents a stop point in a route (for JSONB storage)
type Waypoint struct {
	Lat  float64 `json:"lat"`
	Lng  float64 `json:"lng"`
	Name *string `json:"name,omitempty"`
}

// // Scan implements sql.Scanner for Waypoint slice
// func (w *[]Waypoint) Scan(value interface{}) error {
// 	if value == nil {
// 		*w = []Waypoint{}
// 		return nil
// 	}
	
// 	bytes, ok := value.([]byte)
// 	if !ok {
// 		return nil
// 	}
	
// 	return json.Unmarshal(bytes, w)
// }

// Value implements driver.Valuer for Waypoint slice
// func (w []Waypoint) Value() (driver.Value, error) {
// 	if w == nil {
// 		return "[]", nil
// 	}
// 	return json.Marshal(w)
// }

// WaypointDB represents a waypoint stored in waypoints table
type WaypointDB struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	RouteID           uuid.UUID  `json:"route_id" db:"route_id"`
	SequenceOrder     int        `json:"sequence_order" db:"sequence_order"`
	LocationName      string     `json:"location_name" db:"location_name"`
	Latitude          float64    `json:"latitude" db:"latitude"`
	Longitude         float64    `json:"longitude" db:"longitude"`
	Address           *string    `json:"address,omitempty" db:"address"`
	WaypointType      string     `json:"waypoint_type" db:"waypoint_type"`
	EstimatedDuration *int       `json:"estimated_duration,omitempty" db:"estimated_duration"`
	TimeWindowStart   *time.Time `json:"time_window_start,omitempty" db:"time_window_start"`
	TimeWindowEnd     *time.Time `json:"time_window_end,omitempty" db:"time_window_end"`
	Notes             *string    `json:"notes,omitempty" db:"notes"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at"`
}

// // WaypointInput represents input for creating/updating waypoints
// type WaypointInput struct {
// 	LocationName      string  `json:"location_name" binding:"required"`
// 	Latitude          float64 `json:"latitude" binding:"required"`
// 	Longitude         float64 `json:"longitude" binding:"required"`
// 	Address           *string `json:"address,omitempty"`
// 	WaypointType      string  `json:"waypoint_type" binding:"required"`
// 	EstimatedDuration *int    `json:"estimated_duration,omitempty"`
// 	Notes             *string `json:"notes,omitempty"`
// }

// CreateRouteRequest represents request to create a route
type CreateRouteRequest struct {
	Name                   string          `json:"name" binding:"required"`
	OriginWarehouseID      *uuid.UUID      `json:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID      `json:"destination_warehouse_id"`
	Waypoints              []WaypointInput `json:"waypoints,omitempty"`
	UseAIOptimization      bool            `json:"use_ai_optimization"`
	EstimatedTime          *int            `json:"estimated_time,omitempty"`
	Distance               *float64        `json:"distance,omitempty"`
	RouteType              *string         `json:"route_type,omitempty"`
	Notes                  *string         `json:"notes,omitempty"`
}

// UpdateRouteRequest represents request to update a route
type UpdateRouteRequest struct {
	Name          *string         `json:"name,omitempty"`
	Waypoints     []WaypointInput `json:"waypoints,omitempty"`
	EstimatedTime *int            `json:"estimated_time,omitempty"`
	Distance      *float64        `json:"distance,omitempty"`
	Status        *string         `json:"status,omitempty"`
	Notes         *string         `json:"notes,omitempty"`
}

// RoutePolyline stores the calculated route between two points
type RoutePolyline struct {
	ID                    int       `json:"id" db:"id"`
	TripID                int       `json:"trip_id" db:"trip_id"`
	OriginLat             float64   `json:"origin_lat" db:"origin_lat"`
	OriginLng             float64   `json:"origin_lng" db:"origin_lng"`
	DestinationLat        float64   `json:"destination_lat" db:"destination_lat"`
	DestinationLng        float64   `json:"destination_lng" db:"destination_lng"`
	Polyline              string    `json:"polyline" db:"polyline"`                             // Encoded polyline
	PolylinePoints        string    `json:"polyline_points,omitempty" db:"polyline_points"`     // JSON array of lat/lng
	DistanceMeters        int       `json:"distance_meters" db:"distance_meters"`               // Distance in meters
	DurationSeconds       int       `json:"duration_seconds" db:"duration_seconds"`             // Duration in seconds
	Provider              string    `json:"provider" db:"provider"`                             // "google", "osrm", "graphhopper"
	CreatedAt             time.Time `json:"created_at" db:"created_at"`
	UpdatedAt             time.Time `json:"updated_at" db:"updated_at"`
}

// RoutePoint represents a single point in the route
type RoutePoint struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
}
