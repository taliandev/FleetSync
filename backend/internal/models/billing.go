package models

import (
	"time"

	"github.com/google/uuid"
)

// SubscriptionPlan represents a subscription plan
type SubscriptionPlan struct {
	ID               uuid.UUID `json:"id" db:"id"`
	Name             string    `json:"name" db:"name"`
	Code             string    `json:"code" db:"code"`
	Description      *string   `json:"description" db:"description"`
	PriceMonthly     float64   `json:"price_monthly" db:"price_monthly"`
	PriceYearly      float64   `json:"price_yearly" db:"price_yearly"`
	Currency         string    `json:"currency" db:"currency"` // NEW: Currency field
	MaxTripsPerMonth int       `json:"max_trips_per_month" db:"max_trips_per_month"`
	MaxDrivers       int       `json:"max_drivers" db:"max_drivers"`
	MaxVehicles      int       `json:"max_vehicles" db:"max_vehicles"`
	MaxWarehouses    int       `json:"max_warehouses" db:"max_warehouses"`
	MaxUsers         int       `json:"max_users" db:"max_users"`
	StorageGB        int       `json:"storage_gb" db:"storage_gb"`
	Features         *string   `json:"features" db:"features"` // JSONB as string
	IsActive         bool      `json:"is_active" db:"is_active"`
	IsPublic         bool      `json:"is_public" db:"is_public"`
	SortOrder        int       `json:"sort_order" db:"sort_order"`
	CreatedAt        time.Time `json:"created_at" db:"created_at"`
	UpdatedAt        time.Time `json:"updated_at" db:"updated_at"`
}

// CompanySubscription represents a company's subscription
type CompanySubscription struct {
	ID                      uuid.UUID  `json:"id" db:"id"`
	CompanyID               uuid.UUID  `json:"company_id" db:"company_id"`
	PlanID                  uuid.UUID  `json:"plan_id" db:"plan_id"`
	BillingCycle            string     `json:"billing_cycle" db:"billing_cycle"`
	StartDate               string     `json:"start_date" db:"start_date"`
	EndDate                 string     `json:"end_date" db:"end_date"`
	TrialEndDate            *string    `json:"trial_end_date" db:"trial_end_date"`
	Status                  string     `json:"status" db:"status"`
	PreviousStatus          *string    `json:"previous_status" db:"previous_status"` // NEW: State machine
	StatusChangedAt         *time.Time `json:"status_changed_at" db:"status_changed_at"` // NEW
	StatusChangedBy         *uuid.UUID `json:"status_changed_by" db:"status_changed_by"` // NEW
	StatusReason            *string    `json:"status_reason" db:"status_reason"` // NEW
	Price                   float64    `json:"price" db:"price"`
	Currency                string     `json:"currency" db:"currency"`
	AutoRenew               bool       `json:"auto_renew" db:"auto_renew"`
	DefaultPaymentMethodID  *uuid.UUID `json:"default_payment_method_id" db:"default_payment_method_id"` // NEW
	CancelledAt             *time.Time `json:"cancelled_at" db:"cancelled_at"`
	CancellationReason      *string    `json:"cancellation_reason" db:"cancellation_reason"`
	CreatedAt               time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt               time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	Plan *SubscriptionPlan `json:"plan,omitempty" db:"-"`
}

// CompanyUsage tracks resource usage
type CompanyUsage struct {
	ID             uuid.UUID  `json:"id" db:"id"`
	CompanyID      uuid.UUID  `json:"company_id" db:"company_id"`
	SubscriptionID *uuid.UUID `json:"subscription_id" db:"subscription_id"`
	PeriodStart    string     `json:"period_start" db:"period_start"`
	PeriodEnd      string     `json:"period_end" db:"period_end"`
	TripsCount     int        `json:"trips_count" db:"trips_count"`
	DriversCount   int        `json:"drivers_count" db:"drivers_count"`
	VehiclesCount  int        `json:"vehicles_count" db:"vehicles_count"`
	WarehousesCount int       `json:"warehouses_count" db:"warehouses_count"`
	UsersCount     int        `json:"users_count" db:"users_count"`
	StorageUsedGB  float64    `json:"storage_used_gb" db:"storage_used_gb"`
	APICalls       int        `json:"api_calls" db:"api_calls"`
	CreatedAt      time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at" db:"updated_at"`
}

// Invoice represents a billing invoice
type Invoice struct {
	ID                uuid.UUID  `json:"id" db:"id"`
	InvoiceNumber     string     `json:"invoice_number" db:"invoice_number"`
	CompanyID         uuid.UUID  `json:"company_id" db:"company_id"`
	SubscriptionID    *uuid.UUID `json:"subscription_id" db:"subscription_id"`
	Subtotal          float64    `json:"subtotal" db:"subtotal"`
	TaxRate           float64    `json:"tax_rate" db:"tax_rate"`
	TaxAmount         float64    `json:"tax_amount" db:"tax_amount"`
	TaxPolicyID       *uuid.UUID `json:"tax_policy_id" db:"tax_policy_id"` // NEW: Tax policy reference
	DiscountAmount    float64    `json:"discount_amount" db:"discount_amount"`
	Total             float64    `json:"total" db:"total"`
	Currency          string     `json:"currency" db:"currency"`
	IssueDate         string     `json:"issue_date" db:"issue_date"`
	DueDate           string     `json:"due_date" db:"due_date"`
	PaidDate          *string    `json:"paid_date" db:"paid_date"`
	Status            string     `json:"status" db:"status"`
	PaymentMethod     *string    `json:"payment_method" db:"payment_method"`
	PaymentReference  *string    `json:"payment_reference" db:"payment_reference"`
	Description       *string    `json:"description" db:"description"`
	Notes             *string    `json:"notes" db:"notes"`
	PDFURL            *string    `json:"pdf_url" db:"pdf_url"`
	IsAutoGenerated   bool       `json:"is_auto_generated" db:"is_auto_generated"` // NEW
	GenerationTrigger *string    `json:"generation_trigger" db:"generation_trigger"` // NEW
	CreatedAt         time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	Items []InvoiceItem `json:"items,omitempty" db:"-"`
}

// InvoiceItem represents a line item in an invoice
type InvoiceItem struct {
	ID          uuid.UUID `json:"id" db:"id"`
	InvoiceID   uuid.UUID `json:"invoice_id" db:"invoice_id"`
	Description string    `json:"description" db:"description"`
	Quantity    int       `json:"quantity" db:"quantity"`
	UnitPrice   float64   `json:"unit_price" db:"unit_price"`
	Amount      float64   `json:"amount" db:"amount"`
	ItemType    *string   `json:"item_type" db:"item_type"`
	Metadata    *string   `json:"metadata" db:"metadata"`
	CreatedAt   time.Time `json:"created_at" db:"created_at"`
}

// Payment represents a payment transaction
type Payment struct {
	ID                    uuid.UUID  `json:"id" db:"id"`
	CompanyID             uuid.UUID  `json:"company_id" db:"company_id"`
	InvoiceID             *uuid.UUID `json:"invoice_id" db:"invoice_id"`
	Amount                float64    `json:"amount" db:"amount"`
	Currency              string     `json:"currency" db:"currency"`
	PaymentMethod         string     `json:"payment_method" db:"payment_method"`
	PaymentGateway        *string    `json:"payment_gateway" db:"payment_gateway"`
	TransactionID         *string    `json:"transaction_id" db:"transaction_id"`
	ProviderID            *uuid.UUID `json:"provider_id" db:"provider_id"` // NEW: Payment provider
	ProviderTransactionID *string    `json:"provider_transaction_id" db:"provider_transaction_id"` // NEW
	ProviderResponse      *string    `json:"provider_response" db:"provider_response"` // NEW: JSONB
	Status                string     `json:"status" db:"status"`
	Description           *string    `json:"description" db:"description"`
	Metadata              *string    `json:"metadata" db:"metadata"`
	ProcessedAt           *time.Time `json:"processed_at" db:"processed_at"`
	FailedAt              *time.Time `json:"failed_at" db:"failed_at"`
	FailureReason         *string    `json:"failure_reason" db:"failure_reason"`
	CreatedAt             time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt             time.Time  `json:"updated_at" db:"updated_at"`
}

// Subscription status constants
const (
	SubscriptionStatusTrial     = "trial"
	SubscriptionStatusActive    = "active"
	SubscriptionStatusPastDue   = "past_due"
	SubscriptionStatusCancelled = "cancelled"
	SubscriptionStatusSuspended = "suspended"
)

// Invoice status constants
const (
	InvoiceStatusDraft     = "draft"
	InvoiceStatusPending   = "pending"
	InvoiceStatusPaid      = "paid"
	InvoiceStatusOverdue   = "overdue"
	InvoiceStatusCancelled = "cancelled"
	InvoiceStatusRefunded  = "refunded"
)

// Payment status constants
const (
	PaymentStatusPending    = "pending"
	PaymentStatusProcessing = "processing"
	PaymentStatusCompleted  = "completed"
	PaymentStatusFailed     = "failed"
	PaymentStatusRefunded   = "refunded"
)
