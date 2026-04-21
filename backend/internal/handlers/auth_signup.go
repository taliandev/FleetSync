package handlers

import (
	"database/sql"
	"net/http"
	"strings"
	"time"

	"slog-backend/internal/auth"
	"slog-backend/internal/services"
	"slog-backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type SignupHandler struct {
	DB                  *sql.DB
	SubscriptionService *services.SubscriptionService
	InvoiceService      *services.InvoiceService
}

func NewSignupHandler(db *sql.DB) *SignupHandler {
	return &SignupHandler{
		DB:                  db,
		SubscriptionService: services.NewSubscriptionService(db),
		InvoiceService:      services.NewInvoiceService(db),
	}
}

// SignupTrial handles self-service trial signup
func (h *SignupHandler) SignupTrial(c *gin.Context) {
	var req struct {
		CompanyName string `json:"company_name" binding:"required"`
		Email       string `json:"email" binding:"required,email"`
		Password    string `json:"password" binding:"required,min=8"`
		FullName    string `json:"full_name" binding:"required"`
		Phone       string `json:"phone"`
		PlanCode    string `json:"plan_code"` // Optional, defaults to "starter"
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Default to starter plan if not specified
	if req.PlanCode == "" {
		req.PlanCode = "starter"
	}

	// Normalize email (lowercase, trim) for consistent storage
	req.Email = utils.NormalizeEmail(req.Email)

	// Validate email format
	if !utils.ValidateEmail(req.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid email format"})
		return
	}

	// Log request
	println("[SignupTrial] Starting signup for:", req.Email, "plan:", req.PlanCode)

	tx, err := h.DB.Begin()
	if err != nil {
		println("[SignupTrial] Failed to begin transaction:", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error", "details": err.Error()})
		return
	}
	defer tx.Rollback()

	// 1. Check if email already exists
	var existingEmail string
	err = tx.QueryRow("SELECT email FROM users WHERE email = $1", req.Email).Scan(&existingEmail)
	if err == nil {
		println("[SignupTrial] Email already exists:", req.Email)
		c.JSON(http.StatusConflict, gin.H{"error": "Email already registered"})
		return
	}

	println("[SignupTrial] Email check passed")

	// 2. Get plan details
	var planID uuid.UUID
	var planName string
	var priceMonthly float64
	var currency string
	err = tx.QueryRow(`
		SELECT id, name, price_monthly, currency
		FROM subscription_plans
		WHERE code = $1 AND is_active = true AND is_public = true
	`, req.PlanCode).Scan(&planID, &planName, &priceMonthly, &currency)
	if err != nil {
		println("[SignupTrial] Failed to get plan:", err.Error())
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid plan code",
			"details": err.Error(),
		})
		return
	}

	println("[SignupTrial] Plan found:", planName, "price:", priceMonthly, "currency:", currency)

	// 3. Create company
	var companyID uuid.UUID
	// Generate company code from name (e.g., "Test Company" -> "TEST-COMPANY")
	companyCode := strings.ToUpper(strings.ReplaceAll(req.CompanyName, " ", "-"))
	// Add random suffix to ensure uniqueness
	companyCode = companyCode + "-" + uuid.New().String()[:8]
	
	err = tx.QueryRow(`
		INSERT INTO companies (name, code, status, subscription_status)
		VALUES ($1, $2, 'active', 'trial')
		RETURNING id
	`, req.CompanyName, companyCode).Scan(&companyID)
	if err != nil {
		println("[SignupTrial] Failed to create company:", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create company", "details": err.Error()})
		return
	}

	println("[SignupTrial] Company created:", companyID.String())

	// 4. Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// 5. Create user with company_admin role
	var userID uuid.UUID
	err = tx.QueryRow(`
		INSERT INTO users (email, password_hash, full_name, phone, role, company_id, status)
		VALUES ($1, $2, $3, $4, 'company_admin', $5, 'active')
		RETURNING id
	`, req.Email, string(hashedPassword), req.FullName, req.Phone, companyID).Scan(&userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	// 6. Get trial conversion rules
	var trialDays int
	err = tx.QueryRow(`
		SELECT trial_days FROM trial_conversion_rules
		WHERE plan_id = $1 AND is_active = true
	`, planID).Scan(&trialDays)
	if err != nil {
		trialDays = 14 // Default 14 days
	}

	// 7. Create trial subscription
	startDate := time.Now().Format("2006-01-02")
	endDate := time.Now().AddDate(0, 1, 0).Format("2006-01-02") // 1 month from now
	trialEndDate := time.Now().AddDate(0, 0, trialDays).Format("2006-01-02")

	var subscriptionID uuid.UUID
	err = tx.QueryRow(`
		INSERT INTO company_subscriptions 
		(company_id, plan_id, billing_cycle, start_date, end_date, trial_end_date, 
		 status, price, currency, auto_renew)
		VALUES ($1, $2, 'monthly', $3, $4, $5, 'trial', $6, $7, true)
		RETURNING id
	`, companyID, planID, startDate, endDate, trialEndDate, priceMonthly, currency).Scan(&subscriptionID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create subscription",
			"details": err.Error(), // Add error details for debugging
		})
		return
	}

	// 8. Log subscription status history
	_, err = tx.Exec(`
		INSERT INTO subscription_status_history 
		(subscription_id, from_status, to_status, reason, changed_by)
		VALUES ($1, NULL, 'trial', 'Trial signup', $2)
	`, subscriptionID, userID)
	if err != nil {
		println("[SignupTrial] Failed to log history:", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to log history", "details": err.Error()})
		return
	}

	println("[SignupTrial] Status history logged")

	// 9. Commit transaction
	if err := tx.Commit(); err != nil {
		println("[SignupTrial] Failed to commit:", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to complete signup", "details": err.Error()})
		return
	}

	println("[SignupTrial] Transaction committed successfully")

	// 10. Generate JWT token for auto-login
	token, err := auth.GenerateTokenWithCompany(
		userID,
		req.Email,
		"company_admin",
		&companyID,
		[]uuid.UUID{}, // No warehouse IDs for company_admin
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	// 11. Set httpOnly cookie for secure token storage
	maxAge := 24 * 60 * 60 // 24 hours in seconds
	c.SetCookie(
		"token",  // name
		token,    // value
		maxAge,   // maxAge (seconds)
		"/",      // path
		"",       // domain (empty = current domain)
		false,    // secure (set to true in production with HTTPS)
		true,     // httpOnly (prevents JavaScript access)
	)

	// 12. TODO: Send welcome email with trial details
	// sendWelcomeEmail(req.Email, req.FullName, planName, trialDays)

	// 13. Return response with user object for frontend
	c.JSON(http.StatusCreated, gin.H{
		"message": "Trial account created successfully",
		"user": gin.H{
			"id":         userID,
			"email":      req.Email,
			"full_name":  req.FullName,
			"phone":      req.Phone,
			"role":       "company_admin",
			"company_id": companyID,
			"status":     "active",
		},
		"company_id":      companyID,
		"subscription_id": subscriptionID,
		"trial_days":      trialDays,
		"trial_end_date":  trialEndDate,
		"plan":            planName,
		"token":           token, // Return token for backward compatibility
	})
}

// GetPublicPlans returns public subscription plans for signup page
func (h *SignupHandler) GetPublicPlans(c *gin.Context) {
	rows, err := h.DB.Query(`
		SELECT id, name, code, description, price_monthly, price_yearly, currency,
		       max_trips_per_month, max_drivers, max_vehicles, max_warehouses, 
		       max_users, storage_gb, features
		FROM subscription_plans
		WHERE is_active = true AND is_public = true
		ORDER BY sort_order, price_monthly
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch plans"})
		return
	}
	defer rows.Close()

	type Plan struct {
		ID               string   `json:"id"`
		Name             string   `json:"name"`
		Code             string   `json:"code"`
		Description      *string  `json:"description"`
		PriceMonthly     float64  `json:"price_monthly"`
		PriceYearly      float64  `json:"price_yearly"`
		Currency         string   `json:"currency"`
		MaxTripsPerMonth int      `json:"max_trips_per_month"`
		MaxDrivers       int      `json:"max_drivers"`
		MaxVehicles      int      `json:"max_vehicles"`
		MaxWarehouses    int      `json:"max_warehouses"`
		MaxUsers         int      `json:"max_users"`
		StorageGB        int      `json:"storage_gb"`
		Features         *string  `json:"features"`
	}

	var plans []Plan
	for rows.Next() {
		var p Plan
		err := rows.Scan(&p.ID, &p.Name, &p.Code, &p.Description, &p.PriceMonthly, 
			&p.PriceYearly, &p.Currency, &p.MaxTripsPerMonth, &p.MaxDrivers, 
			&p.MaxVehicles, &p.MaxWarehouses, &p.MaxUsers, &p.StorageGB, &p.Features)
		if err != nil {
			continue
		}
		plans = append(plans, p)
	}

	c.JSON(http.StatusOK, plans)
}
