package handlers

import (
	"net/http"

	"payment-service/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type PaymentHandler struct {
	paymentService *services.PaymentService
	balanceService *services.BalanceService
}

func NewPaymentHandler(paymentService *services.PaymentService, balanceService *services.BalanceService) *PaymentHandler {
	return &PaymentHandler{
		paymentService: paymentService,
		balanceService: balanceService,
	}
}

// Checkout tạo payment session
func (h *PaymentHandler) Checkout(c *gin.Context) {
	var req struct {
		CompanyID      string            `json:"company_id" binding:"required"`
		SubscriptionID *string           `json:"subscription_id"`
		Amount         float64           `json:"amount" binding:"required"`
		PaymentType    string            `json:"payment_type" binding:"required"`
		Description    string            `json:"description"`
		IdempotencyKey string            `json:"idempotency_key" binding:"required"`
		Metadata       map[string]string `json:"metadata"` // Add metadata support
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	// Parse UUIDs
	companyID, err := uuid.Parse(req.CompanyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID: " + err.Error()})
		return
	}

	var subscriptionID *uuid.UUID
	if req.SubscriptionID != nil {
		subID, err := uuid.Parse(*req.SubscriptionID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid subscription ID: " + err.Error()})
			return
		}
		subscriptionID = &subID
	}

	// Convert amount to decimal
	amount := decimal.NewFromFloat(req.Amount)

	// Get client IP
	ipAddr := c.ClientIP()

	// Create checkout with metadata
	payment, paymentURL, err := h.paymentService.CreateCheckout(
		companyID,
		subscriptionID,
		amount,
		req.PaymentType,
		req.Description,
		req.IdempotencyKey,
		ipAddr,
		req.Metadata, // Pass metadata
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create checkout: " + err.Error()})
		return
	}

	// Convert decimal to float64 for JSON response
	amountFloat, _ := payment.Amount.Float64()

	c.JSON(http.StatusOK, gin.H{
		"payment_id":  payment.ID.String(),
		"payment_url": paymentURL,
		"amount":      amountFloat,
		"status":      payment.Status,
	})
}

// VNPayWebhook xử lý webhook từ VNPay
func (h *PaymentHandler) VNPayWebhook(c *gin.Context) {
	// Get all query parameters
	params := make(map[string]string)
	for key, values := range c.Request.URL.Query() {
		if len(values) > 0 {
			params[key] = values[0]
		}
	}

	// Handle webhook
	err := h.paymentService.HandleWebhook(params)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Webhook processed successfully"})
}

// GetPayment lấy thông tin payment
func (h *PaymentHandler) GetPayment(c *gin.Context) {
	paymentID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment ID"})
		return
	}

	payment, err := h.paymentService.GetPayment(paymentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, payment)
}

// GetBalance lấy balance của company
func (h *PaymentHandler) GetBalance(c *gin.Context) {
	companyID, err := uuid.Parse(c.Param("company_id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	balance, err := h.balanceService.GetBalance(companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if balance == nil {
		c.JSON(http.StatusOK, gin.H{
			"company_id": companyID,
			"balance":    0,
			"currency":   "VND",
		})
		return
	}

	c.JSON(http.StatusOK, balance)
}

// GetBalanceTransactions lấy lịch sử transactions
func (h *PaymentHandler) GetBalanceTransactions(c *gin.Context) {
	companyID, err := uuid.Parse(c.Param("company_id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	limit := 50 // Default limit
	transactions, err := h.balanceService.GetTransactions(companyID, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, transactions)
}

// Health check
func (h *PaymentHandler) Health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "healthy",
		"service": "payment-service",
	})
}
