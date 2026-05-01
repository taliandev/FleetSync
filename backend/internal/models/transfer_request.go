package models

import (
	"time"

	"github.com/google/uuid"
)

// Transfer Request Status Constants (Production Ready + Phase 1.5)
const (
	TransferStatusPending         = "pending"          // WH-A created request
	TransferStatusApproved        = "approved"         // Admin approved business need
	TransferStatusAllocated       = "allocated"        // Inventory allocated 100% (Phase 1 Fix)
	TransferStatusPartialAllocated = "partial_allocated" // ⭐ Phase 1.5: Shortage (e.g., 50/80)
	TransferStatusAssigned        = "assigned"         // Dispatcher assigned source warehouse
	TransferStatusPartialAssigned = "partial_assigned" // ⭐ Phase 1.5: Multi-trip progress (e.g., 1/3 trips)
	TransferStatusPicking         = "picking"          // WH-B started picking (inventory reserved)
	TransferStatusReadyToShip     = "ready_to_ship"    // WH-B confirmed ready
	TransferStatusPartialReady    = "partial_ready"    // WH-B partially fulfilled
	TransferStatusFulfilling      = "fulfilling"       // All trips created, goods being fulfilled (Phase 1 Fix)
	TransferStatusFulfilled       = "fulfilled"        // All trips completed, goods delivered (Phase 1 Fix)
	TransferStatusCompleted       = "completed"        // WH-A received goods
	TransferStatusRejected        = "rejected"         // Admin rejected business need
	TransferStatusCancelled       = "cancelled"        // Cancelled at any stage
)

// Fulfillment Status Constants
const (
	FulfillmentPending     = "pending"     // Not yet picked
	FulfillmentFull        = "full"        // Fully fulfilled
	FulfillmentPartial     = "partial"     // Partially fulfilled
	FulfillmentUnfulfilled = "unfulfilled" // Could not fulfill
)

// Allocation Status Constants (Phase 1.5)
const (
	AllocationStatusPending     = "pending"      // Chưa tạo trip
	AllocationStatusTripCreated = "trip_created" // Đã tạo trip
	AllocationStatusAllocated   = "allocated"    // Đã allocate, inventory reserved
	AllocationStatusPicked      = "picked"       // Đã pick xong
	AllocationStatusLoaded      = "loaded"       // Đã load lên xe
	AllocationStatusDeparted    = "departed"     // Xe đã rời kho
	AllocationStatusDelivered   = "delivered"    // Đã giao
	AllocationStatusCancelled   = "cancelled"    // Hủy
)

// TransferRequest represents a warehouse-to-warehouse transfer request
// This implements the Pull Model where destination warehouse requests goods from source
type TransferRequest struct {
	ID          uuid.UUID  `json:"id" db:"id"`
	CompanyID   uuid.UUID  `json:"company_id" db:"company_id"`
	RequestNumber string   `json:"request_number" db:"request_number"` // TR-20250115-001

	// Warehouses
	// REVISED: from_warehouse_id is nullable until Admin assigns source
	FromWarehouseID *uuid.UUID `json:"from_warehouse_id,omitempty" db:"from_warehouse_id"`
	ToWarehouseID   uuid.UUID  `json:"to_warehouse_id" db:"to_warehouse_id"`

	// Request info
	RequestedBy uuid.UUID `json:"requested_by" db:"requested_by"`
	RequestType string    `json:"request_type" db:"request_type"` // pull, push, balance
	Priority    string    `json:"priority" db:"priority"`         // urgent, high, normal, low

	// Dates
	RequestedDate   time.Time  `json:"requested_date" db:"requested_date"`
	RequiredByDate  *time.Time `json:"required_by_date,omitempty" db:"required_by_date"`

	// Status workflow
	Status string `json:"status" db:"status"` // pending, approved, rejected, trip_created, etc.

	// Approval tracking
	ApprovedBy               *uuid.UUID `json:"approved_by,omitempty" db:"approved_by"`
	ApprovedAt               *time.Time `json:"approved_at,omitempty" db:"approved_at"`
	ApprovedQuantityDifferent bool      `json:"approved_quantity_different" db:"approved_quantity_different"`

	// Rejection tracking
	RejectedBy     *uuid.UUID `json:"rejected_by,omitempty" db:"rejected_by"`
	RejectedAt     *time.Time `json:"rejected_at,omitempty" db:"rejected_at"`
	RejectionReason *string   `json:"rejection_reason,omitempty" db:"rejection_reason"`

	// Outbound confirmation
	OutboundConfirmedBy *uuid.UUID `json:"outbound_confirmed_by,omitempty" db:"outbound_confirmed_by"`
	OutboundConfirmedAt *time.Time `json:"outbound_confirmed_at,omitempty" db:"outbound_confirmed_at"`
	OutboundNotes       *string    `json:"outbound_notes,omitempty" db:"outbound_notes"`

	// Picking workflow (Production Ready)
	PickingStartedAt   *time.Time `json:"picking_started_at,omitempty" db:"picking_started_at"`
	PickingStartedBy   *uuid.UUID `json:"picking_started_by,omitempty" db:"picking_started_by"`
	PickingConfirmedAt *time.Time `json:"picking_confirmed_at,omitempty" db:"picking_confirmed_at"`
	PickingConfirmedBy *uuid.UUID `json:"picking_confirmed_by,omitempty" db:"picking_confirmed_by"`
	PartialFulfillment bool       `json:"partial_fulfillment" db:"partial_fulfillment"`
	RetryCount         int        `json:"retry_count" db:"retry_count"`
	RejectionHistory   []byte     `json:"rejection_history,omitempty" db:"rejection_history"` // JSONB

	// Trip link
	TripID *uuid.UUID `json:"trip_id,omitempty" db:"trip_id"`

	// Notes
	RequestNotes *string `json:"request_notes,omitempty" db:"request_notes"`
	ApprovalNotes *string `json:"approval_notes,omitempty" db:"approval_notes"`

	// Timestamps
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`

	// Joined data (not in DB)
	FromWarehouse *Warehouse `json:"from_warehouse,omitempty" db:"-"`
	ToWarehouse   *Warehouse `json:"to_warehouse,omitempty" db:"-"`
	RequestedByUser *User    `json:"requested_by_user,omitempty" db:"-"`
	ApprovedByUser  *User    `json:"approved_by_user,omitempty" db:"-"`
	Trip          *Trip      `json:"trip,omitempty" db:"-"`
	Items         []TransferRequestItem `json:"items,omitempty" db:"-"`
}

// TransferRequestItem represents an item in a transfer request
// Tracks quantities through the entire lifecycle: requested → approved → loaded → delivered
type TransferRequestItem struct {
	ID        uuid.UUID `json:"id" db:"id"`
	RequestID uuid.UUID `json:"request_id" db:"request_id"`
	ProductID uuid.UUID `json:"product_id" db:"product_id"`

	// Quantities - tracking through lifecycle
	RequestedQuantity  float64  `json:"requested_quantity" db:"requested_quantity"`   // What was requested
	FulfilledQuantity  *float64 `json:"fulfilled_quantity,omitempty" db:"fulfilled_quantity"` // What WH-B can fulfill (Production Ready)
	ApprovedQuantity   *float64 `json:"approved_quantity,omitempty" db:"approved_quantity"` // What was approved (may be less)
	LoadedQuantity     *float64 `json:"loaded_quantity,omitempty" db:"loaded_quantity"`     // What was actually loaded on vehicle
	DeliveredQuantity  *float64 `json:"delivered_quantity,omitempty" db:"delivered_quantity"` // What was delivered in good condition
	DamagedQuantity    float64  `json:"damaged_quantity" db:"damaged_quantity"`       // What was damaged
	LostQuantity       float64  `json:"lost_quantity" db:"lost_quantity"`             // What was lost (ghost inventory prevention)
	Unit               string   `json:"unit" db:"unit"`
	FulfillmentStatus  string   `json:"fulfillment_status" db:"fulfillment_status"` // pending, full, partial, unfulfilled
	RejectionReason    *string  `json:"rejection_reason,omitempty" db:"rejection_reason"` // If unfulfilled

	// Inventory check snapshot
	AvailableAtSource *int `json:"available_at_source,omitempty" db:"available_at_source"` // Snapshot when request created

	// Damage tracking
	DamageReason *string  `json:"damage_reason,omitempty" db:"damage_reason"`
	DamagePhotos []string `json:"damage_photos,omitempty" db:"damage_photos"`

	// Notes
	Notes *string `json:"notes,omitempty" db:"notes"`

	// Timestamps
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`

	// Joined data (not in DB)
	Product *Product `json:"product,omitempty" db:"-"`
}

// CreateTransferRequestRequest is the request body for creating a transfer request
// REVISED WORKFLOW: Warehouse Manager only specifies WHAT they need, not WHERE from
// Admin/Dispatcher will assign source warehouse later
type CreateTransferRequestRequest struct {
	FromWarehouseID *uuid.UUID                      `json:"from_warehouse_id,omitempty"` // Optional: Only Admin can set this
	ToWarehouseID   *uuid.UUID                      `json:"to_warehouse_id,omitempty"`   // Optional: Auto-filled from user's warehouse
	Priority        string                          `json:"priority" binding:"required,oneof=urgent high normal low"`
	RequiredByDate  *time.Time                      `json:"required_by_date,omitempty"`
	RequestNotes    *string                         `json:"request_notes,omitempty"`
	Items           []CreateTransferRequestItemRequest `json:"items" binding:"required,min=1,dive"`
}

// AssignSourceWarehouseRequest is the request body for assigning source warehouse (Admin only)
type AssignSourceWarehouseRequest struct {
	FromWarehouseID uuid.UUID                  `json:"from_warehouse_id" binding:"required"`
	AssignmentNotes *string                    `json:"assignment_notes,omitempty"`
	CreateTrip      bool                       `json:"create_trip"` // Create trip immediately
	TripData        *CreateTripFromRequestData `json:"trip_data,omitempty"` // Required if create_trip=true
}

// CreateTripFromRequestData contains trip creation data
type CreateTripFromRequestData struct {
	DriverID         uuid.UUID  `json:"driver_id" binding:"required"`
	VehicleID        uuid.UUID  `json:"vehicle_id" binding:"required"`
	ScheduledPickup  *time.Time `json:"scheduled_pickup,omitempty"`
	ScheduledDelivery *time.Time `json:"scheduled_delivery,omitempty"`
	Notes            *string    `json:"notes,omitempty"`
}

// CreateTransferRequestItemRequest is the request body for an item in transfer request
type CreateTransferRequestItemRequest struct {
	ProductID         uuid.UUID `json:"product_id" binding:"required"`
	RequestedQuantity float64   `json:"requested_quantity" binding:"required,gt=0"`
	Unit              string    `json:"unit" binding:"required"`
	Notes             *string   `json:"notes,omitempty"`
}

// ApproveTransferRequestRequest is the request body for approving a transfer request
// Admin can approve with partial quantities (e.g., requested 100, approved 80)
// Phase 1.5: Added auto_allocate flag for UX optimization
type ApproveTransferRequestRequest struct {
	ApprovalNotes *string                            `json:"approval_notes,omitempty"`
	AutoAllocate  bool                               `json:"auto_allocate"` // ⭐ Phase 1.5: Auto-allocate after approve
	Items         []ApproveTransferRequestItemRequest `json:"items" binding:"required,min=1,dive"`
}

// ApproveTransferRequestItemRequest is the request body for approving an item
type ApproveTransferRequestItemRequest struct {
	ProductID        uuid.UUID `json:"product_id" binding:"required"`
	RequestedQuantity float64   `json:"requested_quantity" binding:"required,gt=0"`
	ApprovedQuantity float64   `json:"approved_quantity" binding:"required,gt=0"`
	Reason           *string   `json:"reason,omitempty"` // Required if approved < requested
}

// RejectTransferRequestRequest is the request body for rejecting a transfer request
type RejectTransferRequestRequest struct {
	RejectionReason string `json:"rejection_reason" binding:"required"`
}

// OutboundConfirmationRequest is the request body for confirming outbound preparation
type OutboundConfirmationRequest struct {
	OutboundNotes *string `json:"outbound_notes,omitempty"`
}

// RollbackOutboundRequest is the request body for rolling back outbound
type RollbackOutboundRequest struct {
	Reason string `json:"reason" binding:"required"`
}

// TransferRequestFilters for querying transfer requests
type TransferRequestFilters struct {
	CompanyID       *uuid.UUID `form:"company_id"`
	Status          *string    `form:"status"`
	Priority        *string    `form:"priority"`
	FromWarehouseID *uuid.UUID `form:"from_warehouse_id"`
	ToWarehouseID   *uuid.UUID `form:"to_warehouse_id"`
	RequestedBy     *uuid.UUID `form:"requested_by"`
	DateFrom        *time.Time `form:"date_from"`
	DateTo          *time.Time `form:"date_to"`
	Page            int        `form:"page"`
	PageSize        int        `form:"page_size"`
}

// TransferRequestStats for dashboard
type TransferRequestStats struct {
	TotalRequests       int `json:"total_requests"`
	PendingRequests     int `json:"pending_requests"`
	ApprovedRequests    int `json:"approved_requests"`
	FulfillingRequests  int `json:"fulfilling_requests"` // Phase 1 Fix: renamed from in_transit
	CompletedRequests   int `json:"completed_requests"`
	RejectedRequests    int `json:"rejected_requests"`
	UrgentRequests      int `json:"urgent_requests"`
	OverdueRequests     int `json:"overdue_requests"` // Required by date passed
}

// ValidateCreateRequest validates the create transfer request
func (r *CreateTransferRequestRequest) Validate() error {
	// REVISED: from_warehouse_id is optional (assigned later by Admin)
	// Only validate if both are provided
	if r.FromWarehouseID != nil && r.ToWarehouseID != nil {
		if *r.FromWarehouseID == *r.ToWarehouseID {
			return ErrSameWarehouse
		}
	}
	
	if r.RequiredByDate != nil && r.RequiredByDate.Before(time.Now()) {
		return ErrInvalidRequiredDate
	}
	
	// Check for duplicate products
	productMap := make(map[uuid.UUID]bool)
	for _, item := range r.Items {
		if productMap[item.ProductID] {
			return ErrDuplicateProduct
		}
		productMap[item.ProductID] = true
	}
	
	return nil
}

// Custom errors
var (
	ErrSameWarehouse         = &AppError{Code: "SAME_WAREHOUSE", Message: "From and to warehouse cannot be the same"}
	ErrInvalidRequiredDate   = &AppError{Code: "INVALID_REQUIRED_DATE", Message: "Required by date cannot be in the past"}
	ErrDuplicateProduct      = &AppError{Code: "DUPLICATE_PRODUCT", Message: "Duplicate products in request"}
	ErrInsufficientInventory = &AppError{Code: "INSUFFICIENT_INVENTORY", Message: "Insufficient inventory at source warehouse"}
	ErrInvalidStatus         = &AppError{Code: "INVALID_STATUS", Message: "Invalid status for this operation"}
	ErrUnauthorized          = &AppError{Code: "UNAUTHORIZED", Message: "You are not authorized to perform this action"}
	ErrSourceNotAssigned     = &AppError{Code: "SOURCE_NOT_ASSIGNED", Message: "Source warehouse not assigned yet"}
	ErrNotWarehouseManager   = &AppError{Code: "NOT_WAREHOUSE_MANAGER", Message: "User is not assigned to any warehouse"}
)

// AppError represents an application error
type AppError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func (e *AppError) Error() string {
	return e.Message
}

// =====================================================
// PRODUCTION-READY REQUEST TYPES
// =====================================================

// StartPickRequest - WH-B starts picking (reserves inventory)
type StartPickRequest struct {
	IdempotencyKey string          `json:"idempotency_key" binding:"required,min=10"`
	Items          []StartPickItem `json:"items" binding:"required,min=1,dive"`
}

type StartPickItem struct {
	ProductID uuid.UUID `json:"product_id" binding:"required"`
	Quantity  float64   `json:"quantity" binding:"required,gt=0"`
}

// ConfirmReadyRequest - WH-B confirms ready to ship (supports partial fulfillment)
type ConfirmReadyRequest struct {
	Items []ConfirmReadyItem `json:"items" binding:"required,min=1,dive"`
	Notes *string            `json:"notes,omitempty"`
}

type ConfirmReadyItem struct {
	ProductID         uuid.UUID `json:"product_id" binding:"required"`
	RequestedQuantity float64   `json:"requested_quantity" binding:"required,gt=0"`
	FulfilledQuantity float64   `json:"fulfilled_quantity" binding:"required,gte=0"`
	Reason            *string   `json:"reason,omitempty"` // Required if partial
}

// RejectOutboundRequest - WH-B rejects outbound (with available quantities)
type RejectOutboundRequest struct {
	RejectionReason      string                      `json:"rejection_reason" binding:"required,min=10"`
	AvailableQuantities  []AvailableQuantityInfo     `json:"available_quantities,omitempty"`
}

type AvailableQuantityInfo struct {
	ProductID         uuid.UUID `json:"product_id"`
	RequestedQuantity float64   `json:"requested_quantity"`
	AvailableQuantity float64   `json:"available_quantity"`
}

// ApproveBusinessRequest - Admin approves business need only (no source assignment)
type ApproveBusinessRequest struct {
	ApprovalNotes *string `json:"approval_notes,omitempty"`
}

// TransferRequestEvent - Event for audit trail and analytics
type TransferRequestEvent struct {
	ID        uuid.UUID              `json:"id" db:"id"`
	RequestID uuid.UUID              `json:"request_id" db:"request_id"`
	EventType string                 `json:"event_type" db:"event_type"`
	EventData map[string]interface{} `json:"event_data,omitempty" db:"event_data"`
	CreatedAt time.Time              `json:"created_at" db:"created_at"`
	CreatedBy *uuid.UUID             `json:"created_by,omitempty" db:"created_by"`
}

// Event Types
const (
	EventTypeCreated          = "transfer.created"
	EventTypeApproved         = "transfer.approved"
	EventTypeAllocated        = "transfer.allocated"        // Phase 1 Fix
	EventTypePartialAllocated = "transfer.partial_allocated" // ⭐ Phase 1.5
	EventTypeAssigned         = "transfer.assigned"
	EventTypePartialAssigned  = "transfer.partial_assigned" // ⭐ Phase 1.5
	EventTypePickingStarted   = "transfer.picking_started"
	EventTypeReadyToShip      = "transfer.ready_to_ship"
	EventTypePartialReady     = "transfer.partial_ready"
	EventTypeTripCreated      = "transfer.trip_created"
	EventTypeFulfilling       = "transfer.fulfilling"       // Phase 1 Fix: renamed from in_transit
	EventTypeFulfilled        = "transfer.fulfilled"        // Phase 1 Fix
	EventTypeCompleted        = "transfer.completed"
	EventTypeRejected         = "transfer.rejected"
	EventTypeCancelled        = "transfer.cancelled"
	EventTypeOutboundRejected = "transfer.outbound_rejected"
)

// IdempotencyKey - For preventing duplicate operations
type IdempotencyKey struct {
	Key            string                 `json:"key" db:"key"`
	RequestID      uuid.UUID              `json:"request_id" db:"request_id"`
	Endpoint       string                 `json:"endpoint" db:"endpoint"`
	ResponseStatus int                    `json:"response_status" db:"response_status"`
	ResponseBody   map[string]interface{} `json:"response_body" db:"response_body"`
	CreatedAt      time.Time              `json:"created_at" db:"created_at"`
	ExpiresAt      time.Time              `json:"expires_at" db:"expires_at"`
}

// RejectionRecord - For rejection history tracking
type RejectionRecord struct {
	Timestamp       time.Time  `json:"timestamp"`
	RejectedBy      uuid.UUID  `json:"rejected_by"`
	WarehouseID     uuid.UUID  `json:"warehouse_id"`
	Reason          string     `json:"reason"`
	AvailableQty    []AvailableQuantityInfo `json:"available_qty,omitempty"`
}


// =====================================================
// PHASE 1.5: ALLOCATION MODELS
// =====================================================

// TransferRequestAllocation represents inventory allocation for a TR
// Supports multi-warehouse allocation (1 TR can allocate from multiple warehouses)
type TransferRequestAllocation struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	RequestID         uuid.UUID  `json:"request_id" db:"request_id"`
	WarehouseID       uuid.UUID  `json:"warehouse_id" db:"warehouse_id"`
	ProductID         uuid.UUID  `json:"product_id" db:"product_id"`
	AllocatedQuantity float64    `json:"allocated_quantity" db:"allocated_quantity"`
	Status            string     `json:"status" db:"status"` // pending, trip_created, allocated, picked, loaded, departed, delivered, cancelled
	TripID            *uuid.UUID `json:"trip_id,omitempty" db:"trip_id"`
	
	// Timestamps
	AllocatedAt *time.Time `json:"allocated_at,omitempty" db:"allocated_at"`
	PickedAt    *time.Time `json:"picked_at,omitempty" db:"picked_at"`
	LoadedAt    *time.Time `json:"loaded_at,omitempty" db:"loaded_at"`
	DepartedAt  *time.Time `json:"departed_at,omitempty" db:"departed_at"`
	DeliveredAt *time.Time `json:"delivered_at,omitempty" db:"delivered_at"`
	CancelledAt *time.Time `json:"cancelled_at,omitempty" db:"cancelled_at"`
	
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
	
	// Joined data (not in DB)
	Warehouse *Warehouse `json:"warehouse,omitempty" db:"-"`
	Product   *Product   `json:"product,omitempty" db:"-"`
	Trip      *Trip      `json:"trip,omitempty" db:"-"`
}

// AllocationSummary for API responses
type AllocationSummary struct {
	TotalRequested  float64 `json:"total_requested"`
	TotalAllocated  float64 `json:"total_allocated"`
	AllocationRate  float64 `json:"allocation_rate"` // percentage (0-100)
	WarehouseCount  int     `json:"warehouse_count"`
	PendingTrips    int     `json:"pending_trips"`
	CreatedTrips    int     `json:"created_trips"`
}

// CreateTripFromAllocationRequest is the request body for creating trip from allocation
type CreateTripFromAllocationRequest struct {
	AllocationID      uuid.UUID  `json:"allocation_id" binding:"required"`
	VehicleID         uuid.UUID  `json:"vehicle_id" binding:"required"`
	DriverID          uuid.UUID  `json:"driver_id" binding:"required"`
	ScheduledPickup   *time.Time `json:"scheduled_pickup,omitempty"`
	ScheduledDelivery *time.Time `json:"scheduled_delivery,omitempty"`
	Notes             *string    `json:"notes,omitempty"`
}
