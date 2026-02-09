package models

import (
	"time"

	"github.com/google/uuid"
)

// AuditLog represents a system audit log entry
type AuditLog struct {
	ID           uuid.UUID  `json:"id" db:"id"`
	UserID       *uuid.UUID `json:"user_id" db:"user_id"`
	UserEmail    *string    `json:"user_email" db:"user_email"`
	Action       string     `json:"action" db:"action"`
	ResourceType string     `json:"resource_type" db:"resource_type"`
	ResourceID   *uuid.UUID `json:"resource_id" db:"resource_id"`
	Details      *string    `json:"details" db:"details"`
	IPAddress    *string    `json:"ip_address" db:"ip_address"`
	UserAgent    *string    `json:"user_agent" db:"user_agent"`
	Status       string     `json:"status" db:"status"`
	ErrorMessage *string    `json:"error_message" db:"error_message"`
	Metadata     *string    `json:"metadata" db:"metadata"` // JSONB stored as string
	CreatedAt    time.Time  `json:"created_at" db:"created_at"`
}

// AuditAction types
const (
	ActionCreate = "CREATE"
	ActionUpdate = "UPDATE"
	ActionDelete = "DELETE"
	ActionLogin  = "LOGIN"
	ActionLogout = "LOGOUT"
	ActionView   = "VIEW"
	ActionExport = "EXPORT"
	ActionImport = "IMPORT"
)

// AuditStatus types
const (
	StatusSuccess = "success"
	StatusFailure = "failure"
	StatusError   = "error"
)
