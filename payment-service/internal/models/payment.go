package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type Payment struct {
	ID               uuid.UUID       `json:"id"`
	SubscriptionID   *uuid.UUID      `json:"subscription_id,omitempty"`
	CompanyID        uuid.UUID       `json:"company_id"`
	IdempotencyKey   string          `json:"idempotency_key"`
	Amount           decimal.Decimal `json:"amount"`
	Currency         string          `json:"currency"`
	Status           string          `json:"status"` // pending, succeeded, failed, refunded
	PaymentGateway   string          `json:"payment_gateway"`
	GatewayTxnID     *string         `json:"gateway_transaction_id,omitempty"`
	GatewayResponse  *string         `json:"gateway_response,omitempty"`
	PaymentType      string          `json:"payment_type"` // subscription, upgrade, one_time
	Description      *string         `json:"description,omitempty"`
	ProrationAmount  decimal.Decimal `json:"proration_amount"`
	Metadata         map[string]string `json:"metadata,omitempty"` // Store new_plan_id, old_plan_id, etc.
	PaidAt           *time.Time      `json:"paid_at,omitempty"`
	FailedAt         *time.Time      `json:"failed_at,omitempty"`
	RefundedAt       *time.Time      `json:"refunded_at,omitempty"`
	CreatedAt        time.Time       `json:"created_at"`
	UpdatedAt        time.Time       `json:"updated_at"`
}

type GatewayLog struct {
	ID              uuid.UUID  `json:"id"`
	Gateway         string     `json:"gateway"`
	EventType       string     `json:"event_type"`
	RawPayload      string     `json:"raw_payload"`
	Headers         *string    `json:"headers,omitempty"`
	Signature       *string    `json:"signature,omitempty"`
	SignatureValid  bool       `json:"signature_valid"`
	Processed       bool       `json:"processed"`
	ProcessedAt     *time.Time `json:"processed_at,omitempty"`
	ErrorMessage    *string    `json:"error_message,omitempty"`
	PaymentID       *uuid.UUID `json:"payment_id,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
}

type UserBalance struct {
	ID                uuid.UUID       `json:"id"`
	CompanyID         uuid.UUID       `json:"company_id"`
	Balance           decimal.Decimal `json:"balance"`
	Currency          string          `json:"currency"`
	LastTransactionID *uuid.UUID      `json:"last_transaction_id,omitempty"`
	CreatedAt         time.Time       `json:"created_at"`
	UpdatedAt         time.Time       `json:"updated_at"`
}

type BalanceTransaction struct {
	ID             uuid.UUID       `json:"id"`
	CompanyID      uuid.UUID       `json:"company_id"`
	BalanceID      uuid.UUID       `json:"balance_id"`
	Amount         decimal.Decimal `json:"amount"` // Positive = credit, Negative = debit
	Type           string          `json:"type"`   // downgrade_credit, refund, payment_deduction, promotion
	Description    *string         `json:"description,omitempty"`
	SubscriptionID *uuid.UUID      `json:"subscription_id,omitempty"`
	PaymentID      *uuid.UUID      `json:"payment_id,omitempty"`
	InvoiceID      *uuid.UUID      `json:"invoice_id,omitempty"`
	BalanceBefore  decimal.Decimal `json:"balance_before"`
	BalanceAfter   decimal.Decimal `json:"balance_after"`
	CreatedAt      time.Time       `json:"created_at"`
}

// Payment statuses
const (
	PaymentStatusPending   = "pending"
	PaymentStatusSucceeded = "succeeded"
	PaymentStatusFailed    = "failed"
	PaymentStatusRefunded  = "refunded"
)

// Payment types
const (
	PaymentTypeSubscription = "subscription"
	PaymentTypeUpgrade      = "upgrade"
	PaymentTypeOneTime      = "one_time"
)

// Balance transaction types
const (
	BalanceTxnDowngradeCredit  = "downgrade_credit"
	BalanceTxnRefund           = "refund"
	BalanceTxnPaymentDeduction = "payment_deduction"
	BalanceTxnPromotion        = "promotion"
)
