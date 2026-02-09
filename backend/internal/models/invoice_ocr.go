package models

import (
	"time"

	"github.com/google/uuid"
)

// FuelInvoice represents a fuel invoice with OCR data
type FuelInvoice struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	FuelRecordID  uuid.UUID  `json:"fuel_record_id" db:"fuel_record_id"`
	TripID        *uuid.UUID `json:"trip_id,omitempty" db:"trip_id"`
	
	// Image storage
	ImageURL      string  `json:"image_url" db:"image_url"`
	ImageS3Key    *string `json:"image_s3_key,omitempty" db:"image_s3_key"`
	ImageSize     *int    `json:"image_size,omitempty" db:"image_size"`
	
	// OCR extracted data
	InvoiceNumber *string  `json:"invoice_number,omitempty" db:"invoice_number"`
	InvoiceDate   *string  `json:"invoice_date,omitempty" db:"invoice_date"`
	TaxCode       *string  `json:"tax_code,omitempty" db:"tax_code"`
	TotalAmount   *float64 `json:"total_amount,omitempty" db:"total_amount"`
	FuelQuantity  *float64 `json:"fuel_quantity,omitempty" db:"fuel_quantity"`
	UnitPrice     *float64 `json:"unit_price,omitempty" db:"unit_price"`
	
	// OCR metadata
	OCRConfidence      *float64   `json:"ocr_confidence,omitempty" db:"ocr_confidence"`
	OCRRawText         *string    `json:"ocr_raw_text,omitempty" db:"ocr_raw_text"`
	OCRProcessedAt     *time.Time `json:"ocr_processed_at,omitempty" db:"ocr_processed_at"`
	OCRProcessingTime  *int       `json:"ocr_processing_time,omitempty" db:"ocr_processing_time"`
	
	// Verification
	IsVerified        bool       `json:"is_verified" db:"is_verified"`
	VerifiedBy        *uuid.UUID `json:"verified_by,omitempty" db:"verified_by"`
	VerifiedAt        *time.Time `json:"verified_at,omitempty" db:"verified_at"`
	VerificationNotes *string    `json:"verification_notes,omitempty" db:"verification_notes"`
	
	// Status
	Status       string  `json:"status" db:"status"`
	ErrorMessage *string `json:"error_message,omitempty" db:"error_message"`
	RetryCount   int     `json:"retry_count" db:"retry_count"`
	
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
}

// InvoiceVerificationHistory represents audit trail for invoice changes
type InvoiceVerificationHistory struct {
	ID        uuid.UUID `json:"id" db:"id"`
	InvoiceID uuid.UUID `json:"invoice_id" db:"invoice_id"`
	UserID    uuid.UUID `json:"user_id" db:"user_id"`
	Action    string    `json:"action" db:"action"`
	
	FieldName *string `json:"field_name,omitempty" db:"field_name"`
	OldValue  *string `json:"old_value,omitempty" db:"old_value"`
	NewValue  *string `json:"new_value,omitempty" db:"new_value"`
	
	Notes     *string   `json:"notes,omitempty" db:"notes"`
	CreatedAt time.Time `json:"created_at" db:"created_at"`
}

// Request/Response models

// UploadInvoiceRequest for uploading invoice image
type UploadInvoiceRequest struct {
	FuelRecordID uuid.UUID `json:"fuel_record_id" binding:"required"`
	TripID       uuid.UUID `json:"trip_id"`
}

// VerifyInvoiceRequest for manager verification
type VerifyInvoiceRequest struct {
	InvoiceNumber *string  `json:"invoice_number"`
	InvoiceDate   *string  `json:"invoice_date"`
	TaxCode       *string  `json:"tax_code"`
	TotalAmount   *float64 `json:"total_amount"`
	FuelQuantity  *float64 `json:"fuel_quantity"`
	UnitPrice     *float64 `json:"unit_price"`
	Notes         *string  `json:"notes"`
	Approved      bool     `json:"approved" binding:"required"`
}

// AI Service Response models

// AIServiceResponse from Python AI service
type AIServiceResponse struct {
	Status           string                 `json:"status"`
	Data             *AIExtractedData       `json:"data,omitempty"`
	OCRResults       []AITextRegion         `json:"ocr_results,omitempty"`
	TotalTextRegions int                    `json:"total_text_regions"`
	Message          string                 `json:"message,omitempty"`
}

// AIExtractedData from OCR
type AIExtractedData struct {
	InvoiceNumber *string  `json:"invoice_number"`
	InvoiceDate   *string  `json:"invoice_date"`
	TaxCode       *string  `json:"tax_code"`
	TotalAmount   *float64 `json:"total_amount"`
	FuelQuantity  *float64 `json:"fuel_quantity"`
	UnitPrice     *float64 `json:"unit_price"`
	Confidence    float64  `json:"confidence"`
	RawText       string   `json:"raw_text"`
}

// AITextRegion represents detected text with bounding box
type AITextRegion struct {
	Text       string      `json:"text"`
	Confidence float64     `json:"confidence"`
	Box        [][]float64 `json:"box"`
}
