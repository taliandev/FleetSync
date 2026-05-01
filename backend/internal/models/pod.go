package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
)

type ProofOfDelivery struct {
	ID                  uuid.UUID      `json:"id" db:"id"`
	TripID              uuid.UUID      `json:"trip_id" db:"trip_id"`
	LoadingPhotos       pq.StringArray `json:"loading_photos" db:"loading_photos"`
	LoadingTimestamp    *time.Time     `json:"loading_timestamp" db:"loading_timestamp"`
	LoadingLocationLat  *float64       `json:"loading_location_lat" db:"loading_location_lat"`
	LoadingLocationLng  *float64       `json:"loading_location_lng" db:"loading_location_lng"`
	LoadingNotes        *string        `json:"loading_notes" db:"loading_notes"`
	// Sender (Warehouse Export Staff) Info
	SenderName          *string        `json:"sender_name" db:"sender_name"`
	SenderPosition      *string        `json:"sender_position" db:"sender_position"`
	SenderIDPhoto       *string        `json:"sender_id_photo" db:"sender_id_photo"`
	SenderSignature     *string        `json:"sender_signature" db:"sender_signature"`
	// Driver (Receiving Cargo) Info
	DriverIDPhoto       *string        `json:"driver_id_photo" db:"driver_id_photo"`
	DriverSignature     *string        `json:"driver_signature" db:"driver_signature"`
	// Delivery Info
	DeliveryPhotos      pq.StringArray `json:"delivery_photos" db:"delivery_photos"`
	DeliveryTimestamp   *time.Time     `json:"delivery_timestamp" db:"delivery_timestamp"`
	DeliveryLocationLat *float64       `json:"delivery_location_lat" db:"delivery_location_lat"`
	DeliveryLocationLng *float64       `json:"delivery_location_lng" db:"delivery_location_lng"`
	// Recipient (Warehouse Import Staff) Info
	RecipientName       *string        `json:"recipient_name" db:"recipient_name"`
	RecipientPosition   *string        `json:"recipient_position" db:"recipient_position"`
	RecipientIDPhoto    *string        `json:"recipient_id_photo" db:"recipient_id_photo"`
	RecipientSignature  *string        `json:"recipient_signature" db:"recipient_signature"`
	DeliveryNotes       *string        `json:"delivery_notes" db:"delivery_notes"`
	// Metadata
	DriverID            uuid.UUID      `json:"driver_id" db:"driver_id"`
	CreatedAt           time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt           time.Time      `json:"updated_at" db:"updated_at"`
	PODPdfURL           *string        `json:"pod_pdf_url" db:"pod_pdf_url"`
	PDFGeneratedAt      *time.Time     `json:"pdf_generated_at" db:"pdf_generated_at"`
}

type PODCargoVerification struct {
	ID                 uuid.UUID  `json:"id" db:"id"`
	PODID              uuid.UUID  `json:"pod_id" db:"pod_id"`
	CargoID            *uuid.UUID `json:"cargo_id" db:"cargo_id"`
	ScanType           string     `json:"scan_type" db:"scan_type"`
	Barcode            string     `json:"barcode" db:"barcode"`
	ScannedAt          time.Time  `json:"scanned_at" db:"scanned_at"`
	ScannedLocationLat *float64   `json:"scanned_location_lat" db:"scanned_location_lat"`
	ScannedLocationLng *float64   `json:"scanned_location_lng" db:"scanned_location_lng"`
	IsVerified         bool       `json:"is_verified" db:"is_verified"`
	VerificationNotes  *string    `json:"verification_notes" db:"verification_notes"`
}

// Request DTOs
type CreateLoadingPODRequest struct {
	TripID          string   `json:"trip_id" binding:"required"`
	LoadingPhotos   []string `json:"loading_photos"`
	LoadingNotes    string   `json:"loading_notes"`
	// Sender (Warehouse Export Staff) Info
	SenderName      string   `json:"sender_name" binding:"required"`
	SenderPosition  string   `json:"sender_position"`
	SenderIDPhoto   string   `json:"sender_id_photo"`
	SenderSignature string   `json:"sender_signature"` // Validate in handler
	// Driver (Receiving Cargo) Info
	DriverIDPhoto   string   `json:"driver_id_photo"`   // Validate in handler
	DriverSignature string   `json:"driver_signature"`  // Validate in handler
	// Location
	LocationLat     float64  `json:"location_lat"`
	LocationLng     float64  `json:"location_lng"`
	ScannedBarcodes []string `json:"scanned_barcodes"`
}

type CreateDeliveryPODRequest struct {
	TripID             string                    `json:"trip_id" binding:"required"`
	DeliveryPhotos     []string                  `json:"delivery_photos" binding:"required"`
	RecipientName      string                    `json:"recipient_name" binding:"required"`
	RecipientPosition  string                    `json:"recipient_position"`
	RecipientIDPhoto   string                    `json:"recipient_id_photo"`
	RecipientSignature string                    `json:"recipient_signature" binding:"required"`
	DeliveryNotes      string                    `json:"delivery_notes"`
	LocationLat        float64                   `json:"location_lat" binding:"required"`
	LocationLng        float64                   `json:"location_lng" binding:"required"`
	ScannedBarcodes    []string                  `json:"scanned_barcodes"`
	// Partial Delivery Support (W2W Transfer Request System)
	CargoItems         []PartialDeliveryItem     `json:"cargo_items"` // Optional: if not provided, assumes full delivery
}

// PartialDeliveryItem represents delivery status for each cargo item
type PartialDeliveryItem struct {
	ProductID        string `json:"product_id" binding:"required"`
	DeliveredQty     int    `json:"delivered_qty" binding:"required,min=0"`
	DamagedQty       int    `json:"damaged_qty" binding:"min=0"`
	LostQty          int    `json:"lost_qty" binding:"min=0"`
	DamageReason     string `json:"damage_reason"`     // Required if damaged_qty > 0
	DamagePhotos     []string `json:"damage_photos"`   // Photos of damaged items
	LostReason       string `json:"lost_reason"`       // Required if lost_qty > 0
}

type PODResponse struct {
	POD                 ProofOfDelivery         `json:"pod"`
	CargoVerifications  []PODCargoVerification  `json:"cargo_verifications"`
	Trip                *Trip                   `json:"trip,omitempty"`
}
