package models

import (
	"time"

	"github.com/google/uuid"
)

type Warehouse struct {
	ID                 uuid.UUID `json:"id" db:"id"`
	Name               string    `json:"name" db:"name"`
	Code               string    `json:"code" db:"code"`
	Address            string    `json:"address" db:"address"`
	Latitude           float64   `json:"latitude" db:"latitude"`
	Longitude          float64   `json:"longitude" db:"longitude"`
	ContactPerson      *string   `json:"contact_person" db:"contact_person"`
	ContactPhone       *string   `json:"contact_phone" db:"contact_phone"`
	Status             string    `json:"status" db:"status"`
	Region             *string   `json:"region" db:"region"`
	ManagerID          *string   `json:"manager_id" db:"manager_id"`
	TotalCapacity      *float64  `json:"total_capacity" db:"total_capacity"`
	CapacityUnit       *string   `json:"capacity_unit" db:"capacity_unit"`
	CurrentUtilization *float64  `json:"current_utilization" db:"current_utilization"`
	CreatedAt          time.Time `json:"created_at" db:"created_at"`
	UpdatedAt          time.Time `json:"updated_at" db:"updated_at"`
}

type CreateWarehouseRequest struct {
	Name          string  `json:"name" binding:"required"`
	Code          string  `json:"code" binding:"required"`
	Address       string  `json:"address" binding:"required"`
	Latitude      float64 `json:"latitude" binding:"required"`
	Longitude     float64 `json:"longitude" binding:"required"`
	ContactPerson *string `json:"contact_person"`
	ContactPhone  *string `json:"contact_phone"`
	Region        *string `json:"region"`
	ManagerID     *string `json:"manager_id"`
}
