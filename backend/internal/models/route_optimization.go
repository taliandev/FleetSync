package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
)

// RouteWaypoint represents a stop in a multi-stop route
type RouteWaypoint struct {
	ID                      uuid.UUID  `json:"id" db:"id"`
	RouteID                 uuid.UUID  `json:"route_id" db:"route_id"`
	SequenceOrder           int        `json:"sequence_order" db:"sequence_order"`
	LocationName            string     `json:"location_name" db:"location_name"`
	Latitude                float64    `json:"latitude" db:"latitude"`
	Longitude               float64    `json:"longitude" db:"longitude"`
	StopType                string     `json:"stop_type" db:"stop_type"` // pickup, delivery, rest, fuel, checkpoint
	EstimatedDuration       *int       `json:"estimated_duration" db:"estimated_duration"`
	Notes                   *string    `json:"notes" db:"notes"`
	ArrivalTimeWindowStart  *time.Time `json:"arrival_time_window_start" db:"arrival_time_window_start"`
	ArrivalTimeWindowEnd    *time.Time `json:"arrival_time_window_end" db:"arrival_time_window_end"`
	CreatedAt               time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt               time.Time  `json:"updated_at" db:"updated_at"`
}

// RouteOptimization represents optimization results
type RouteOptimization struct {
	ID                   uuid.UUID       `json:"id" db:"id"`
	RouteID              uuid.UUID       `json:"route_id" db:"route_id"`
	OptimizationType     string          `json:"optimization_type" db:"optimization_type"` // fastest, shortest, cheapest, balanced
	TotalDistance        float64         `json:"total_distance" db:"total_distance"`
	TotalDuration        int             `json:"total_duration" db:"total_duration"`
	EstimatedFuelCost    *float64        `json:"estimated_fuel_cost" db:"estimated_fuel_cost"`
	EstimatedTollCost    *float64        `json:"estimated_toll_cost" db:"estimated_toll_cost"`
	TotalCost            *float64        `json:"total_cost" db:"total_cost"`
	Polyline             string          `json:"polyline" db:"polyline"`
	WaypointsOrder       pq.StringArray  `json:"waypoints_order" db:"waypoints_order"`
	TrafficLevel         *string         `json:"traffic_level" db:"traffic_level"`
	TrafficDelayMinutes  int             `json:"traffic_delay_minutes" db:"traffic_delay_minutes"`
	CalculatedAt         time.Time       `json:"calculated_at" db:"calculated_at"`
	IsActive             bool            `json:"is_active" db:"is_active"`
	CreatedAt            time.Time       `json:"created_at" db:"created_at"`
}

// AlternativeRoute represents an alternative route option
type AlternativeRoute struct {
	ID                 uuid.UUID      `json:"id" db:"id"`
	OriginalRouteID    uuid.UUID      `json:"original_route_id" db:"original_route_id"`
	OptimizationID     *uuid.UUID     `json:"optimization_id" db:"optimization_id"`
	RouteName          string         `json:"route_name" db:"route_name"`
	Description        *string        `json:"description" db:"description"`
	Distance           float64        `json:"distance" db:"distance"`
	Duration           int            `json:"duration" db:"duration"`
	EstimatedCost      *float64       `json:"estimated_cost" db:"estimated_cost"`
	DistanceDifference *float64       `json:"distance_difference" db:"distance_difference"`
	DurationDifference *int           `json:"duration_difference" db:"duration_difference"`
	CostDifference     *float64       `json:"cost_difference" db:"cost_difference"`
	Polyline           string         `json:"polyline" db:"polyline"`
	Waypoints          pq.StringArray `json:"waypoints" db:"waypoints"`
	Advantages         pq.StringArray `json:"advantages" db:"advantages"`
	Disadvantages      pq.StringArray `json:"disadvantages" db:"disadvantages"`
	Rank               *int           `json:"rank" db:"rank"`
	Score              *float64       `json:"score" db:"score"`
	CreatedAt          time.Time      `json:"created_at" db:"created_at"`
}

// TrafficIncident represents a traffic incident
type TrafficIncident struct {
	ID                     uuid.UUID      `json:"id" db:"id"`
	Latitude               float64        `json:"latitude" db:"latitude"`
	Longitude              float64        `json:"longitude" db:"longitude"`
	LocationDescription    *string        `json:"location_description" db:"location_description"`
	IncidentType           string         `json:"incident_type" db:"incident_type"`
	Severity               string         `json:"severity" db:"severity"`
	AffectedRoutes         pq.StringArray `json:"affected_routes" db:"affected_routes"`
	EstimatedDelayMinutes  *int           `json:"estimated_delay_minutes" db:"estimated_delay_minutes"`
	Status                 string         `json:"status" db:"status"`
	StartTime              time.Time      `json:"start_time" db:"start_time"`
	EndTime                *time.Time     `json:"end_time" db:"end_time"`
	Source                 *string        `json:"source" db:"source"`
	ReportedBy             *uuid.UUID     `json:"reported_by" db:"reported_by"`
	CreatedAt              time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt              time.Time      `json:"updated_at" db:"updated_at"`
}

// RouteReroutingHistory represents route change history
type RouteReroutingHistory struct {
	ID               uuid.UUID  `json:"id" db:"id"`
	TripID           uuid.UUID  `json:"trip_id" db:"trip_id"`
	OriginalRouteID  *uuid.UUID `json:"original_route_id" db:"original_route_id"`
	NewRouteID       *uuid.UUID `json:"new_route_id" db:"new_route_id"`
	Reason           string     `json:"reason" db:"reason"`
	ReasonDetails    *string    `json:"reason_details" db:"reason_details"`
	IncidentID       *uuid.UUID `json:"incident_id" db:"incident_id"`
	OriginalDistance *float64   `json:"original_distance" db:"original_distance"`
	NewDistance      *float64   `json:"new_distance" db:"new_distance"`
	OriginalDuration *int       `json:"original_duration" db:"original_duration"`
	NewDuration      *int       `json:"new_duration" db:"new_duration"`
	TimeSaved        *int       `json:"time_saved" db:"time_saved"`
	DecidedBy        *uuid.UUID `json:"decided_by" db:"decided_by"`
	AutoRerouted     bool       `json:"auto_rerouted" db:"auto_rerouted"`
	CreatedAt        time.Time  `json:"created_at" db:"created_at"`
}

// Request DTOs
type OptimizeRouteRequest struct {
	RouteID          uuid.UUID                `json:"route_id" binding:"required"`
	OptimizationType string                   `json:"optimization_type" binding:"required"` // fastest, shortest, cheapest, balanced
	Waypoints        []WaypointInput          `json:"waypoints"`
	Constraints      *RouteConstraints        `json:"constraints"`
}

type WaypointInput struct {
	LocationName            string     `json:"location_name" binding:"required"`
	Latitude                float64    `json:"latitude" binding:"required"`
	Longitude               float64    `json:"longitude" binding:"required"`
	StopType                string     `json:"stop_type" binding:"required"`
	EstimatedDuration       *int       `json:"estimated_duration"`
	Notes                   *string    `json:"notes"`
	ArrivalTimeWindowStart  *time.Time `json:"arrival_time_window_start"`
	ArrivalTimeWindowEnd    *time.Time `json:"arrival_time_window_end"`
}

type RouteConstraints struct {
	MaxDistance      *float64   `json:"max_distance"`
	MaxDuration      *int       `json:"max_duration"`
	AvoidTolls       bool       `json:"avoid_tolls"`
	AvoidHighways    bool       `json:"avoid_highways"`
	PreferredArrival *time.Time `json:"preferred_arrival"`
}

type CompareRoutesRequest struct {
	RouteID uuid.UUID `json:"route_id" binding:"required"`
}

type RerouteRequest struct {
	TripID        uuid.UUID  `json:"trip_id" binding:"required"`
	Reason        string     `json:"reason" binding:"required"`
	ReasonDetails *string    `json:"reason_details"`
	IncidentID    *uuid.UUID `json:"incident_id"`
}

// Response DTOs
type RouteOptimizationResponse struct {
	Optimization     RouteOptimization  `json:"optimization"`
	Waypoints        []RouteWaypoint    `json:"waypoints"`
	AlternativeCount int                `json:"alternative_count"`
}

type RouteComparisonResponse struct {
	Original     RouteOptimization  `json:"original"`
	Alternatives []AlternativeRoute `json:"alternatives"`
	Recommended  *AlternativeRoute  `json:"recommended"`
}
