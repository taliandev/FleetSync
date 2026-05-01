package handlers

import (
	"database/sql"
	"encoding/json"
	"time"


	"github.com/google/uuid"
)

// IdempotencyHandler handles idempotency key operations
type IdempotencyHandler struct {
	db *sql.DB
}

// NewIdempotencyHandler creates a new idempotency handler
func NewIdempotencyHandler(db *sql.DB) *IdempotencyHandler {
	return &IdempotencyHandler{db: db}
}

// CheckIdempotency checks if an idempotency key exists and returns cached response
// Returns: (exists bool, cachedResponse map, error)
func (h *IdempotencyHandler) CheckIdempotency(key string, requestID uuid.UUID) (bool, map[string]interface{}, error) {
	var responseBody []byte
	var responseStatus int
	var expiresAt time.Time

	err := h.db.QueryRow(`
		SELECT response_status, response_body, expires_at
		FROM idempotency_keys
		WHERE key = $1 AND request_id = $2
	`, key, requestID).Scan(&responseStatus, &responseBody, &expiresAt)

	if err == sql.ErrNoRows {
		return false, nil, nil // Key doesn't exist
	}
	if err != nil {
		return false, nil, err
	}

	// Check if expired
	if time.Now().After(expiresAt) {
		// Expired, delete and return false
		h.db.Exec(`DELETE FROM idempotency_keys WHERE key = $1`, key)
		return false, nil, nil
	}

	// Parse response body
	var response map[string]interface{}
	if err := json.Unmarshal(responseBody, &response); err != nil {
		return false, nil, err
	}

	response["_idempotent"] = true // Mark as idempotent response
	return true, response, nil
}

// StoreIdempotency stores an idempotency key with response
func (h *IdempotencyHandler) StoreIdempotency(key string, requestID uuid.UUID, endpoint string, status int, response map[string]interface{}, ttlHours int) error {
	responseBody, err := json.Marshal(response)
	if err != nil {
		return err
	}

	expiresAt := time.Now().Add(time.Duration(ttlHours) * time.Hour)

	_, err = h.db.Exec(`
		INSERT INTO idempotency_keys (key, request_id, endpoint, response_status, response_body, expires_at)
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (key) DO UPDATE
		SET response_status = EXCLUDED.response_status,
		    response_body = EXCLUDED.response_body,
		    expires_at = EXCLUDED.expires_at
	`, key, requestID, endpoint, status, responseBody, expiresAt)

	return err
}

// CleanupExpiredKeys removes expired idempotency keys
func (h *IdempotencyHandler) CleanupExpiredKeys() error {
	_, err := h.db.Exec(`
		DELETE FROM idempotency_keys
		WHERE expires_at < NOW()
	`)
	return err
}

// GenerateIdempotencyKey generates a unique idempotency key
func GenerateIdempotencyKey(userID uuid.UUID, operation string) string {
	return uuid.NewSHA1(uuid.NameSpaceOID, []byte(userID.String()+operation+time.Now().Format("20060102150405"))).String()
}
