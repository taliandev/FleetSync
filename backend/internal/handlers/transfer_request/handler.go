package transfer_request

import (
	"database/sql"
)

// Handler handles all transfer request operations
type Handler struct {
	db *sql.DB
}

// NewHandler creates a new transfer request handler
func NewHandler(db *sql.DB) *Handler {
	return &Handler{db: db}
}
