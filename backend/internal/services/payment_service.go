package services

import (
	"database/sql"
	"fmt"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
)

type PaymentService struct {
	DB        *sql.DB
	Providers map[string]PaymentProviderInterface
}

// PaymentProviderInterface defines the interface for payment providers
type PaymentProviderInterface interface {
	CreatePaymentURL(invoice *models.Invoice, returnURL string) (string, error)
	HandleCallback(params map[string]string) (*PaymentResult, error)
	VerifySignature(params map[string]string) bool
	Charge(invoice *models.Invoice, paymentMethod *models.PaymentMethod) (*PaymentResult, error)
}

// PaymentResult represents the result of a payment operation
type PaymentResult struct {
	Success           bool
	TransactionID     string
	ProviderResponse  string
	Amount            float64
	Currency          string
	Status            string
	FailureReason     string
}

func NewPaymentService(db *sql.DB) *PaymentService {
	return &PaymentService{
		DB:        db,
		Providers: make(map[string]PaymentProviderInterface),
	}
}

// RegisterProvider registers a payment provider
func (s *PaymentService) RegisterProvider(code string, provider PaymentProviderInterface) {
	s.Providers[code] = provider
}

// ProcessPayment - Abstract payment processing
func (s *PaymentService) ProcessPayment(tx *sql.Tx, invoiceID uuid.UUID, providerCode string, paymentMethodID *uuid.UUID) error {
	// 1. Get invoice details
	var invoice models.Invoice
	err := tx.QueryRow(`
		SELECT id, invoice_number, company_id, subscription_id, total, currency, status
		FROM invoices WHERE id = $1
	`, invoiceID).Scan(&invoice.ID, &invoice.InvoiceNumber, &invoice.CompanyID,
		&invoice.SubscriptionID, &invoice.Total, &invoice.Currency, &invoice.Status)
	if err != nil {
		return fmt.Errorf("invoice not found: %w", err)
	}

	if invoice.Status == "paid" {
		return fmt.Errorf("invoice already paid")
	}

	// 2. Get payment provider
	var providerID uuid.UUID
	err = tx.QueryRow(`
		SELECT id FROM payment_providers WHERE code = $1 AND is_active = true
	`, providerCode).Scan(&providerID)
	if err != nil {
		return fmt.Errorf("payment provider not found: %w", err)
	}

	// 3. Get payment method if provided
	var paymentMethod *models.PaymentMethod
	if paymentMethodID != nil {
		paymentMethod = &models.PaymentMethod{}
		err = tx.QueryRow(`
			SELECT id, company_id, provider_id, method_type, provider_token
			FROM payment_methods WHERE id = $1 AND is_active = true
		`, paymentMethodID).Scan(&paymentMethod.ID, &paymentMethod.CompanyID,
			&paymentMethod.ProviderID, &paymentMethod.MethodType, &paymentMethod.ProviderToken)
		if err != nil {
			return fmt.Errorf("payment method not found: %w", err)
		}
	}

	// 4. Create payment record
	var paymentID uuid.UUID
	err = tx.QueryRow(`
		INSERT INTO payments 
		(company_id, invoice_id, amount, currency, payment_method, payment_gateway, 
		 provider_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id
	`, invoice.CompanyID, invoiceID, invoice.Total, invoice.Currency,
		providerCode, providerCode, providerID, "pending").Scan(&paymentID)
	if err != nil {
		return fmt.Errorf("failed to create payment record: %w", err)
	}

	// 5. Call provider.Charge() if payment method exists
	if paymentMethod != nil {
		provider, exists := s.Providers[providerCode]
		if !exists {
			return fmt.Errorf("payment provider '%s' not registered", providerCode)
		}

		result, err := provider.Charge(&invoice, paymentMethod)
		if err != nil {
			// Update payment as failed
			tx.Exec(`
				UPDATE payments
				SET status = 'failed', failed_at = CURRENT_TIMESTAMP, 
				    failure_reason = $1, updated_at = CURRENT_TIMESTAMP
				WHERE id = $2
			`, err.Error(), paymentID)
			return fmt.Errorf("payment failed: %w", err)
		}

		// Update payment with result
		_, err = tx.Exec(`
			UPDATE payments
			SET status = $1, provider_transaction_id = $2, provider_response = $3,
			    processed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
			WHERE id = $4
		`, result.Status, result.TransactionID, result.ProviderResponse, paymentID)
		if err != nil {
			return fmt.Errorf("failed to update payment: %w", err)
		}

		// If payment successful, mark invoice as paid
		if result.Success {
			invoiceService := NewInvoiceService(s.DB)
			err = invoiceService.MarkInvoicePaid(invoiceID, providerCode, result.TransactionID)
			if err != nil {
				return fmt.Errorf("failed to mark invoice as paid: %w", err)
			}
		}
	}

	return nil
}

// CreatePaymentURL creates a payment URL for redirect-based payments
func (s *PaymentService) CreatePaymentURL(invoiceID uuid.UUID, providerCode string, returnURL string) (string, error) {
	// Get invoice details
	var invoice models.Invoice
	err := s.DB.QueryRow(`
		SELECT id, invoice_number, company_id, subscription_id, total, currency, status
		FROM invoices WHERE id = $1
	`, invoiceID).Scan(&invoice.ID, &invoice.InvoiceNumber, &invoice.CompanyID,
		&invoice.SubscriptionID, &invoice.Total, &invoice.Currency, &invoice.Status)
	if err != nil {
		return "", fmt.Errorf("invoice not found: %w", err)
	}

	if invoice.Status == "paid" {
		return "", fmt.Errorf("invoice already paid")
	}

	// Get provider
	provider, exists := s.Providers[providerCode]
	if !exists {
		return "", fmt.Errorf("payment provider '%s' not registered", providerCode)
	}

	// Create payment URL
	paymentURL, err := provider.CreatePaymentURL(&invoice, returnURL)
	if err != nil {
		return "", fmt.Errorf("failed to create payment URL: %w", err)
	}

	// Create payment record
	var providerID uuid.UUID
	s.DB.QueryRow(`
		SELECT id FROM payment_providers WHERE code = $1
	`, providerCode).Scan(&providerID)

	_, err = s.DB.Exec(`
		INSERT INTO payments 
		(company_id, invoice_id, amount, currency, payment_method, payment_gateway, 
		 provider_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`, invoice.CompanyID, invoiceID, invoice.Total, invoice.Currency,
		providerCode, providerCode, providerID, "pending")

	return paymentURL, nil
}

// HandleCallback processes payment callback from provider
func (s *PaymentService) HandleCallback(providerCode string, params map[string]string) error {
	provider, exists := s.Providers[providerCode]
	if !exists {
		return fmt.Errorf("payment provider '%s' not registered", providerCode)
	}

	// Verify signature
	if !provider.VerifySignature(params) {
		return fmt.Errorf("invalid signature")
	}

	// Handle callback
	result, err := provider.HandleCallback(params)
	if err != nil {
		return fmt.Errorf("callback handling failed: %w", err)
	}

	// Find payment by transaction ID
	var paymentID, invoiceID uuid.UUID
	err = s.DB.QueryRow(`
		SELECT id, invoice_id FROM payments 
		WHERE provider_transaction_id = $1 OR transaction_id = $1
	`, result.TransactionID).Scan(&paymentID, &invoiceID)
	if err != nil {
		return fmt.Errorf("payment not found: %w", err)
	}

	// Update payment
	_, err = s.DB.Exec(`
		UPDATE payments
		SET status = $1, provider_transaction_id = $2, provider_response = $3,
		    processed_at = $4, failure_reason = $5, updated_at = CURRENT_TIMESTAMP
		WHERE id = $6
	`, result.Status, result.TransactionID, result.ProviderResponse,
		time.Now(), result.FailureReason, paymentID)
	if err != nil {
		return fmt.Errorf("failed to update payment: %w", err)
	}

	// If successful, mark invoice as paid
	if result.Success {
		invoiceService := NewInvoiceService(s.DB)
		err = invoiceService.MarkInvoicePaid(invoiceID, providerCode, result.TransactionID)
		if err != nil {
			return fmt.Errorf("failed to mark invoice as paid: %w", err)
		}
	}

	return nil
}

// AddPaymentMethod adds a payment method for a company
func (s *PaymentService) AddPaymentMethod(companyID, providerID uuid.UUID, methodType string, providerToken string, isDefault bool) (*models.PaymentMethod, error) {
	tx, err := s.DB.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	// If setting as default, unset other defaults
	if isDefault {
		_, err = tx.Exec(`
			UPDATE payment_methods SET is_default = false 
			WHERE company_id = $1
		`, companyID)
		if err != nil {
			return nil, err
		}
	}

	// Insert payment method
	var pm models.PaymentMethod
	err = tx.QueryRow(`
		INSERT INTO payment_methods 
		(company_id, provider_id, method_type, provider_token, is_default, is_active)
		VALUES ($1, $2, $3, $4, $5, true)
		RETURNING id, created_at, updated_at
	`, companyID, providerID, methodType, providerToken, isDefault).Scan(
		&pm.ID, &pm.CreatedAt, &pm.UpdatedAt)
	if err != nil {
		return nil, err
	}

	pm.CompanyID = companyID
	pm.ProviderID = providerID
	pm.MethodType = methodType
	pm.IsDefault = isDefault
	pm.IsActive = true

	return &pm, tx.Commit()
}

// GetPaymentMethods returns payment methods for a company
func (s *PaymentService) GetPaymentMethods(companyID uuid.UUID) ([]models.PaymentMethod, error) {
	rows, err := s.DB.Query(`
		SELECT pm.id, pm.company_id, pm.provider_id, pm.method_type, pm.card_last4,
		       pm.card_brand, pm.card_exp_month, pm.card_exp_year, pm.bank_name,
		       pm.account_last4, pm.is_default, pm.is_active, pm.created_at, pm.updated_at,
		       pp.name, pp.code
		FROM payment_methods pm
		JOIN payment_providers pp ON pm.provider_id = pp.id
		WHERE pm.company_id = $1 AND pm.is_active = true
		ORDER BY pm.is_default DESC, pm.created_at DESC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var methods []models.PaymentMethod
	for rows.Next() {
		var pm models.PaymentMethod
		var provider models.PaymentProvider
		err := rows.Scan(&pm.ID, &pm.CompanyID, &pm.ProviderID, &pm.MethodType,
			&pm.CardLast4, &pm.CardBrand, &pm.CardExpMonth, &pm.CardExpYear,
			&pm.BankName, &pm.AccountLast4, &pm.IsDefault, &pm.IsActive,
			&pm.CreatedAt, &pm.UpdatedAt, &provider.Name, &provider.Code)
		if err != nil {
			continue
		}
		pm.Provider = &provider
		methods = append(methods, pm)
	}

	return methods, nil
}
