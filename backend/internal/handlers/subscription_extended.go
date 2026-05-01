package handlers

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"

	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type SubscriptionExtendedHandler struct {
	DB                  *sql.DB
	SubscriptionService *services.SubscriptionService
	InvoiceService      *services.InvoiceService
	PaymentService      *services.PaymentService
}

func NewSubscriptionExtendedHandler(db *sql.DB) *SubscriptionExtendedHandler {
	return &SubscriptionExtendedHandler{
		DB:                  db,
		SubscriptionService: services.NewSubscriptionService(db),
		InvoiceService:      services.NewInvoiceService(db),
		PaymentService:      services.NewPaymentService(db),
	}
}

// UpgradeSubscription - Redirect to Payment Service
func (h *SubscriptionExtendedHandler) UpgradeSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	var req struct {
		NewPlanID string `json:"new_plan_id" binding:"required"`
		Reason    string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	newPlanUUID, err := uuid.Parse(req.NewPlanID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	// Get user company ID
	userCompanyID, exists := c.Get("userCompanyID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Company ID not found"})
		return
	}
	companyID := userCompanyID.(uuid.UUID)

	// Get current subscription
	var currentSub struct {
		PlanID uuid.UUID
		Price  float64
	}
	err = h.DB.QueryRow(`
		SELECT plan_id, price FROM company_subscriptions WHERE id = $1
	`, subUUID).Scan(&currentSub.PlanID, &currentSub.Price)
	
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found"})
		return
	}

	// Get new plan price
	var newPlanPrice float64
	var newPlanName string
	err = h.DB.QueryRow(`
		SELECT price_monthly, name FROM subscription_plans WHERE id = $1
	`, newPlanUUID).Scan(&newPlanPrice, &newPlanName)
	
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Plan not found"})
		return
	}

	// Call Payment Service
	paymentServiceURL := os.Getenv("PAYMENT_SERVICE_URL")
	if paymentServiceURL == "" {
		paymentServiceURL = "http://localhost:8081"
	}

	checkoutReq := map[string]interface{}{
		"company_id":      companyID.String(),
		"subscription_id": subID,
		"amount":          newPlanPrice,
		"payment_type":    "upgrade",
		"description":     fmt.Sprintf("Upgrade to %s plan", newPlanName),
		"idempotency_key": uuid.New().String(),
		"metadata": map[string]string{
			"new_plan_id": req.NewPlanID,
			"old_plan_id": currentSub.PlanID.String(),
		},
	}

	jsonData, _ := json.Marshal(checkoutReq)
	
	resp, err := http.Post(
		paymentServiceURL+"/api/payments/checkout",
		"application/json",
		bytes.NewBuffer(jsonData),
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create payment: " + err.Error()})
		return
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	
	// Log response for debugging
	fmt.Printf("Payment Service Response Status: %d\n", resp.StatusCode)
	fmt.Printf("Payment Service Response Body: %s\n", string(body))
	
	// Check if payment service returned an error
	if resp.StatusCode != http.StatusOK {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Payment service error",
			"details": string(body),
		})
		return
	}
	
	var result struct {
		PaymentID  string  `json:"payment_id"`
		PaymentURL string  `json:"payment_url"`
		Amount     float64 `json:"amount"`
		Status     string  `json:"status"`
	}
	
	if err := json.Unmarshal(body, &result); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to parse payment response",
			"details": err.Error(),
			"body": string(body),
		})
		return
	}

	// Store new_plan_id temporarily for callback
	// TODO: Store in Redis or session for production
	
	c.JSON(http.StatusOK, gin.H{
		"payment_url":     result.PaymentURL,
		"payment_id":      result.PaymentID,
		"amount":          result.Amount,
		"new_plan_id":     req.NewPlanID,
		"subscription_id": subID,
		"message":         "Redirect to payment gateway",
	})
}

// DowngradeSubscription downgrades a subscription to a new plan
func (h *SubscriptionExtendedHandler) DowngradeSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	var req struct {
		NewPlanID string `json:"new_plan_id" binding:"required"`
		Reason    string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	newPlanUUID, err := uuid.Parse(req.NewPlanID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found"})
		return
	}
	userUUID := userID.(uuid.UUID)

	// Use same UpdateSubscription method (it handles both upgrade and downgrade)
	err = h.SubscriptionService.UpdateSubscription(subUUID, newPlanUUID, userUUID, req.Reason)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Subscription downgraded successfully",
		"subscription_id": subID,
	})
}

// PaymentCallback - Handle callback from Payment Service after successful payment
func (h *SubscriptionExtendedHandler) PaymentCallback(c *gin.Context) {
	var req struct {
		PaymentID      string `json:"payment_id" binding:"required"`
		SubscriptionID string `json:"subscription_id" binding:"required"`
		NewPlanID      string `json:"new_plan_id" binding:"required"`
		Status         string `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Only process if payment succeeded
	if req.Status != "succeeded" {
		c.JSON(http.StatusOK, gin.H{"message": "Payment not succeeded, no action taken"})
		return
	}

	subUUID, err := uuid.Parse(req.SubscriptionID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	newPlanUUID, err := uuid.Parse(req.NewPlanID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found"})
		return
	}
	userUUID := userID.(uuid.UUID)

	// Update subscription
	err = h.SubscriptionService.UpdateSubscription(subUUID, newPlanUUID, userUUID, "Payment completed")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Subscription updated successfully",
	})
}

// ChangeSubscriptionStatus changes subscription status with validation
func (h *SubscriptionExtendedHandler) ChangeSubscriptionStatus(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	var req struct {
		NewStatus string `json:"new_status" binding:"required"`
		Reason    string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found"})
		return
	}
	userUUID := userID.(uuid.UUID)

	// Change status using service (with state machine validation)
	err = h.SubscriptionService.ChangeStatus(subUUID, req.NewStatus, req.Reason, userUUID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Subscription status changed successfully",
		"new_status": req.NewStatus,
	})
}

// RenewSubscription extends the end_date by one billing cycle (Admin only)
func (h *SubscriptionExtendedHandler) RenewSubscription(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	// Get subscription details
	var billingCycle string
	var currentEndDate string
	err = h.DB.QueryRow(`
		SELECT billing_cycle, end_date
		FROM company_subscriptions
		WHERE id = $1
	`, subUUID).Scan(&billingCycle, &currentEndDate)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found"})
		return
	}

	// Calculate new end_date
	var newEndDate string
	if billingCycle == "monthly" {
		newEndDate = "CURRENT_DATE + INTERVAL '1 month'"
	} else {
		newEndDate = "CURRENT_DATE + INTERVAL '1 year'"
	}

	// Update end_date
	_, err = h.DB.Exec(`
		UPDATE company_subscriptions
		SET end_date = `+newEndDate+`, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
	`, subUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to renew subscription"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Subscription renewed successfully",
		"subscription_id": subID,
	})
}

// GetSubscriptionHistory returns status change history
func (h *SubscriptionExtendedHandler) GetSubscriptionHistory(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	history, err := h.SubscriptionService.GetSubscriptionHistory(subUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get history"})
		return
	}

	c.JSON(http.StatusOK, history)
}

// GetSubscriptionChanges returns plan change history
func (h *SubscriptionExtendedHandler) GetSubscriptionChanges(c *gin.Context) {
	subID := c.Param("id")
	subUUID, err := uuid.Parse(subID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID"})
		return
	}

	changes, err := h.SubscriptionService.GetSubscriptionChanges(subUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get changes"})
		return
	}

	c.JSON(http.StatusOK, changes)
}

// InitiatePayment creates a payment URL for an invoice
func (h *SubscriptionExtendedHandler) InitiatePayment(c *gin.Context) {
	invoiceID := c.Param("id")
	invoiceUUID, err := uuid.Parse(invoiceID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid invoice ID"})
		return
	}

	var req struct {
		ProviderCode string `json:"provider_code" binding:"required"`
		ReturnURL    string `json:"return_url" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Create payment URL
	paymentURL, err := h.PaymentService.CreatePaymentURL(invoiceUUID, req.ProviderCode, req.ReturnURL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"payment_url": paymentURL,
		"provider": req.ProviderCode,
	})
}

// VNPayCallback handles VNPay payment callback
func (h *SubscriptionExtendedHandler) VNPayCallback(c *gin.Context) {
	// Get all query parameters
	params := make(map[string]string)
	for key, values := range c.Request.URL.Query() {
		if len(values) > 0 {
			params[key] = values[0]
		}
	}

	// Handle callback
	err := h.PaymentService.HandleCallback("vnpay", params)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Payment processed successfully"})
}

// GetPaymentProviders returns list of active payment providers
func (h *SubscriptionExtendedHandler) GetPaymentProviders(c *gin.Context) {
	rows, err := h.DB.Query(`
		SELECT id, name, code, provider_type, supported_currencies, supported_methods
		FROM payment_providers
		WHERE is_active = true
		ORDER BY name
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch providers"})
		return
	}
	defer rows.Close()

	type Provider struct {
		ID                  string   `json:"id"`
		Name                string   `json:"name"`
		Code                string   `json:"code"`
		ProviderType        string   `json:"provider_type"`
		SupportedCurrencies []string `json:"supported_currencies"`
		SupportedMethods    []string `json:"supported_methods"`
	}

	var providers []Provider
	for rows.Next() {
		var p Provider
		err := rows.Scan(&p.ID, &p.Name, &p.Code, &p.ProviderType, 
			&p.SupportedCurrencies, &p.SupportedMethods)
		if err != nil {
			continue
		}
		providers = append(providers, p)
	}

	c.JSON(http.StatusOK, providers)
}

// GetPaymentMethods returns saved payment methods for a company
func (h *SubscriptionExtendedHandler) GetPaymentMethods(c *gin.Context) {
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userCompanyID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Company ID required"})
		return
	}

	methods, err := h.PaymentService.GetPaymentMethods(*userCompanyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payment methods"})
		return
	}

	c.JSON(http.StatusOK, methods)
}

// AddPaymentMethod adds a new payment method
func (h *SubscriptionExtendedHandler) AddPaymentMethod(c *gin.Context) {
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userCompanyID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Company ID required"})
		return
	}

	var req struct {
		ProviderID    string `json:"provider_id" binding:"required"`
		MethodType    string `json:"method_type" binding:"required"`
		ProviderToken string `json:"provider_token" binding:"required"`
		IsDefault     bool   `json:"is_default"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	providerUUID, err := uuid.Parse(req.ProviderID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid provider ID"})
		return
	}

	method, err := h.PaymentService.AddPaymentMethod(*userCompanyID, providerUUID, 
		req.MethodType, req.ProviderToken, req.IsDefault)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, method)
}

// DeletePaymentMethod removes a payment method
func (h *SubscriptionExtendedHandler) DeletePaymentMethod(c *gin.Context) {
	methodID := c.Param("id")
	methodUUID, err := uuid.Parse(methodID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid method ID"})
		return
	}

	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userCompanyID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Company ID required"})
		return
	}

	// Soft delete (set is_active = false)
	result, err := h.DB.Exec(`
		UPDATE payment_methods
		SET is_active = false, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND company_id = $2
	`, methodUUID, *userCompanyID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete payment method"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Payment method not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Payment method deleted successfully"})
}
