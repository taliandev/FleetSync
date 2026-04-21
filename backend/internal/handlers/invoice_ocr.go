package handlers

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"os"
	"path/filepath"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type InvoiceOCRHandler struct {
	DB           *sql.DB
	AIServiceURL string // URL of Python AI service
	UploadDir    string // Directory for storing images
}

func NewInvoiceOCRHandler(db *sql.DB, aiServiceURL string, uploadDir string) *InvoiceOCRHandler {
	return &InvoiceOCRHandler{
		DB:           db,
		AIServiceURL: aiServiceURL,
		UploadDir:    uploadDir,
	}
}

// UploadInvoice handles invoice image upload and triggers OCR
// POST /api/v1/invoices/upload
func (h *InvoiceOCRHandler) UploadInvoice(c *gin.Context) {
	fmt.Println("📸 [OCR Backend] Starting invoice upload...")
	
	// Get fuel_record_id from form (optional)
	fuelRecordIDStr := c.PostForm("fuel_record_id")
	fmt.Printf("📸 [OCR Backend] Received fuel_record_id: '%s'\n", fuelRecordIDStr)
	
	var fuelRecordID *uuid.UUID
	
	if fuelRecordIDStr != "" && fuelRecordIDStr != "00000000-0000-0000-0000-000000000000" {
		parsed, err := uuid.Parse(fuelRecordIDStr)
		if err != nil {
			fmt.Printf("❌ [OCR Backend] Invalid fuel_record_id format: %v\n", err)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid fuel_record_id"})
			return
		}
		fuelRecordID = &parsed
		fmt.Printf("✅ [OCR Backend] Parsed fuel_record_id: %s\n", parsed.String())
	} else {
		fmt.Println("ℹ️ [OCR Backend] No fuel_record_id provided (optional)")
	}

	// Get file from form
	file, err := c.FormFile("image")
	if err != nil {
		fmt.Printf("❌ [OCR Backend] No image file in request: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "No image file provided"})
		return
	}
	
	fmt.Printf("📸 [OCR Backend] Received file: %s, size: %d bytes\n", file.Filename, file.Size)

	// Validate file type
	ext := filepath.Ext(file.Filename)
	if ext != ".jpg" && ext != ".jpeg" && ext != ".png" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Only JPG and PNG images are allowed"})
		return
	}

	// Validate file size (max 10MB)
	if file.Size > 10*1024*1024 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File size must be less than 10MB"})
		return
	}

	// Generate unique filename
	filename := fmt.Sprintf("%s_%d%s", uuid.New().String(), time.Now().Unix(), ext)
	imageURL := fmt.Sprintf("/uploads/invoices/%s", filename)

	// Save file locally (or upload to S3)
	savePath := filepath.Join(h.UploadDir, "invoices", filename)
	fmt.Printf("💾 [OCR Backend] Saving file to: %s\n", savePath)
	
	if err := c.SaveUploadedFile(file, savePath); err != nil {
		fmt.Printf("❌ [OCR Backend] Failed to save file: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to save image",
			"details": err.Error(),
		})
		return
	}
	
	fmt.Printf("✅ [OCR Backend] File saved successfully\n")

	// Create invoice record with status='processing'
	invoiceID := uuid.New()
	fmt.Printf("💾 [OCR Backend] Creating invoice record with ID: %s\n", invoiceID.String())
	fmt.Printf("💾 [OCR Backend] fuel_record_id: %v, image_url: %s, size: %d\n", fuelRecordID, imageURL, file.Size)
	
	query := `
		INSERT INTO fuel_invoices (
			id, fuel_record_id, image_url, image_size, status, created_at, updated_at
		) VALUES ($1, $2, $3, $4, 'processing', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		RETURNING id, created_at
	`

	var createdAt time.Time
	err = h.DB.QueryRow(query, invoiceID, fuelRecordID, imageURL, file.Size).Scan(&invoiceID, &createdAt)
	if err != nil {
		fmt.Printf("❌ [OCR Backend] Database error creating invoice: %v\n", err)
		fmt.Printf("❌ [OCR Backend] Query: %s\n", query)
		fmt.Printf("❌ [OCR Backend] Params: id=%s, fuel_record_id=%v, image_url=%s, size=%d\n", 
			invoiceID, fuelRecordID, imageURL, file.Size)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create invoice record",
			"details": err.Error(),
		})
		return
	}
	
	fmt.Printf("✅ [OCR Backend] Invoice record created successfully at %v\n", createdAt)

	// Call AI service asynchronously
	go h.processInvoiceOCR(invoiceID, savePath)

	c.JSON(http.StatusCreated, gin.H{
		"message":    "Invoice uploaded successfully, OCR processing started",
		"invoice_id": invoiceID,
		"status":     "processing",
	})
}

// processInvoiceOCR calls AI service and updates database
func (h *InvoiceOCRHandler) processInvoiceOCR(invoiceID uuid.UUID, imagePath string) {
	startTime := time.Now()
	
	fmt.Printf("🔄 [OCR Processing] Starting OCR for invoice %s\n", invoiceID.String())
	fmt.Printf("🔄 [OCR Processing] Image path: %s\n", imagePath)

	// Create multipart form
	fmt.Printf("📦 [OCR Processing] Creating multipart form...\n")
	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)

	// Determine MIME type from file extension
	ext := filepath.Ext(imagePath)
	contentType := "image/jpeg"
	if ext == ".png" {
		contentType = "image/png"
	} else if ext == ".jpg" || ext == ".jpeg" {
		contentType = "image/jpeg"
	}
	
	fmt.Printf("📦 [OCR Processing] Image type: %s\n", contentType)

	// Open and read image file
	file, err := os.Open(imagePath)
	if err != nil {
		fmt.Printf("❌ [OCR Processing] Failed to open image file: %v\n", err)
		h.updateInvoiceError(invoiceID, fmt.Sprintf("Failed to open image file: %v", err))
		return
	}
	defer file.Close()
	
	fmt.Printf("✅ [OCR Processing] Image file opened successfully\n")

	// Create form field with proper Content-Type header
	partHeaders := textproto.MIMEHeader{}
	partHeaders.Set("Content-Disposition", fmt.Sprintf(`form-data; name="file"; filename="%s"`, filepath.Base(imagePath)))
	partHeaders.Set("Content-Type", contentType)
	
	part, err := writer.CreatePart(partHeaders)
	if err != nil {
		fmt.Printf("❌ [OCR Processing] Failed to create form part: %v\n", err)
		h.updateInvoiceError(invoiceID, fmt.Sprintf("Failed to create form part: %v", err))
		return
	}

	fmt.Printf("📦 [OCR Processing] Copying file data to form...\n")
	bytesWritten, err := io.Copy(part, file)
	if err != nil {
		fmt.Printf("❌ [OCR Processing] Failed to copy file data: %v\n", err)
		h.updateInvoiceError(invoiceID, fmt.Sprintf("Failed to copy file data: %v", err))
		return
	}
	
	fmt.Printf("✅ [OCR Processing] Copied %d bytes to multipart form\n", bytesWritten)
	
	// Close writer to finalize the multipart message
	writer.Close()

	// Call AI service
	aiURL := h.AIServiceURL + "/extract-invoice"
	fmt.Printf("🤖 [OCR Processing] Calling AI service: %s\n", aiURL)
	fmt.Printf("🤖 [OCR Processing] Request body size: %d bytes\n", body.Len())
	
	req, err := http.NewRequest("POST", aiURL, bytes.NewReader(body.Bytes()))
	if err != nil {
		fmt.Printf("❌ [OCR Processing] Failed to create request: %v\n", err)
		h.updateInvoiceError(invoiceID, "Failed to create request")
		return
	}

	formContentType := writer.FormDataContentType()
	req.Header.Set("Content-Type", formContentType)
	fmt.Printf("🤖 [OCR Processing] Content-Type: %s\n", formContentType)

	// Increase timeout for OCR processing (can take up to 2 minutes for large images)
	client := &http.Client{
		Timeout: 60 * time.Second,
		Transport: &http.Transport{
			MaxIdleConns:        10,
			IdleConnTimeout:     30 * time.Second,
			DisableCompression:  true,
			DisableKeepAlives:   false,
		},
	}
	
	fmt.Printf("🚀 [OCR Processing] Sending request to AI service...\n")
	resp, err := client.Do(req)
	fmt.Printf("📥 [OCR Processing] Request completed, checking response...\n")
	if err != nil {
		fmt.Printf("❌ [OCR Processing] AI service connection error: %v\n", err)
		h.updateInvoiceError(invoiceID, fmt.Sprintf("AI service error: %v", err))
		return
	}
	defer resp.Body.Close()

	fmt.Printf("🤖 [OCR Processing] AI service response status: %d\n", resp.StatusCode)

	if resp.StatusCode != http.StatusOK {
		// Read error response body
		bodyBytes, _ := io.ReadAll(resp.Body)
		errorMsg := string(bodyBytes)
		fmt.Printf("❌ [OCR Processing] AI service error response: %s\n", errorMsg)
		h.updateInvoiceError(invoiceID, fmt.Sprintf("AI service returned status %d: %s", resp.StatusCode, errorMsg))
		return
	}

	// Parse AI response
	var aiResponse models.AIServiceResponse
	if err := json.NewDecoder(resp.Body).Decode(&aiResponse); err != nil {
		h.updateInvoiceError(invoiceID, "Failed to parse AI response")
		return
	}

	processingTime := int(time.Since(startTime).Milliseconds())

	// Update invoice with extracted data
	if aiResponse.Status == "success" && aiResponse.Data != nil {
		h.updateInvoiceWithOCRData(invoiceID, aiResponse.Data, processingTime)
	} else {
		h.updateInvoiceError(invoiceID, aiResponse.Message)
	}
}

// updateInvoiceWithOCRData updates invoice with OCR results
func (h *InvoiceOCRHandler) updateInvoiceWithOCRData(invoiceID uuid.UUID, data *models.AIExtractedData, processingTime int) {
	query := `
		UPDATE fuel_invoices SET
			invoice_number = $1,
			invoice_date = $2,
			tax_code = $3,
			total_amount = $4,
			fuel_quantity = $5,
			unit_price = $6,
			ocr_confidence = $7,
			ocr_raw_text = $8,
			ocr_processed_at = CURRENT_TIMESTAMP,
			ocr_processing_time = $9,
			status = 'extracted',
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $10
	`

	_, err := h.DB.Exec(query,
		data.InvoiceNumber,
		data.InvoiceDate,
		data.TaxCode,
		data.TotalAmount,
		data.FuelQuantity,
		data.UnitPrice,
		data.Confidence,
		data.RawText,
		processingTime,
		invoiceID,
	)

	if err != nil {
		// Log error but don't fail
		fmt.Printf("Failed to update invoice %s: %v\n", invoiceID, err)
	}
}

// updateInvoiceError updates invoice with error status
func (h *InvoiceOCRHandler) updateInvoiceError(invoiceID uuid.UUID, errorMsg string) {
	query := `
		UPDATE fuel_invoices SET
			status = 'failed',
			error_message = $1,
			retry_count = retry_count + 1,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`

	h.DB.Exec(query, errorMsg, invoiceID)
}

// GetInvoice retrieves invoice by ID
// GET /api/v1/invoices/:id
func (h *InvoiceOCRHandler) GetInvoice(c *gin.Context) {
	invoiceID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid invoice ID"})
		return
	}

	var invoice models.FuelInvoice
	query := `
		SELECT id, fuel_record_id, trip_id, image_url, image_s3_key, image_size,
			invoice_number, invoice_date, tax_code, total_amount, fuel_quantity, unit_price,
			ocr_confidence, ocr_raw_text, ocr_processed_at, ocr_processing_time,
			is_verified, verified_by, verified_at, verification_notes,
			status, error_message, retry_count, created_at, updated_at
		FROM fuel_invoices
		WHERE id = $1
	`

	err = h.DB.QueryRow(query, invoiceID).Scan(
		&invoice.ID, &invoice.FuelRecordID, &invoice.TripID, &invoice.ImageURL,
		&invoice.ImageS3Key, &invoice.ImageSize,
		&invoice.InvoiceNumber, &invoice.InvoiceDate, &invoice.TaxCode,
		&invoice.TotalAmount, &invoice.FuelQuantity, &invoice.UnitPrice,
		&invoice.OCRConfidence, &invoice.OCRRawText, &invoice.OCRProcessedAt,
		&invoice.OCRProcessingTime,
		&invoice.IsVerified, &invoice.VerifiedBy, &invoice.VerifiedAt,
		&invoice.VerificationNotes,
		&invoice.Status, &invoice.ErrorMessage, &invoice.RetryCount,
		&invoice.CreatedAt, &invoice.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Invoice not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, invoice)
}

// VerifyInvoice allows manager to verify/edit OCR results
// PUT /api/v1/invoices/:id/verify
func (h *InvoiceOCRHandler) VerifyInvoice(c *gin.Context) {
	invoiceID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid invoice ID"})
		return
	}

	var req models.VerifyInvoiceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get user ID from context
	userID, _ := c.Get("user_id")
	userUUID := userID.(uuid.UUID)

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Update invoice
	status := "verified"
	if !req.Approved {
		status = "rejected"
	}

	query := `
		UPDATE fuel_invoices SET
			invoice_number = COALESCE($1, invoice_number),
			invoice_date = COALESCE($2, invoice_date),
			tax_code = COALESCE($3, tax_code),
			total_amount = COALESCE($4, total_amount),
			fuel_quantity = COALESCE($5, fuel_quantity),
			unit_price = COALESCE($6, unit_price),
			is_verified = $7,
			verified_by = $8,
			verified_at = CURRENT_TIMESTAMP,
			verification_notes = $9,
			status = $10,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $11
	`

	_, err = tx.Exec(query,
		req.InvoiceNumber, req.InvoiceDate, req.TaxCode,
		req.TotalAmount, req.FuelQuantity, req.UnitPrice,
		req.Approved, userUUID, req.Notes, status, invoiceID,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update invoice"})
		return
	}

	// Log verification history
	action := "verify"
	if !req.Approved {
		action = "reject"
	}

	historyQuery := `
		INSERT INTO invoice_verification_history (
			invoice_id, user_id, action, notes, created_at
		) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
	`

	_, err = tx.Exec(historyQuery, invoiceID, userUUID, action, req.Notes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to log history"})
		return
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Invoice verification completed",
		"status":  status,
	})
}

// ListInvoices lists invoices with filters
// GET /api/v1/invoices
func (h *InvoiceOCRHandler) ListInvoices(c *gin.Context) {
	status := c.Query("status")
	fuelRecordID := c.Query("fuel_record_id")

	query := `
		SELECT id, fuel_record_id, trip_id, image_url, 
			invoice_number, invoice_date, total_amount, fuel_quantity,
			ocr_confidence, is_verified, status, created_at
		FROM fuel_invoices
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	if status != "" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if fuelRecordID != "" {
		query += fmt.Sprintf(" AND fuel_record_id = $%d", argPos)
		args = append(args, fuelRecordID)
		argPos++
	}

	query += " ORDER BY created_at DESC LIMIT 100"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	invoices := []models.FuelInvoice{}
	for rows.Next() {
		var inv models.FuelInvoice
		err := rows.Scan(
			&inv.ID, &inv.FuelRecordID, &inv.TripID, &inv.ImageURL,
			&inv.InvoiceNumber, &inv.InvoiceDate, &inv.TotalAmount, &inv.FuelQuantity,
			&inv.OCRConfidence, &inv.IsVerified, &inv.Status, &inv.CreatedAt,
		)
		if err != nil {
			continue
		}
		invoices = append(invoices, inv)
	}

	c.JSON(http.StatusOK, invoices)
}
