package services

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"payment-service/internal/gateways"
	"payment-service/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type PaymentService struct {
	db            *sql.DB
	vnpayGateway  *gateways.VNPayGateway
	balanceService *BalanceService
}

func NewPaymentService(db *sql.DB, vnpayGateway *gateways.VNPayGateway) *PaymentService {
	return &PaymentService{
		db:            db,
		vnpayGateway:  vnpayGateway,
		balanceService: NewBalanceService(db),
	}
}

// CreateCheckout tạo payment session và trả về URL thanh toán
func (s *PaymentService) CreateCheckout(
	companyID uuid.UUID,
	subscriptionID *uuid.UUID,
	amount decimal.Decimal,
	paymentType string,
	description string,
	idempotencyKey string,
	ipAddr string,
	metadata map[string]string,
) (*models.Payment, string, error) {
	// Log for debugging
	fmt.Printf("CreateCheckout called: company=%s, amount=%s, type=%s\n", 
		companyID.String(), amount.String(), paymentType)

	// 1. Check idempotency
	existingPayment, err := s.getPaymentByIdempotencyKey(idempotencyKey)
	if err == nil && existingPayment != nil {
		fmt.Println("Payment already exists (idempotency), returning existing")
		// Payment already exists, return existing
		paymentURL, _ := s.vnpayGateway.CreatePaymentURL(
			existingPayment.Amount,
			description,
			existingPayment.ID.String(),
			ipAddr,
		)
		return existingPayment, paymentURL, nil
	}

	fmt.Println("Checking user balance...")
	// 2. Check user balance
	balance, err := s.balanceService.GetBalance(companyID)
	if err == nil && balance != nil && balance.Balance.GreaterThan(decimal.Zero) {
		fmt.Printf("Balance found: %s\n", balance.Balance.String())
		// Có balance, trừ balance trước
		if balance.Balance.GreaterThanOrEqual(amount) {
			// Balance đủ, không cần thanh toán
			amount = decimal.Zero
		} else {
			// Balance không đủ, trừ một phần
			amount = amount.Sub(balance.Balance)
		}
	} else {
		fmt.Println("No balance or error:", err)
	}

	fmt.Println("Creating payment record...")
	// 3. Create payment record
	tx, err := s.db.Begin()
	if err != nil {
		return nil, "", fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	payment := &models.Payment{
		ID:              uuid.New(),
		CompanyID:       companyID,
		SubscriptionID:  subscriptionID,
		IdempotencyKey:  idempotencyKey,
		Amount:          amount,
		Currency:        "VND",
		Status:          models.PaymentStatusPending,
		PaymentGateway:  "vnpay",
		PaymentType:     paymentType,
		ProrationAmount: decimal.Zero,
		Metadata:        metadata, // Store metadata (new_plan_id, etc.)
		CreatedAt:       time.Now(),
		UpdatedAt:       time.Now(),
	}

	if description != "" {
		payment.Description = &description
	}

	query := `
		INSERT INTO payments (
			id, company_id, invoice_id, subscription_id, idempotency_key, amount, currency,
			status, payment_gateway, payment_method, payment_type, description, proration_amount,
			metadata, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
	`

	fmt.Printf("Executing INSERT with values: id=%s, company_id=%s, subscription_id=%v\n",
		payment.ID.String(), payment.CompanyID.String(), payment.SubscriptionID)

	metadataJSON, _ := json.Marshal(payment.Metadata)

	_, err = tx.Exec(query,
		payment.ID, payment.CompanyID, nil, // invoice_id (nullable)
		payment.SubscriptionID, payment.IdempotencyKey,
		payment.Amount, payment.Currency, payment.Status, payment.PaymentGateway,
		"vnpay_qr", // payment_method - required by original schema
		payment.PaymentType, payment.Description, payment.ProrationAmount,
		metadataJSON, // metadata as JSONB
		payment.CreatedAt, payment.UpdatedAt,
	)

	if err != nil {
		fmt.Printf("INSERT ERROR: %v\n", err)
		return nil, "", fmt.Errorf("failed to create payment: %w", err)
	}
	fmt.Println("INSERT successful")

	// 4. Deduct balance if used
	if balance != nil && balance.Balance.GreaterThan(decimal.Zero) {
		deductAmount := balance.Balance
		if deductAmount.GreaterThan(amount) {
			deductAmount = amount
		}

		err = s.balanceService.DeductBalanceInTx(tx, companyID, deductAmount, payment.ID, "payment_deduction")
		if err != nil {
			return nil, "", fmt.Errorf("failed to deduct balance: %w", err)
		}
	}

	if err = tx.Commit(); err != nil {
		return nil, "", fmt.Errorf("failed to commit transaction: %w", err)
	}

	// 5. Create payment URL
	if amount.IsZero() {
		// Không cần thanh toán, mark as succeeded
		s.UpdatePaymentStatus(payment.ID, models.PaymentStatusSucceeded, nil, nil)
		return payment, "", nil
	}

	paymentURL, err := s.vnpayGateway.CreatePaymentURL(
		amount,
		description,
		payment.ID.String(),
		ipAddr,
	)

	if err != nil {
		return nil, "", fmt.Errorf("failed to create payment URL: %w", err)
	}

	return payment, paymentURL, nil
}

// HandleWebhook xử lý webhook từ VNPay
func (s *PaymentService) HandleWebhook(params map[string]string) error {
	// 1. Log raw webhook
	logID, err := s.logGatewayWebhook("vnpay", "payment.callback", params)
	if err != nil {
		return fmt.Errorf("failed to log webhook: %w", err)
	}

	// 2. Verify signature
	if !s.vnpayGateway.VerifyWebhook(params) {
		s.updateGatewayLog(logID, false, "Invalid signature", nil)
		return fmt.Errorf("invalid webhook signature")
	}

	// 3. Parse response
	response := s.vnpayGateway.ParseWebhookResponse(params)

	// 4. Get payment
	paymentID, err := uuid.Parse(response.TxnRef)
	if err != nil {
		s.updateGatewayLog(logID, false, "Invalid payment ID", nil)
		return fmt.Errorf("invalid payment ID: %w", err)
	}

	payment, err := s.GetPayment(paymentID)
	if err != nil {
		s.updateGatewayLog(logID, false, "Payment not found", nil)
		return fmt.Errorf("payment not found: %w", err)
	}

	// 5. Check if already processed
	if payment.Status != models.PaymentStatusPending {
		s.updateGatewayLog(logID, true, "Already processed", &paymentID)
		return nil // Already processed, return success
	}

	// 6. Update payment status
	tx, err := s.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	var newStatus string
	var paidAt *time.Time
	var failedAt *time.Time

	if response.IsSuccess() {
		newStatus = models.PaymentStatusSucceeded
		now := time.Now()
		paidAt = &now
	} else {
		newStatus = models.PaymentStatusFailed
		now := time.Now()
		failedAt = &now
	}

	gatewayTxnID := response.TransactionNo
	gatewayResponseJSON, _ := json.Marshal(params)
	gatewayResponse := string(gatewayResponseJSON)

	query := `
		UPDATE payments
		SET status = $1, gateway_transaction_id = $2, gateway_response = $3,
		    paid_at = $4, failed_at = $5, updated_at = $6
		WHERE id = $7 AND status = $8
	`

	result, err := tx.Exec(query,
		newStatus, gatewayTxnID, gatewayResponse,
		paidAt, failedAt, time.Now(),
		paymentID, models.PaymentStatusPending,
	)

	if err != nil {
		s.updateGatewayLog(logID, false, err.Error(), &paymentID)
		return fmt.Errorf("failed to update payment: %w", err)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		// Already processed by another request
		s.updateGatewayLog(logID, true, "Already processed (race condition)", &paymentID)
		return nil
	}

	if err = tx.Commit(); err != nil {
		s.updateGatewayLog(logID, false, err.Error(), &paymentID)
		return fmt.Errorf("failed to commit transaction: %w", err)
	}

	// 7. Update gateway log
	s.updateGatewayLog(logID, true, "", &paymentID)

	// 8. Notify Backend if payment succeeded
	if response.IsSuccess() {
		go s.notifyBackendPaymentSuccess(payment)
	}

	return nil
}

// GetPayment lấy thông tin payment
func (s *PaymentService) GetPayment(id uuid.UUID) (*models.Payment, error) {
	query := `
		SELECT id, company_id, subscription_id, idempotency_key, amount, currency,
		       status, payment_gateway, gateway_transaction_id, gateway_response,
		       payment_type, description, proration_amount, metadata,
		       paid_at, failed_at, refunded_at, created_at, updated_at
		FROM payments
		WHERE id = $1
	`

	var payment models.Payment
	var metadataJSON []byte
	
	err := s.db.QueryRow(query, id).Scan(
		&payment.ID, &payment.CompanyID, &payment.SubscriptionID, &payment.IdempotencyKey,
		&payment.Amount, &payment.Currency, &payment.Status, &payment.PaymentGateway,
		&payment.GatewayTxnID, &payment.GatewayResponse, &payment.PaymentType,
		&payment.Description, &payment.ProrationAmount, &metadataJSON,
		&payment.PaidAt, &payment.FailedAt, &payment.RefundedAt,
		&payment.CreatedAt, &payment.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("payment not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get payment: %w", err)
	}

	// Parse metadata JSON
	if len(metadataJSON) > 0 {
		json.Unmarshal(metadataJSON, &payment.Metadata)
	}

	return &payment, nil
}

// UpdatePaymentStatus cập nhật trạng thái payment
func (s *PaymentService) UpdatePaymentStatus(
	id uuid.UUID,
	status string,
	gatewayTxnID *string,
	gatewayResponse *string,
) error {
	query := `
		UPDATE payments
		SET status = $1, gateway_transaction_id = $2, gateway_response = $3, updated_at = $4
		WHERE id = $5
	`

	_, err := s.db.Exec(query, status, gatewayTxnID, gatewayResponse, time.Now(), id)
	return err
}

// Helper functions

func (s *PaymentService) getPaymentByIdempotencyKey(key string) (*models.Payment, error) {
	query := `
		SELECT id, company_id, subscription_id, idempotency_key, amount, currency,
		       status, payment_gateway, payment_type, created_at, updated_at
		FROM payments
		WHERE idempotency_key = $1
	`

	var payment models.Payment
	err := s.db.QueryRow(query, key).Scan(
		&payment.ID, &payment.CompanyID, &payment.SubscriptionID, &payment.IdempotencyKey,
		&payment.Amount, &payment.Currency, &payment.Status, &payment.PaymentGateway,
		&payment.PaymentType, &payment.CreatedAt, &payment.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("payment not found")
	}
	if err != nil {
		return nil, err
	}

	return &payment, nil
}

func (s *PaymentService) logGatewayWebhook(gateway, eventType string, params map[string]string) (uuid.UUID, error) {
	id := uuid.New()
	payloadJSON, _ := json.Marshal(params)
	payload := string(payloadJSON)

	query := `
		INSERT INTO gateway_logs (id, gateway, event_type, raw_payload, created_at)
		VALUES ($1, $2, $3, $4, $5)
	`

	_, err := s.db.Exec(query, id, gateway, eventType, payload, time.Now())
	return id, err
}

func (s *PaymentService) updateGatewayLog(id uuid.UUID, signatureValid bool, errorMsg string, paymentID *uuid.UUID) {
	query := `
		UPDATE gateway_logs
		SET signature_valid = $1, processed = $2, processed_at = $3, error_message = $4, payment_id = $5
		WHERE id = $6
	`

	processed := errorMsg == ""
	var errMsgPtr *string
	if errorMsg != "" {
		errMsgPtr = &errorMsg
	}

	s.db.Exec(query, signatureValid, processed, time.Now(), errMsgPtr, paymentID, id)
}

// notifyBackendPaymentSuccess calls Backend to update subscription after successful payment
func (s *PaymentService) notifyBackendPaymentSuccess(payment *models.Payment) {
	backendURL := os.Getenv("BACKEND_URL")
	if backendURL == "" {
		backendURL = "http://localhost:8080"
	}

	// Check if this is an upgrade payment with metadata
	if payment.Metadata == nil || payment.Metadata["new_plan_id"] == "" {
		fmt.Printf("Payment %s has no new_plan_id in metadata, skipping callback\n", payment.ID.String())
		return
	}

	if payment.SubscriptionID == nil {
		fmt.Printf("Payment %s has no subscription_id, skipping callback\n", payment.ID.String())
		return
	}

	payload := map[string]interface{}{
		"payment_id":      payment.ID.String(),
		"subscription_id": payment.SubscriptionID.String(),
		"new_plan_id":     payment.Metadata["new_plan_id"],
		"status":          "succeeded",
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		fmt.Printf("Failed to marshal callback payload: %v\n", err)
		return
	}

	// Retry logic: 3 attempts with exponential backoff
	maxRetries := 3
	for attempt := 1; attempt <= maxRetries; attempt++ {
		fmt.Printf("Notifying backend (attempt %d/%d): %s\n", attempt, maxRetries, backendURL+"/api/payments/callback")

		resp, err := http.Post(
			backendURL+"/api/payments/callback",
			"application/json",
			bytes.NewBuffer(jsonData),
		)

		if err != nil {
			fmt.Printf("Failed to notify backend (attempt %d): %v\n", attempt, err)
			if attempt < maxRetries {
				time.Sleep(time.Duration(attempt*2) * time.Second) // 2s, 4s, 6s
				continue
			}
			// TODO: Store failed callback for manual retry
			return
		}

		defer resp.Body.Close()
		body, _ := io.ReadAll(resp.Body)

		if resp.StatusCode == http.StatusOK {
			fmt.Printf("Backend notified successfully: %s\n", string(body))
			return
		}

		fmt.Printf("Backend returned error (attempt %d): status=%d, body=%s\n", attempt, resp.StatusCode, string(body))
		if attempt < maxRetries {
			time.Sleep(time.Duration(attempt*2) * time.Second)
		}
	}

	// TODO: Store failed callback for manual retry
	fmt.Printf("Failed to notify backend after %d attempts for payment %s\n", maxRetries, payment.ID.String())
}
