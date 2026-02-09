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

type InvoiceHandler struct {
	DB *sql.DB
}

// GetInvoices retrieves invoices
func (h *InvoiceHandler) GetInvoices(c *gin.Context) {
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
		SELECT id, invoice_number, company_id, subscription_id, subtotal, tax_rate,
		       tax_amount, discount_amount, total, currency, issue_date, due_date,
		       paid_date, status, payment_method, payment_reference, description,
		       notes, pdf_url, created_at, updated_at
		FROM invoices
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	// Role-based filtering with proper UUID
	if userRole == "company_admin" && userCompanyID != nil {
		query += fmt.Sprintf(" AND company_id = $%d", argPos)
		args = append(args, *userCompanyID)
		argPos++
	} else if companyID != "" {
		companyUUID, err := uuid.Parse(companyID)
		if err == nil {
			query += fmt.Sprintf(" AND company_id = $%d", argPos)
			args = append(args, companyUUID)
			argPos++
		}
	}

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	query += " ORDER BY created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch invoices"})
		return
	}
	defer rows.Close()

	invoices := []models.Invoice{}
	for rows.Next() {
		var inv models.Invoice
		err := rows.Scan(
			&inv.ID, &inv.InvoiceNumber, &inv.CompanyID, &inv.SubscriptionID,
			&inv.Subtotal, &inv.TaxRate, &inv.TaxAmount, &inv.DiscountAmount,
			&inv.Total, &inv.Currency, &inv.IssueDate, &inv.DueDate, &inv.PaidDate,
			&inv.Status, &inv.PaymentMethod, &inv.PaymentReference,
			&inv.Description, &inv.Notes, &inv.PDFURL, &inv.CreatedAt, &inv.UpdatedAt,
		)
		if err != nil {
			continue
		}
		invoices = append(invoices, inv)
	}

	c.JSON(http.StatusOK, invoices)
}

// GetInvoice retrieves a single invoice
func (h *InvoiceHandler) GetInvoice(c *gin.Context) {
	invoiceID := c.Param("id")
	invoiceUUID, err := uuid.Parse(invoiceID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid invoice ID"})
		return
	}

	var inv models.Invoice
	query := `
		SELECT id, invoice_number, company_id, subscription_id, subtotal, tax_rate,
		       tax_amount, discount_amount, total, currency, issue_date, due_date,
		       paid_date, status, payment_method, payment_reference, description,
		       notes, pdf_url, created_at, updated_at
		FROM invoices
		WHERE id = $1
	`

	err = h.DB.QueryRow(query, invoiceUUID).Scan(
		&inv.ID, &inv.InvoiceNumber, &inv.CompanyID, &inv.SubscriptionID,
		&inv.Subtotal, &inv.TaxRate, &inv.TaxAmount, &inv.DiscountAmount,
		&inv.Total, &inv.Currency, &inv.IssueDate, &inv.DueDate, &inv.PaidDate,
		&inv.Status, &inv.PaymentMethod, &inv.PaymentReference,
		&inv.Description, &inv.Notes, &inv.PDFURL, &inv.CreatedAt, &inv.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Invoice not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Get invoice items
	itemsQuery := `
		SELECT id, invoice_id, description, quantity, unit_price, amount, item_type, metadata, created_at
		FROM invoice_items
		WHERE invoice_id = $1
	`
	rows, _ := h.DB.Query(itemsQuery, invoiceUUID)
	defer rows.Close()

	items := []models.InvoiceItem{}
	for rows.Next() {
		var item models.InvoiceItem
		rows.Scan(&item.ID, &item.InvoiceID, &item.Description, &item.Quantity,
			&item.UnitPrice, &item.Amount, &item.ItemType, &item.Metadata, &item.CreatedAt)
		items = append(items, item)
	}
	inv.Items = items

	c.JSON(http.StatusOK, inv)
}

// CreateInvoice creates a new invoice (admin only)
func (h *InvoiceHandler) CreateInvoice(c *gin.Context) {
	var req struct {
		CompanyID      string  `json:"company_id" binding:"required"`
		SubscriptionID *string `json:"subscription_id"`
		Subtotal       float64 `json:"subtotal" binding:"required"`
		TaxRate        float64 `json:"tax_rate"`
		DiscountAmount float64 `json:"discount_amount"`
		Description    *string `json:"description"`
		DueDate        string  `json:"due_date" binding:"required"`
		Items          []struct {
			Description string  `json:"description" binding:"required"`
			Quantity    int     `json:"quantity" binding:"required"`
			UnitPrice   float64 `json:"unit_price" binding:"required"`
		} `json:"items" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	companyUUID, _ := uuid.Parse(req.CompanyID)
	
	// Calculate totals
	taxAmount := req.Subtotal * (req.TaxRate / 100)
	total := req.Subtotal + taxAmount - req.DiscountAmount

	// Generate invoice number
	invoiceNumber := fmt.Sprintf("INV-%s-%d", time.Now().Format("200601"), time.Now().Unix()%10000)

	// Insert invoice
	query := `
		INSERT INTO invoices (invoice_number, company_id, subscription_id, subtotal, tax_rate,
		                      tax_amount, discount_amount, total, currency, issue_date, due_date,
		                      status, description)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, created_at, updated_at
	`

	var inv models.Invoice
	var subID *uuid.UUID
	if req.SubscriptionID != nil {
		parsed, _ := uuid.Parse(*req.SubscriptionID)
		subID = &parsed
	}

	err := h.DB.QueryRow(query,
		invoiceNumber, companyUUID, subID, req.Subtotal, req.TaxRate,
		taxAmount, req.DiscountAmount, total, "VND", time.Now().Format("2006-01-02"),
		req.DueDate, "pending", req.Description,
	).Scan(&inv.ID, &inv.CreatedAt, &inv.UpdatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create invoice"})
		return
	}

	// Insert items
	for _, item := range req.Items {
		amount := float64(item.Quantity) * item.UnitPrice
		h.DB.Exec(`
			INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, amount)
			VALUES ($1, $2, $3, $4, $5)
		`, inv.ID, item.Description, item.Quantity, item.UnitPrice, amount)
	}

	inv.InvoiceNumber = invoiceNumber
	inv.CompanyID = companyUUID
	inv.Total = total

	c.JSON(http.StatusCreated, inv)
}

// MarkInvoicePaid marks an invoice as paid (admin only)
func (h *InvoiceHandler) MarkInvoicePaid(c *gin.Context) {
	invoiceID := c.Param("id")
	invoiceUUID, err := uuid.Parse(invoiceID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid invoice ID"})
		return
	}

	var req struct {
		PaymentMethod    string `json:"payment_method"`
		PaymentReference string `json:"payment_reference"`
	}
	c.ShouldBindJSON(&req)

	paidDate := time.Now().Format("2006-01-02")
	result, err := h.DB.Exec(`
		UPDATE invoices
		SET status = 'paid', paid_date = $1, payment_method = $2, payment_reference = $3, updated_at = CURRENT_TIMESTAMP
		WHERE id = $4 AND status = 'pending'
	`, paidDate, req.PaymentMethod, req.PaymentReference, invoiceUUID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update invoice"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Invoice not found or already paid"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Invoice marked as paid"})
}
