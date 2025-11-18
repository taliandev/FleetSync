package models

import (
	"time"

	"github.com/google/uuid"
)

type Route struct {
	ID                     uuid.UUID  `json:"id" db:"id"`
	RouteCode              string     `json:"route_code" db:"route_code"`
	Name                   string     `json:"name" db:"name"`
	OriginWarehouseID      *uuid.UUID `json:"origin_warehouse_id" db:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID `json:"destination_warehouse_id" db:"destination_warehouse_id"`
	Waypoints              string     `json:"waypoints" db:"waypoints"` // JSONB stored as string
	Polyline               *string    `json:"polyline" db:"polyline"`
	EstimatedTime          *int       `json:"estimated_time" db:"estimated_time"` // Minutes
	Distance               *float64   `json:"distance" db:"distance"`             // Kilometers
	Status                 string     `json:"status" db:"status"`
	RouteType              string     `json:"route_type" db:"route_type"`
	BaseRouteID            *uuid.UUID `json:"base_route_id" db:"base_route_id"`
	Notes                  *string    `json:"notes" db:"notes"`
	CreatedBy              *uuid.UUID `json:"created_by" db:"created_by"`
	CreatedAt              time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt              time.Time  `json:"updated_at" db:"updated_at"`

	// Joined data
	OriginWarehouse      *Warehouse `json:"origin_warehouse,omitempty"`
	DestinationWarehouse *Warehouse `json:"destination_warehouse,omitempty"`
	BaseRoute            *Route     `json:"base_route,omitempty"`
}

type Waypoint struct {
	Lat  float64 `json:"lat"`
	Lng  float64 `json:"lng"`
	Name string  `json:"name,omitempty"`
}

type CreateRouteRequest struct {
	Name                   string      `json:"name" binding:"required"`
	OriginWarehouseID      *uuid.UUID  `json:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID  `json:"destination_warehouse_id"`
	Waypoints              []Waypoint  `json:"waypoints"`
	Polyline               *string     `json:"polyline"`
	EstimatedTime          *int        `json:"estimated_time"`
	Distance               *float64    `json:"distance"`
	RouteType              string      `json:"route_type" binding:"omitempty,oneof=base alternate"`
	BaseRouteID            *uuid.UUID  `json:"base_route_id"`
	Notes                  *string     `json:"notes"`
}

type UpdateRouteRequest struct {
	Name                   *string     `json:"name"`
	OriginWarehouseID      *uuid.UUID  `json:"origin_warehouse_id"`
	DestinationWarehouseID *uuid.UUID  `json:"destination_warehouse_id"`
	Waypoints              *[]Waypoint `json:"waypoints"`
	Polyline               *string     `json:"polyline"`
	EstimatedTime          *int        `json:"estimated_time"`
	Distance               *float64    `json:"distance"`
	Status                 *string     `json:"status" binding:"omitempty,oneof=active inactive archived"`
	Notes                  *string     `json:"notes"`
}
