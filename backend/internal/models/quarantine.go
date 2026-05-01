package models

import (
	"time"

	"github.com/google/uuid"
)

// QuarantineItem represents damaged or lost items requiring investigation
// This is critical for tracking inventory losses and insurance claims
type QuarantineItem struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	CompanyID         uuid.UUID  `json:"company_id" db:"company_id"`
	WarehouseID       uuid.UUID  `json:"warehouse_id" db:"warehouse_id"` // Where the issue was discovered
	ProductID         uuid.UUID  `json:"product_id" db:"product_id"`
	TripID            *uuid.UUID `json:"trip_id,omitempty" db:"trip_id"`
	TransferRequestID *uuid.UUID `json:"transfer_request_id,omitempty" db:"transfer_request_id"`

	// Quantity info
	Quantity float64 `json:"quantity" db:"quantity"`
	Unit     *string `json:"unit,omitempty" db:"unit"`

	// Reason and description
	Reason      string   `json:"reason" db:"reason"` // damaged, expired, quality_issue, lost, other
	Description *string  `json:"description,omitempty" db:"description"`
	Photos      []string `json:"photos,omitempty" db:"photos"`

	// Status workflow
	Status string `json:"status" db:"status"` // pending, pending_investigation, approved, rejected, disposed, returned, claimed_insurance, resolved

	// Financial impact
	EstimatedValue        *float64 `json:"estimated_value,omitempty" db:"estimated_value"`
	InsuranceClaimNumber  *string  `json:"insurance_claim_number,omitempty" db:"insurance_claim_number"`

	// Tracking
	ReportedBy uuid.UUID  `json:"reported_by" db:"reported_by"`
	ReportedAt time.Time  `json:"reported_at" db:"reported_at"`

	ApprovedBy *uuid.UUID `json:"approved_by,omitempty" db:"approved_by"`
	ApprovedAt *time.Time `json:"approved_at,omitempty" db:"approved_at"`

	Resolution *string    `json:"resolution,omitempty" db:"resolution"`
	ResolvedAt *time.Time `json:"resolved_at,omitempty" db:"resolved_at"`

	// Timestamps
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`

	// Joined data (not in DB)
	Warehouse       *Warehouse       `json:"warehouse,omitempty" db:"-"`
	Product         *Product         `json:"product,omitempty" db:"-"`
	Trip            *Trip            `json:"trip,omitempty" db:"-"`
	TransferRequest *TransferRequest `json:"transfer_request,omitempty" db:"-"`
	ReportedByUser  *User            `json:"reported_by_user,omitempty" db:"-"`
	ApprovedByUser  *User            `json:"approved_by_user,omitempty" db:"-"`
}

// CreateQuarantineItemRequest is the request body for creating a quarantine item
type CreateQuarantineItemRequest struct {
	WarehouseID       uuid.UUID  `json:"warehouse_id" binding:"required"`
	ProductID         uuid.UUID  `json:"product_id" binding:"required"`
	TripID            *uuid.UUID `json:"trip_id,omitempty"`
	TransferRequestID *uuid.UUID `json:"transfer_request_id,omitempty"`
	Quantity          float64    `json:"quantity" binding:"required,gt=0"`
	Unit              *string    `json:"unit,omitempty"`
	Reason            string     `json:"reason" binding:"required,oneof=damaged expired quality_issue lost other"`
	Description       *string    `json:"description,omitempty"`
	Photos            []string   `json:"photos,omitempty"`
	EstimatedValue    *float64   `json:"estimated_value,omitempty"`
}

// UpdateQuarantineItemRequest is the request body for updating a quarantine item
type UpdateQuarantineItemRequest struct {
	Description    *string  `json:"description,omitempty"`
	Photos         []string `json:"photos,omitempty"`
	EstimatedValue *float64 `json:"estimated_value,omitempty"`
}

// ApproveQuarantineRequest is the request body for approving quarantine resolution
type ApproveQuarantineRequest struct {
	Resolution string `json:"resolution" binding:"required"`
	Action     string `json:"action" binding:"required,oneof=dispose return claim_insurance"` // What to do with the items
}

// QuarantineFilters for querying quarantine items
type QuarantineFilters struct {
	CompanyID         *uuid.UUID `form:"company_id"`
	WarehouseID       *uuid.UUID `form:"warehouse_id"`
	ProductID         *uuid.UUID `form:"product_id"`
	TripID            *uuid.UUID `form:"trip_id"`
	TransferRequestID *uuid.UUID `form:"transfer_request_id"`
	Status            *string    `form:"status"`
	Reason            *string    `form:"reason"`
	DateFrom          *time.Time `form:"date_from"`
	DateTo            *time.Time `form:"date_to"`
	Page              int        `form:"page"`
	PageSize          int        `form:"page_size"`
}

// QuarantineStats for dashboard
type QuarantineStats struct {
	TotalItems              int     `json:"total_items"`
	PendingItems            int     `json:"pending_items"`
	PendingInvestigation    int     `json:"pending_investigation"` // Lost items
	ApprovedItems           int     `json:"approved_items"`
	ResolvedItems           int     `json:"resolved_items"`
	TotalEstimatedValue     float64 `json:"total_estimated_value"`
	InsuranceClaimedValue   float64 `json:"insurance_claimed_value"`
	DamagedItemsCount       int     `json:"damaged_items_count"`
	LostItemsCount          int     `json:"lost_items_count"`
	ExpiredItemsCount       int     `json:"expired_items_count"`
}

// QuarantineReasonType constants
const (
	QuarantineReasonDamaged      = "damaged"
	QuarantineReasonExpired      = "expired"
	QuarantineReasonQualityIssue = "quality_issue"
	QuarantineReasonLost         = "lost"
	QuarantineReasonOther        = "other"
)

// QuarantineStatusType constants
const (
	QuarantineStatusPending             = "pending"
	QuarantineStatusPendingInvestigation = "pending_investigation" // For lost items
	QuarantineStatusApproved            = "approved"
	QuarantineStatusRejected            = "rejected"
	QuarantineStatusDisposed            = "disposed"
	QuarantineStatusReturned            = "returned"
	QuarantineStatusClaimedInsurance    = "claimed_insurance"
	QuarantineStatusResolved            = "resolved"
)

// IsLostItem checks if this is a lost item (requires investigation)
func (q *QuarantineItem) IsLostItem() bool {
	return q.Reason == QuarantineReasonLost
}

// IsDamagedItem checks if this is a damaged item (can claim insurance)
func (q *QuarantineItem) IsDamagedItem() bool {
	return q.Reason == QuarantineReasonDamaged
}

// CanApprove checks if the item can be approved
func (q *QuarantineItem) CanApprove() bool {
	return q.Status == QuarantineStatusPending || q.Status == QuarantineStatusPendingInvestigation
}

// CanResolve checks if the item can be resolved
func (q *QuarantineItem) CanResolve() bool {
	return q.Status == QuarantineStatusApproved
}
