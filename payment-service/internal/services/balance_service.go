package services

import (
	"database/sql"
	"fmt"
	"time"

	"payment-service/internal/models"

	"github.com/google/uuid"
	"github.com/shopspring/decimal"
)

type BalanceService struct {
	db *sql.DB
}

func NewBalanceService(db *sql.DB) *BalanceService {
	return &BalanceService{db: db}
}

// GetBalance lấy balance của company
func (s *BalanceService) GetBalance(companyID uuid.UUID) (*models.UserBalance, error) {
	query := `
		SELECT id, company_id, balance, currency, last_transaction_id, created_at, updated_at
		FROM user_balances
		WHERE company_id = $1
	`

	var balance models.UserBalance
	err := s.db.QueryRow(query, companyID).Scan(
		&balance.ID, &balance.CompanyID, &balance.Balance, &balance.Currency,
		&balance.LastTransactionID, &balance.CreatedAt, &balance.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, nil // No balance yet
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get balance: %w", err)
	}

	return &balance, nil
}

// AddCredit thêm credit vào balance (dùng cho downgrade, refund)
func (s *BalanceService) AddCredit(
	companyID uuid.UUID,
	amount decimal.Decimal,
	txnType string,
	description string,
	subscriptionID *uuid.UUID,
) error {
	tx, err := s.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Get or create balance
	balance, err := s.getOrCreateBalanceInTx(tx, companyID)
	if err != nil {
		return err
	}

	// Calculate new balance
	balanceBefore := balance.Balance
	balanceAfter := balanceBefore.Add(amount)

	// Update balance
	query := `
		UPDATE user_balances
		SET balance = $1, updated_at = $2
		WHERE id = $3
	`

	_, err = tx.Exec(query, balanceAfter, time.Now(), balance.ID)
	if err != nil {
		return fmt.Errorf("failed to update balance: %w", err)
	}

	// Create transaction record
	txnID := uuid.New()
	txnQuery := `
		INSERT INTO balance_transactions (
			id, company_id, balance_id, amount, type, description,
			subscription_id, balance_before, balance_after, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`

	_, err = tx.Exec(txnQuery,
		txnID, companyID, balance.ID, amount, txnType, description,
		subscriptionID, balanceBefore, balanceAfter, time.Now(),
	)

	if err != nil {
		return fmt.Errorf("failed to create transaction: %w", err)
	}

	// Update last_transaction_id
	_, err = tx.Exec(`
		UPDATE user_balances SET last_transaction_id = $1 WHERE id = $2
	`, txnID, balance.ID)

	if err != nil {
		return fmt.Errorf("failed to update last transaction: %w", err)
	}

	return tx.Commit()
}

// DeductBalanceInTx trừ balance trong transaction (dùng cho payment)
func (s *BalanceService) DeductBalanceInTx(
	tx *sql.Tx,
	companyID uuid.UUID,
	amount decimal.Decimal,
	paymentID uuid.UUID,
	txnType string,
) error {
	// Get balance
	balance, err := s.getOrCreateBalanceInTx(tx, companyID)
	if err != nil {
		return err
	}

	// Check sufficient balance
	if balance.Balance.LessThan(amount) {
		return fmt.Errorf("insufficient balance")
	}

	// Calculate new balance
	balanceBefore := balance.Balance
	balanceAfter := balanceBefore.Sub(amount)

	// Update balance
	query := `
		UPDATE user_balances
		SET balance = $1, updated_at = $2
		WHERE id = $3
	`

	_, err = tx.Exec(query, balanceAfter, time.Now(), balance.ID)
	if err != nil {
		return fmt.Errorf("failed to update balance: %w", err)
	}

	// Create transaction record (negative amount for deduction)
	txnID := uuid.New()
	txnQuery := `
		INSERT INTO balance_transactions (
			id, company_id, balance_id, amount, type, description,
			payment_id, balance_before, balance_after, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`

	description := fmt.Sprintf("Payment deduction: %s", paymentID.String())
	_, err = tx.Exec(txnQuery,
		txnID, companyID, balance.ID, amount.Neg(), txnType, description,
		paymentID, balanceBefore, balanceAfter, time.Now(),
	)

	if err != nil {
		return fmt.Errorf("failed to create transaction: %w", err)
	}

	return nil
}

// GetTransactions lấy lịch sử transactions
func (s *BalanceService) GetTransactions(companyID uuid.UUID, limit int) ([]models.BalanceTransaction, error) {
	query := `
		SELECT id, company_id, balance_id, amount, type, description,
		       subscription_id, payment_id, invoice_id,
		       balance_before, balance_after, created_at
		FROM balance_transactions
		WHERE company_id = $1
		ORDER BY created_at DESC
		LIMIT $2
	`

	rows, err := s.db.Query(query, companyID, limit)
	if err != nil {
		return nil, fmt.Errorf("failed to get transactions: %w", err)
	}
	defer rows.Close()

	var transactions []models.BalanceTransaction
	for rows.Next() {
		var txn models.BalanceTransaction
		err := rows.Scan(
			&txn.ID, &txn.CompanyID, &txn.BalanceID, &txn.Amount, &txn.Type,
			&txn.Description, &txn.SubscriptionID, &txn.PaymentID, &txn.InvoiceID,
			&txn.BalanceBefore, &txn.BalanceAfter, &txn.CreatedAt,
		)
		if err != nil {
			continue
		}
		transactions = append(transactions, txn)
	}

	return transactions, nil
}

// Helper functions

func (s *BalanceService) getOrCreateBalanceInTx(tx *sql.Tx, companyID uuid.UUID) (*models.UserBalance, error) {
	// Try to get existing balance
	query := `
		SELECT id, company_id, balance, currency, last_transaction_id, created_at, updated_at
		FROM user_balances
		WHERE company_id = $1
		FOR UPDATE
	`

	var balance models.UserBalance
	err := tx.QueryRow(query, companyID).Scan(
		&balance.ID, &balance.CompanyID, &balance.Balance, &balance.Currency,
		&balance.LastTransactionID, &balance.CreatedAt, &balance.UpdatedAt,
	)

	if err == nil {
		return &balance, nil
	}

	if err != sql.ErrNoRows {
		return nil, fmt.Errorf("failed to get balance: %w", err)
	}

	// Create new balance
	balance = models.UserBalance{
		ID:        uuid.New(),
		CompanyID: companyID,
		Balance:   decimal.Zero,
		Currency:  "VND",
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	insertQuery := `
		INSERT INTO user_balances (id, company_id, balance, currency, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6)
	`

	_, err = tx.Exec(insertQuery,
		balance.ID, balance.CompanyID, balance.Balance, balance.Currency,
		balance.CreatedAt, balance.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create balance: %w", err)
	}

	return &balance, nil
}
