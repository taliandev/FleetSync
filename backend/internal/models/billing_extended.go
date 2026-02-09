package models

import (
	"time"

	"github.com/google/uuid"
)

// TaxPolicy represents tax configuration
type TaxPolicy struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	Name          string     `json:"name" db:"name"`
	Code          string     `json:"code" db:"code"`
	CountryCode   string     `json:"country_code" db:"country_code"`
	Region        *string    `json:"region" db:"region"`
	TaxType       string     `json:"tax_type" db:"tax_type"`
	Rate          float64    `json:"rate" db:"rate"`
	IsActive      bool       `json:"is_active" db:"is_active"`
	EffectiveFrom string     `json:"effective_from" db:"effective_from"`
	EffectiveTo   *string    `json:"effective_to" db:"effective_to"`
	Description   *string    `json:"description" db:"description"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at" db:"updated_at"`
}

// PaymentProvider represents payment gateway configuration
type PaymentProvider struct {
	ID                  uuid.UUID  `json:"id" db:"id"`
	Name                string     `json:"name" db:"name"`
	Code                string     `json:"code" db:"code"`
	ProviderType        string     `json:"provider_type" db:"provider_type"`
	IsActive            bool       `json:"is_active" db:"is_active"`
	Config              *string    `json:"config" db:"config"`
	SupportedCurrencies []string   `json:"supported_currencies" db:"supported_currencies"`
	SupportedMethods    []string   `json:"supported_methods" db:"supported_methods"`
	CreatedAt           time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at" db:"updated_at"`
}

// PaymentMethod represents stored payment method
type PaymentMethod struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	CompanyID     uuid.UUID  `json:"company_id" db:"company_id"`
	ProviderID    uuid.UUID  `json:"provider_id" db:"provider_id"`
	MethodType    string     `json:"method_type" db:"method_type"`
	CardLast4     *string    `json:"card_last4" db:"card_last4"`
	CardBrand     *string    `json:"card_brand" db:"card_brand"`
	CardExpMonth  *int       `json:"card_exp_month" db:"card_exp_month"`
	CardExpYear   *int       `json:"card_exp_year" db:"card_exp_year"`
	BankName      *string    `json:"bank_name" db:"bank_name"`
	AccountLast4  *string    `json:"account_last4" db:"account_last4"`
	ProviderToken *string    `json:"provider_token" db:"provider_token"`
	IsDefault     bool       `json:"is_default" db:"is_default"`
	IsActive      bool       `json:"is_active" db:"is_active"`
	Metadata      *string    `json:"metadata" db:"metadata"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at" db:"updated_at"`
	
	// Joined data
	Provider      *PaymentProvider `json:"provider,omitempty" db:"-"`
}

// SubscriptionStatusHistory tracks status changes
type SubscriptionStatusHistory struct {
	ID             uuid.UUID  `json:"id" db:"id"`
	SubscriptionID uuid.UUID  `json:"subscription_id" db:"subscription_id"`
	FromStatus     *string    `json:"from_status" db:"from_status"`
	ToStatus       string     `json:"to_status" db:"to_status"`
	Reason         *string    `json:"reason" db:"reason"`
	ChangedBy      *uuid.UUID `json:"changed_by" db:"changed_by"`
	Metadata       *string    `json:"metadata" db:"metadata"`
	CreatedAt      time.Time  `json:"created_at" db:"created_at"`
}

// SubscriptionChange tracks plan changes
type SubscriptionChange struct {
	ID               uuid.UUID  `json:"id" db:"id"`
	SubscriptionID   uuid.UUID  `json:"subscription_id" db:"subscription_id"`
	ChangeType       string     `json:"change_type" db:"change_type"`
	FromPlanID       *uuid.UUID `json:"from_plan_id" db:"from_plan_id"`
	ToPlanID         *uuid.UUID `json:"to_plan_id" db:"to_plan_id"`
	FromPrice        *float64   `json:"from_price" db:"from_price"`
	ToPrice          *float64   `json:"to_price" db:"to_price"`
	ProrationAmount  *float64   `json:"proration_amount" db:"proration_amount"`
	EffectiveDate    string     `json:"effective_date" db:"effective_date"`
	Reason           *string    `json:"reason" db:"reason"`
	ChangedBy        *uuid.UUID `json:"changed_by" db:"changed_by"`
	Metadata         *string    `json:"metadata" db:"metadata"`
	CreatedAt        time.Time  `json:"created_at" db:"created_at"`
}

// TrialConversionRule defines trial conversion behavior
type TrialConversionRule struct {
	ID                      uuid.UUID  `json:"id" db:"id"`
	PlanID                  uuid.UUID  `json:"plan_id" db:"plan_id"`
	TrialDays               int        `json:"trial_days" db:"trial_days"`
	AutoConvert             bool       `json:"auto_convert" db:"auto_convert"`
	RequirePaymentMethod    bool       `json:"require_payment_method" db:"require_payment_method"`
	SendReminderDaysBefore  int        `json:"send_reminder_days_before" db:"send_reminder_days_before"`
	GracePeriodDays         int        `json:"grace_period_days" db:"grace_period_days"`
	IsActive                bool       `json:"is_active" db:"is_active"`
	CreatedAt               time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt               time.Time  `json:"updated_at" db:"updated_at"`
}

// SubscriptionStateMachine defines valid state transitions
type SubscriptionStateMachine struct {
	CurrentState string
	AllowedTransitions map[string][]string
}

// NewSubscriptionStateMachine creates state machine
func NewSubscriptionStateMachine() *SubscriptionStateMachine {
	return &SubscriptionStateMachine{
		AllowedTransitions: map[string][]string{
			"trial": {"active", "cancelled", "suspended"},
			"active": {"past_due", "cancelled", "suspended"},
			"past_due": {"active", "suspended", "cancelled"},
			"suspended": {"active", "cancelled"},
			"cancelled": {}, // Terminal state
		},
	}
}

// CanTransition checks if transition is valid
func (sm *SubscriptionStateMachine) CanTransition(from, to string) bool {
	allowed, exists := sm.AllowedTransitions[from]
	if !exists {
		return false
	}
	for _, state := range allowed {
		if state == to {
			return true
		}
	}
	return false
}

// GetAllowedTransitions returns allowed next states
func (sm *SubscriptionStateMachine) GetAllowedTransitions(from string) []string {
	return sm.AllowedTransitions[from]
}

