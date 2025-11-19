package models

import (
	"time"

	"github.com/google/uuid"
)

// Product represents an item/product in the system
type Product struct {
	ID             uuid.UUID  `json:"id" db:"id"`
	Name           string     `json:"name" db:"name"`
	Code           string     `json:"code" db:"code"`
	Description    *string    `json:"description" db:"description"`
	Category       *string    `json:"category" db:"category"`
	Unit           string     `json:"unit" db:"unit"`
	UnitPrice      *float64   `json:"unit_price" db:"unit_price"`
	WeightPerUnit  *float64   `json:"weight_per_unit" db:"weight_per_unit"`  // Weight in kg per unit
	VolumePerUnit  *float64   `json:"volume_per_unit" db:"volume_per_unit"`  // m3 per unit
	MinStockLevel  int        `json:"min_stock_level" db:"min_stock_level"`
	MaxStockLevel  *int       `json:"max_stock_level" db:"max_stock_level"`
	Status         string     `json:"status" db:"status"`
	CreatedAt      time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at" db:"updated_at"`
}

// InventoryItem represents stock of a product in a warehouse
type InventoryItem struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	WarehouseID       uuid.UUID  `json:"warehouse_id" db:"warehouse_id"`
	ProductID         uuid.UUID  `json:"product_id" db:"product_id"`
	Quantity          int        `json:"quantity" db:"quantity"`
	ReservedQuantity  int        `json:"reserved_quantity" db:"reserved_quantity"`
	AvailableQuantity int        `json:"available_quantity" db:"available_quantity"`
	Location          *string    `json:"location" db:"location"`
	LastCountedAt     *time.Time `json:"last_counted_at" db:"last_counted_at"`
	LastCountedBy     *uuid.UUID `json:"last_counted_by" db:"last_counted_by"`
	Notes             *string    `json:"notes" db:"notes"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	Product   *Product   `json:"product,omitempty"`
	Warehouse *Warehouse `json:"warehouse,omitempty"`
}

// StockMovement represents inventory transaction
type StockMovement struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	WarehouseID       uuid.UUID  `json:"warehouse_id" db:"warehouse_id"`
	ProductID         uuid.UUID  `json:"product_id" db:"product_id"`
	MovementType      string     `json:"movement_type" db:"movement_type"`
	Quantity          int        `json:"quantity" db:"quantity"`
	FromWarehouseID   *uuid.UUID `json:"from_warehouse_id" db:"from_warehouse_id"`
	ToWarehouseID     *uuid.UUID `json:"to_warehouse_id" db:"to_warehouse_id"`
	TripID            *uuid.UUID `json:"trip_id" db:"trip_id"`
	ReferenceNumber   *string    `json:"reference_number" db:"reference_number"`
	UnitCost          *float64   `json:"unit_cost" db:"unit_cost"`
	TotalCost         *float64   `json:"total_cost" db:"total_cost"`
	Reason            *string    `json:"reason" db:"reason"`
	Notes             *string    `json:"notes" db:"notes"`
	CreatedBy         uuid.UUID  `json:"created_by" db:"created_by"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	
	// Joined data
	Product       *Product   `json:"product,omitempty"`
	Warehouse     *Warehouse `json:"warehouse,omitempty"`
	FromWarehouse *Warehouse `json:"from_warehouse,omitempty"`
	ToWarehouse   *Warehouse `json:"to_warehouse,omitempty"`
	CreatedByUser *User      `json:"created_by_user,omitempty"`
}

// WarehouseZone represents a zone/area within a warehouse
type WarehouseZone struct {
	ID           uuid.UUID  `json:"id" db:"id"`
	WarehouseID  uuid.UUID  `json:"warehouse_id" db:"warehouse_id"`
	ZoneName     string     `json:"zone_name" db:"zone_name"`
	ZoneCode     string     `json:"zone_code" db:"zone_code"`
	ZoneType     string     `json:"zone_type" db:"zone_type"`
	Capacity     *float64   `json:"capacity" db:"capacity"`
	CurrentUsage *float64   `json:"current_usage" db:"current_usage"`
	Status       string     `json:"status" db:"status"`
	Notes        *string    `json:"notes" db:"notes"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at"`
}

// WarehouseOperation represents warehouse activities
type WarehouseOperation struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	WarehouseID   uuid.UUID  `json:"warehouse_id" db:"warehouse_id"`
	OperationType string     `json:"operation_type" db:"operation_type"`
	Status        string     `json:"status" db:"status"`
	TripID        *uuid.UUID `json:"trip_id" db:"trip_id"`
	AssignedTo    *uuid.UUID `json:"assigned_to" db:"assigned_to"`
	Priority      string     `json:"priority" db:"priority"`
	StartedAt     *time.Time `json:"started_at" db:"started_at"`
	CompletedAt   *time.Time `json:"completed_at" db:"completed_at"`
	Notes         *string    `json:"notes" db:"notes"`
	CreatedBy     uuid.UUID  `json:"created_by" db:"created_by"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	Warehouse     *Warehouse `json:"warehouse,omitempty"`
	AssignedUser  *User      `json:"assigned_user,omitempty"`
	Items         []OperationItem `json:"items,omitempty"`
}

// OperationItem represents items in a warehouse operation
type OperationItem struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	OperationID uuid.UUID  `json:"operation_id" db:"operation_id"`
	ProductID   uuid.UUID  `json:"product_id" db:"product_id"`
	Quantity    int        `json:"quantity" db:"quantity"`
	Location    *string    `json:"location" db:"location"`
	Status      string     `json:"status" db:"status"`
	Notes       *string    `json:"notes" db:"notes"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	
	// Joined data
	Product *Product `json:"product,omitempty"`
}

// WarehouseTransfer represents transfer between warehouses
type WarehouseTransfer struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	TransferNumber    string     `json:"transfer_number" db:"transfer_number"`
	FromWarehouseID   uuid.UUID  `json:"from_warehouse_id" db:"from_warehouse_id"`
	ToWarehouseID     uuid.UUID  `json:"to_warehouse_id" db:"to_warehouse_id"`
	Status            string     `json:"status" db:"status"`
	TripID            *uuid.UUID `json:"trip_id" db:"trip_id"`
	RequestedBy       uuid.UUID  `json:"requested_by" db:"requested_by"`
	ApprovedBy        *uuid.UUID `json:"approved_by" db:"approved_by"`
	RequestedAt       time.Time  `json:"requested_at" db:"requested_at"`
	ApprovedAt        *time.Time `json:"approved_at" db:"approved_at"`
	ShippedAt         *time.Time `json:"shipped_at" db:"shipped_at"`
	CompletedAt       *time.Time `json:"completed_at" db:"completed_at"`
	Notes             *string    `json:"notes" db:"notes"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	FromWarehouse *Warehouse      `json:"from_warehouse,omitempty"`
	ToWarehouse   *Warehouse      `json:"to_warehouse,omitempty"`
	Items         []TransferItem  `json:"items,omitempty"`
}

// TransferItem represents items in a transfer
type TransferItem struct {
	ID               uuid.UUID  `json:"id" db:"id"`
	TransferID       uuid.UUID  `json:"transfer_id" db:"transfer_id"`
	ProductID        uuid.UUID  `json:"product_id" db:"product_id"`
	Quantity         int        `json:"quantity" db:"quantity"`
	ReceivedQuantity int        `json:"received_quantity" db:"received_quantity"`
	Status           string     `json:"status" db:"status"`
	Notes            *string    `json:"notes" db:"notes"`
	CreatedAt        time.Time  `json:"created_at" db:"created_at"`
	
	// Joined data
	Product *Product `json:"product,omitempty"`
}

// Request/Response structs
type CreateProductRequest struct {
	Name          string   `json:"name" binding:"required"`
	Code          string   `json:"code" binding:"required"`
	Description   *string  `json:"description"`
	Category      *string  `json:"category"`
	Unit          string   `json:"unit" binding:"required"`
	UnitPrice     *float64 `json:"unit_price"`
	MinStockLevel int      `json:"min_stock_level"`
	MaxStockLevel *int     `json:"max_stock_level"`
}

type StockAdjustmentRequest struct {
	ProductID   uuid.UUID `json:"product_id" binding:"required"`
	Quantity    int       `json:"quantity" binding:"required"`
	Reason      *string   `json:"reason"`
	Notes       *string   `json:"notes"`
	UnitCost    *float64  `json:"unit_cost"`
}

type CreateTransferRequest struct {
	FromWarehouseID uuid.UUID                  `json:"from_warehouse_id" binding:"required"`
	ToWarehouseID   uuid.UUID                  `json:"to_warehouse_id" binding:"required"`
	Items           []TransferItemRequest      `json:"items" binding:"required,min=1"`
	Notes           *string                    `json:"notes"`
}

type TransferItemRequest struct {
	ProductID uuid.UUID `json:"product_id" binding:"required"`
	Quantity  int       `json:"quantity" binding:"required,min=1"`
}
