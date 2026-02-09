package audit

import (
	"database/sql"
	"encoding/json"
	"log"

	"github.com/google/uuid"
)

type Service struct {
	DB *sql.DB
}

type LogEntry struct {
	UserID       uuid.UUID
	UserEmail    string
	Action       string // CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.
	ResourceType string // user, vehicle, trip, company, etc.
	ResourceID   *uuid.UUID
	Details      string
	IPAddress    string
	UserAgent    string
	Status       string // success, failed
	ErrorMessage string
	Metadata     map[string]interface{}
}

func NewService(db *sql.DB) *Service {
	return &Service{DB: db}
}

// Log creates an audit log entry
func (s *Service) Log(entry LogEntry) error {
	metadataJSON, _ := json.Marshal(entry.Metadata)

	query := `
		INSERT INTO audit_logs (
			user_id, user_email, action, resource_type, resource_id,
			details, ip_address, user_agent, status, error_message, metadata
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
	`

	_, err := s.DB.Exec(query,
		entry.UserID,
		entry.UserEmail,
		entry.Action,
		entry.ResourceType,
		entry.ResourceID,
		entry.Details,
		entry.IPAddress,
		entry.UserAgent,
		entry.Status,
		entry.ErrorMessage,
		metadataJSON,
	)

	if err != nil {
		log.Printf("Failed to create audit log: %v", err)
		return err
	}

	return nil
}

// LogAsync creates an audit log entry asynchronously (non-blocking)
func (s *Service) LogAsync(entry LogEntry) {
	go func() {
		if err := s.Log(entry); err != nil {
			log.Printf("Async audit log failed: %v", err)
		}
	}()
}

// Helper functions for common actions

func (s *Service) LogCreate(userID uuid.UUID, userEmail, resourceType string, resourceID uuid.UUID, details, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "CREATE",
		ResourceType: resourceType,
		ResourceID:   &resourceID,
		Details:      details,
		IPAddress:    ip,
		Status:       "success",
	})
}

func (s *Service) LogUpdate(userID uuid.UUID, userEmail, resourceType string, resourceID uuid.UUID, details, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "UPDATE",
		ResourceType: resourceType,
		ResourceID:   &resourceID,
		Details:      details,
		IPAddress:    ip,
		Status:       "success",
	})
}

func (s *Service) LogDelete(userID uuid.UUID, userEmail, resourceType string, resourceID uuid.UUID, details, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "DELETE",
		ResourceType: resourceType,
		ResourceID:   &resourceID,
		Details:      details,
		IPAddress:    ip,
		Status:       "success",
	})
}

func (s *Service) LogLogin(userID uuid.UUID, userEmail, ip, userAgent string, success bool) {
	status := "success"
	if !success {
		status = "failed"
	}

	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "LOGIN",
		ResourceType: "auth",
		Details:      "User login attempt",
		IPAddress:    ip,
		UserAgent:    userAgent,
		Status:       status,
	})
}

func (s *Service) LogLogout(userID uuid.UUID, userEmail, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "LOGOUT",
		ResourceType: "auth",
		Details:      "User logged out",
		IPAddress:    ip,
		Status:       "success",
	})
}

func (s *Service) LogAccess(userID uuid.UUID, userEmail, resourceType string, resourceID *uuid.UUID, details, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       "ACCESS",
		ResourceType: resourceType,
		ResourceID:   resourceID,
		Details:      details,
		IPAddress:    ip,
		Status:       "success",
	})
}

func (s *Service) LogError(userID uuid.UUID, userEmail, action, resourceType, details, errorMsg, ip string) {
	s.LogAsync(LogEntry{
		UserID:       userID,
		UserEmail:    userEmail,
		Action:       action,
		ResourceType: resourceType,
		Details:      details,
		IPAddress:    ip,
		Status:       "failed",
		ErrorMessage: errorMsg,
	})
}

// GetClientIP extracts IP from various headers
func GetClientIP(headers map[string][]string) string {
	// Try X-Forwarded-For first
	if xff := headers["X-Forwarded-For"]; len(xff) > 0 {
		return xff[0]
	}
	// Try X-Real-IP
	if xri := headers["X-Real-Ip"]; len(xri) > 0 {
		return xri[0]
	}
	// Fallback to RemoteAddr
	if ra := headers["Remote-Addr"]; len(ra) > 0 {
		return ra[0]
	}
	return "unknown"
}
