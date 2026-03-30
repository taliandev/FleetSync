package services

import (
	"database/sql"
	"errors"
	"fmt"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
)

type SubscriptionService struct {
	DB           *sql.DB
	StateMachine *models.SubscriptionStateMachine
}

func NewSubscriptionService(db *sql.DB) *SubscriptionService {
	return &SubscriptionService{
		DB:           db,
		StateMachine: models.NewSubscriptionStateMachine(),
	}
}

// UpdateSubscription - KHÔNG tạo mới, chỉ update existing subscription (for upgrades/downgrades)
func (s *SubscriptionService) UpdateSubscription(subID, newPlanID uuid.UUID, userID uuid.UUID, reason string) error {
	tx, err := s.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Get current subscription
	var currentSub models.CompanySubscription
	err = tx.QueryRow(`
		SELECT id, company_id, plan_id, billing_cycle, start_date, end_date, 
		       status, price, currency, auto_renew
		FROM company_subscriptions
		WHERE id = $1
	`, subID).Scan(
		&currentSub.ID, &currentSub.CompanyID, &currentSub.PlanID, &currentSub.BillingCycle,
		&currentSub.StartDate, &currentSub.EndDate, &currentSub.Status,
		&currentSub.Price, &currentSub.Currency, &currentSub.AutoRenew,
	)
	if err != nil {
		return fmt.Errorf("subscription not found: %w", err)
	}

	// 2. Get new plan details
	var newPlan models.SubscriptionPlan
	err = tx.QueryRow(`
		SELECT id, name, code, price_monthly, price_yearly, currency
		FROM subscription_plans
		WHERE id = $1 AND is_active = true
	`, newPlanID).Scan(
		&newPlan.ID, &newPlan.Name, &newPlan.Code,
		&newPlan.PriceMonthly, &newPlan.PriceYearly, &newPlan.Currency,
	)
	if err != nil {
		return fmt.Errorf("plan not found: %w", err)
	}

	// 3. Calculate new price based on billing cycle
	var newPrice float64
	if currentSub.BillingCycle == "monthly" {
		newPrice = newPlan.PriceMonthly
	} else {
		newPrice = newPlan.PriceYearly
	}

	// 4. Calculate proration (simplified - can be enhanced)
	var prorationAmount float64
	if currentSub.Status == "active" {
		// Calculate remaining days
		endDate, _ := time.Parse("2006-01-02", currentSub.EndDate)
		now := time.Now()
		remainingDays := int(endDate.Sub(now).Hours() / 24)
		
		var totalDays int
		if currentSub.BillingCycle == "monthly" {
			totalDays = 30
		} else {
			totalDays = 365
		}
		
		if remainingDays > 0 && totalDays > 0 {
			// Proration = (new_price - old_price) * (remaining_days / total_days)
			prorationAmount = (newPrice - currentSub.Price) * float64(remainingDays) / float64(totalDays)
		}
	}

	// 5. Update subscription (NOT create new)
	// If upgrading/downgrading from trial, change status to active
	// ALWAYS extend end_date from now (simpler and safer)
	newStatus := currentSub.Status
	now := time.Now()
	var newEndDate time.Time
	
	if currentSub.Status == "trial" {
		// Convert from trial to active
		newStatus = "active"
	}
	
	// Always extend from current date
	if currentSub.BillingCycle == "monthly" {
		newEndDate = now.AddDate(0, 1, 0) // Add 1 month from now
	} else {
		newEndDate = now.AddDate(1, 0, 0) // Add 1 year from now
	}
	
	_, err = tx.Exec(`
		UPDATE company_subscriptions
		SET plan_id = $1, price = $2, currency = $3, status = $4, end_date = $5, updated_at = CURRENT_TIMESTAMP
		WHERE id = $6
	`, newPlanID, newPrice, newPlan.Currency, newStatus, newEndDate.Format("2006-01-02"), subID)
	if err != nil {
		return fmt.Errorf("failed to update subscription: %w", err)
	}

	// 6. Log status change if status changed from trial to active
	if currentSub.Status == "trial" && newStatus == "active" {
		_, err = tx.Exec(`
			INSERT INTO subscription_status_history 
			(subscription_id, from_status, to_status, reason, changed_by)
			VALUES ($1, $2, $3, $4, $5)
		`, subID, "trial", "active", "Upgraded/Downgraded from trial", userID)
		if err != nil {
			return fmt.Errorf("failed to log status change: %w", err)
		}
	}

	// 7. Log to subscription_changes
	changeType := "upgrade"
	if newPrice < currentSub.Price {
		changeType = "downgrade"
	}

	_, err = tx.Exec(`
		INSERT INTO subscription_changes 
		(subscription_id, change_type, from_plan_id, to_plan_id, from_price, to_price, 
		 proration_amount, effective_date, reason, changed_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, subID, changeType, currentSub.PlanID, newPlanID, currentSub.Price, newPrice,
		prorationAmount, time.Now().Format("2006-01-02"), reason, userID)
	if err != nil {
		return fmt.Errorf("failed to log subscription change: %w", err)
	}

	// 8. Generate invoice for proration if needed
	if prorationAmount > 0 {
		invoiceService := NewInvoiceService(s.DB)
		_, err = invoiceService.AutoGenerateInvoice(tx, subID, "upgrade", prorationAmount)
		if err != nil {
			return fmt.Errorf("failed to generate invoice: %w", err)
		}
	}

	return tx.Commit()
}

// ChangeStatus - With state machine validation
func (s *SubscriptionService) ChangeStatus(subID uuid.UUID, newStatus string, reason string, userID uuid.UUID) error {
	tx, err := s.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Get current status
	var currentStatus string
	err = tx.QueryRow(`
		SELECT status FROM company_subscriptions WHERE id = $1
	`, subID).Scan(&currentStatus)
	if err != nil {
		return fmt.Errorf("subscription not found: %w", err)
	}

	// 2. Validate transition with StateMachine
	if !s.StateMachine.CanTransition(models.SubscriptionStatus(currentStatus), models.SubscriptionStatus(newStatus)) {
		return fmt.Errorf("invalid status transition from '%s' to '%s'", currentStatus, newStatus)
	}

	// 3. Update status fields
	now := time.Now()
	_, err = tx.Exec(`
		UPDATE company_subscriptions
		SET status = $1, previous_status = $2, status_changed_at = $3, 
		    status_changed_by = $4, status_reason = $5, updated_at = $6
		WHERE id = $7
	`, newStatus, currentStatus, now, userID, reason, now, subID)
	if err != nil {
		return fmt.Errorf("failed to update status: %w", err)
	}

	// 4. Log to subscription_status_history
	_, err = tx.Exec(`
		INSERT INTO subscription_status_history 
		(subscription_id, from_status, to_status, reason, changed_by)
		VALUES ($1, $2, $3, $4, $5)
	`, subID, currentStatus, newStatus, reason, userID)
	if err != nil {
		return fmt.Errorf("failed to log status history: %w", err)
	}

	return tx.Commit()
}

// ConvertTrialToPaid - Auto-convert trial to paid
func (s *SubscriptionService) ConvertTrialToPaid(subID uuid.UUID) error {
	tx, err := s.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Get subscription details
	var sub models.CompanySubscription
	var planID uuid.UUID
	err = tx.QueryRow(`
		SELECT id, company_id, plan_id, status, trial_end_date, default_payment_method_id
		FROM company_subscriptions
		WHERE id = $1
	`, subID).Scan(&sub.ID, &sub.CompanyID, &planID, &sub.Status, &sub.TrialEndDate, &sub.DefaultPaymentMethodID)
	if err != nil {
		return fmt.Errorf("subscription not found: %w", err)
	}

	if sub.Status != "trial" {
		return errors.New("subscription is not in trial status")
	}

	// 2. Check trial_conversion_rules
	var rule models.TrialConversionRule
	err = tx.QueryRow(`
		SELECT auto_convert, require_payment_method
		FROM trial_conversion_rules
		WHERE plan_id = $1 AND is_active = true
	`, planID).Scan(&rule.AutoConvert, &rule.RequirePaymentMethod)
	if err != nil {
		// No rule found, use defaults
		rule.AutoConvert = true
		rule.RequirePaymentMethod = false
	}

	// 3. Check payment_method exists (if required)
	if rule.RequirePaymentMethod && sub.DefaultPaymentMethodID == nil {
		return errors.New("payment method required for trial conversion")
	}

	// 4. Generate invoice
	invoiceService := NewInvoiceService(s.DB)
	invoice, err := invoiceService.AutoGenerateInvoice(tx, subID, "trial_conversion", 0)
	if err != nil {
		return fmt.Errorf("failed to generate invoice: %w", err)
	}

	// 5. Charge payment method (if auto_convert and payment method exists)
	if rule.AutoConvert && sub.DefaultPaymentMethodID != nil {
		paymentService := NewPaymentService(s.DB)
		err = paymentService.ProcessPayment(tx, invoice.ID, "vnpay", sub.DefaultPaymentMethodID)
		if err != nil {
			// Don't fail conversion, just log
			fmt.Printf("Failed to charge payment method: %v\n", err)
		}
	}

	// 6. Update status to 'active'
	_, err = tx.Exec(`
		UPDATE company_subscriptions
		SET status = 'active', previous_status = 'trial', 
		    status_changed_at = CURRENT_TIMESTAMP, status_reason = 'Trial converted to paid',
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
	`, subID)
	if err != nil {
		return fmt.Errorf("failed to update status: %w", err)
	}

	// 7. Log status history
	_, err = tx.Exec(`
		INSERT INTO subscription_status_history 
		(subscription_id, from_status, to_status, reason)
		VALUES ($1, 'trial', 'active', 'Trial converted to paid')
	`, subID)
	if err != nil {
		return fmt.Errorf("failed to log status history: %w", err)
	}

	return tx.Commit()
}

// GetSubscriptionHistory returns status change history
func (s *SubscriptionService) GetSubscriptionHistory(subID uuid.UUID) ([]models.SubscriptionStatusHistory, error) {
	rows, err := s.DB.Query(`
		SELECT id, subscription_id, from_status, to_status, reason, changed_by, metadata, created_at
		FROM subscription_status_history
		WHERE subscription_id = $1
		ORDER BY created_at DESC
	`, subID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []models.SubscriptionStatusHistory
	for rows.Next() {
		var h models.SubscriptionStatusHistory
		err := rows.Scan(&h.ID, &h.SubscriptionID, &h.FromStatus, &h.ToStatus, 
			&h.Reason, &h.ChangedBy, &h.Metadata, &h.CreatedAt)
		if err != nil {
			continue
		}
		history = append(history, h)
	}

	return history, nil
}

// GetSubscriptionChanges returns plan change history
func (s *SubscriptionService) GetSubscriptionChanges(subID uuid.UUID) ([]models.SubscriptionChange, error) {
	rows, err := s.DB.Query(`
		SELECT id, subscription_id, change_type, from_plan_id, to_plan_id, 
		       from_price, to_price, proration_amount, effective_date, reason, 
		       changed_by, metadata, created_at
		FROM subscription_changes
		WHERE subscription_id = $1
		ORDER BY created_at DESC
	`, subID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var changes []models.SubscriptionChange
	for rows.Next() {
		var c models.SubscriptionChange
		err := rows.Scan(&c.ID, &c.SubscriptionID, &c.ChangeType, &c.FromPlanID, 
			&c.ToPlanID, &c.FromPrice, &c.ToPrice, &c.ProrationAmount, 
			&c.EffectiveDate, &c.Reason, &c.ChangedBy, &c.Metadata, &c.CreatedAt)
		if err != nil {
			continue
		}
		changes = append(changes, c)
	}

	return changes, nil
}
