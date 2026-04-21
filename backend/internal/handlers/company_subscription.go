package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CompanySubscriptionHandler struct {
	DB *sql.DB
}

// GetCompanySubscriptions retrieves subscriptions (admin sees all, company_admin sees own)
func (h *CompanySubscriptionHandler) GetCompanySubscriptions(c *gin.Context) {
	userRole := c.GetString("userRole")
	
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	companyID := c.Query("company_id")
	status := c.Query("status")

	query := `
		SELECT cs.id, cs.company_id, cs.plan_id, cs.billing_cycle,
		       cs.start_date, cs.end_date, cs.trial_end_date, cs.status,
		       cs.price, cs.currency, cs.auto_renew, cs.cancelled_at,
		       cs.cancellation_reason, cs.created_at, cs.updated_at,
		       sp.id, sp.name, sp.code, sp.description, sp.price_monthly, sp.price_yearly,
		       sp.max_trips_per_month, sp.max_drivers, sp.max_vehicles,
		       sp.max_warehouses, sp.max_users, sp.storage_gb, sp.features
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON cs.plan_id = sp.id
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Role-based filtering with proper UUID
	if userRole == "company_admin" && userCompanyID != nil {
		query += fmt.Sprintf(" AND cs.company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	} else if companyID != "" {
		companyUUID, err := uuid.Parse(companyID)
		if err == nil {
			query += fmt.Sprintf(" AND cs.company_id = $%d", argPos)
			args = append(args, companyUUID)
			argPos++
		}
	}

	if status != "" {
		query += fmt.Sprintf(" AND cs.status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += " ORDER BY cs.created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch subscriptions"})
		return
	}
	defer rows.Close()

	subscriptions := []models.CompanySubscription{}
	for rows.Next() {
		var sub models.CompanySubscription
		var plan models.SubscriptionPlan
		
		err := rows.Scan(
			&sub.ID, &sub.CompanyID, &sub.PlanID, &sub.BillingCycle,
			&sub.StartDate, &sub.EndDate, &sub.TrialEndDate, &sub.Status,
			&sub.Price, &sub.Currency, &sub.AutoRenew, &sub.CancelledAt,
			&sub.CancellationReason, &sub.CreatedAt, &sub.UpdatedAt,
			&plan.ID, &plan.Name, &plan.Code, &plan.Description,
			&plan.PriceMonthly, &plan.PriceYearly,
			&plan.MaxTripsPerMonth, &plan.MaxDrivers, &plan.MaxVehicles,
			&plan.MaxWarehouses, &plan.MaxUsers, &plan.StorageGB, &plan.Features,
		)
		if err != nil {
			continue
		}
		sub.Plan = &plan
		subscriptions = append(subscriptions, sub)
	}

	c.JSON(http.StatusOK, subscriptions)
}

// GetCurrentSubscription gets the active subscription for a company
func (h *CompanySubscriptionHandler) GetCurrentSubscription(c *gin.Context) {
	companyID := c.Param("company_id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	// Check permission
	userRole := c.GetString("userRole")
	
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userRole == "company_admin" && userCompanyID != nil && *userCompanyID != companyUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied"})
		return
	}

	var sub models.CompanySubscription
	var plan models.SubscriptionPlan

	query := `
		SELECT cs.id, cs.company_id, cs.plan_id, cs.billing_cycle,
		       cs.start_date, cs.end_date, cs.trial_end_date, cs.status,
		       cs.price, cs.currency, cs.auto_renew, cs.cancelled_at,
		       cs.cancellation_reason, cs.created_at, cs.updated_at,
		       sp.id, sp.name, sp.code, sp.description, sp.price_monthly, sp.price_yearly,
		       sp.max_trips_per_month, sp.max_drivers, sp.max_vehicles,
		       sp.max_warehouses, sp.max_users, sp.storage_gb, sp.features
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON cs.plan_id = sp.id
		WHERE cs.company_id = $1 AND cs.status IN ('trial', 'active')
		ORDER BY cs.created_at DESC
		LIMIT 1
	`

	err = h.DB.QueryRow(query, companyUUID).Scan(
		&sub.ID, &sub.CompanyID, &sub.PlanID, &sub.BillingCycle,
		&sub.StartDate, &sub.EndDate, &sub.TrialEndDate, &sub.Status,
		&sub.Price, &sub.Currency, &sub.AutoRenew, &sub.CancelledAt,
		&sub.CancellationReason, &sub.CreatedAt, &sub.UpdatedAt,
		&plan.ID, &plan.Name, &plan.Code, &plan.Description,
		&plan.PriceMonthly, &plan.PriceYearly,
		&plan.MaxTripsPerMonth, &plan.MaxDrivers, &plan.MaxVehicles,
		&plan.MaxWarehouses, &plan.MaxUsers, &plan.StorageGB, &plan.Features,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "No active subscription found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	sub.Plan = &plan
	c.JSON(http.StatusOK, sub)
}

// CreateSubscription creates a new subscription
func (h *CompanySubscriptionHandler) CreateSubscription(c *gin.Context) {
	var req struct {
		CompanyID    string `json:"company_id" binding:"required"`
		PlanID       string `json:"plan_id" binding:"required"`
		BillingCycle string `json:"billing_cycle" binding:"required"`
		StartDate    string `json:"start_date"`
		IsTrial      bool   `json:"is_trial"`
		TrialDays    int    `json:"trial_days"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	companyUUID, err := uuid.Parse(req.CompanyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	planUUID, err := uuid.Parse(req.PlanID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	// Get plan details
	var plan models.SubscriptionPlan
	err = h.DB.QueryRow(`
		SELECT price_monthly, price_yearly FROM subscription_plans WHERE id = $1
	`, planUUID).Scan(&plan.PriceMonthly, &plan.PriceYearly)
	
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Plan not found"})
		return
	}

	// Calculate dates and price
	startDate := req.StartDate
	if startDate == "" {
		startDate = time.Now().Format("2006-01-02")
	}

	start, _ := time.Parse("2006-01-02", startDate)
	var endDate time.Time
	var price float64

	if req.BillingCycle == "monthly" {
		endDate = start.AddDate(0, 1, 0)
		price = plan.PriceMonthly
	} else {
		endDate = start.AddDate(1, 0, 0)
		price = plan.PriceYearly
	}

	status := "active"
	var trialEndDate *string
	if req.IsTrial {
		status = "trial"
		trialDays := req.TrialDays
		if trialDays == 0 {
			trialDays = 14 // Default 14 days
		}
		trial := start.AddDate(0, 0, trialDays).Format("2006-01-02")
		trialEndDate = &trial
	}

	query := `
		INSERT INTO company_subscriptions (company_id, plan_id, billing_cycle, start_date, end_date, trial_end_date, status, price, currency)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at, updated_at
	`

	var sub models.CompanySubscription
	err = h.DB.QueryRow(query,
		companyUUID, planUUID, req.BillingCycle, startDate, endDate.Format("2006-01-02"),
		trialEndDate, status, price, "VND",
	).Scan(&sub.ID, &sub.CreatedAt, &sub.UpdatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create subscription"})
		return
	}

	sub.CompanyID = companyUUID
	sub.PlanID = planUUID
	sub.BillingCycle = req.BillingCycle
	sub.StartDate = startDate
	sub.EndDate = endDate.Format("2006-01-02")
	sub.TrialEndDate = trialEndDate
	sub.Status = status
	sub.Price = price
	sub.Currency = "VND"

	c.JSON(http.StatusCreated, sub)
}

// CancelSubscription cancels a subscription
func (h *CompanySubscriptionHandler) CancelSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	var req struct {
		Reason string `json:"reason"`
	}
	c.ShouldBindJSON(&req)

	query := `
		UPDATE company_subscriptions
		SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP, cancellation_reason = $1, auto_renew = false, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2 AND status IN ('trial', 'active')
	`

	result, err := h.DB.Exec(query, req.Reason, subUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cancel subscription"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found or already cancelled"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Subscription cancelled successfully"})
}

// SuspendSubscription suspends a subscription (admin only)
func (h *CompanySubscriptionHandler) SuspendSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	result, err := h.DB.Exec(`
		UPDATE company_subscriptions
		SET status = 'suspended', updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
	`, subUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to suspend subscription"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Subscription suspended successfully"})
}

// ReactivateSubscription reactivates a suspended subscription (admin only)
func (h *CompanySubscriptionHandler) ReactivateSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	result, err := h.DB.Exec(`
		UPDATE company_subscriptions
		SET status = 'active', updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND status = 'suspended'
	`, subUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reactivate subscription"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found or not suspended"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Subscription reactivated successfully"})
}
