package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AuditLogHandler struct {
	DB *sql.DB
}

// GetAuditLogs retrieves audit logs with filtering and pagination
func (h *AuditLogHandler) GetAuditLogs(c *gin.Context) {
	// Parse query parameters
	action := c.Query("action")
	resourceType := c.Query("resource_type")
	userID := c.Query("user_id")
	status := c.Query("status")
	startDate := c.Query("start_date")
	endDate := c.Query("end_date")
	
	// Pagination
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 50
	}
	offset := (page - 1) * limit

	// Build query
	query := `
		SELECT id, user_id, user_email, action, resource_type, resource_id, 
		       details, ip_address, user_agent, status, error_message, 
		       metadata, created_at
		FROM audit_logs
		WHERE 1=1
	`
	countQuery := "SELECT COUNT(*) FROM audit_logs WHERE 1=1"
	
	args := []interface{}{}
	argPos := 1

	// Apply filters
	if action != "" && action != "all" {
		query += fmt.Sprintf(" AND action = $%d", argPos)
		countQuery += fmt.Sprintf(" AND action = $%d", argPos)
		args = append(args, action)
		argPos++
	}

	if resourceType != "" && resourceType != "all" {
		query += fmt.Sprintf(" AND resource_type = $%d", argPos)
		countQuery += fmt.Sprintf(" AND resource_type = $%d", argPos)
		args = append(args, resourceType)
		argPos++
	}

	if userID != "" && userID != "all" {
		userUUID, err := uuid.Parse(userID)
		if err == nil {
			query += fmt.Sprintf(" AND user_id = $%d", argPos)
			countQuery += fmt.Sprintf(" AND user_id = $%d", argPos)
			args = append(args, userUUID)
			argPos++
		}
	}

	if status != "" && status != "all" {
		query += fmt.Sprintf(" AND status = $%d", argPos)
		countQuery += fmt.Sprintf(" AND status = $%d", argPos)
		args = append(args, status)
		argPos++
	}

	if startDate != "" {
		query += fmt.Sprintf(" AND created_at >= $%d", argPos)
		countQuery += fmt.Sprintf(" AND created_at >= $%d", argPos)
		args = append(args, startDate)
		argPos++
	}

	if endDate != "" {
		query += fmt.Sprintf(" AND created_at <= $%d", argPos)
		countQuery += fmt.Sprintf(" AND created_at <= $%d", argPos)
		args = append(args, endDate+" 23:59:59")
		argPos++
	}

	// Get total count
	var total int
	err := h.DB.QueryRow(countQuery, args...).Scan(&total)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to count audit logs"})
		return
	}

	// Add ordering and pagination
	query += fmt.Sprintf(" ORDER BY created_at DESC LIMIT $%d OFFSET $%d", argPos, argPos+1)
	args = append(args, limit, offset)

	// Execute query
	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch audit logs"})
		return
	}
	defer rows.Close()

	logs := []models.AuditLog{}
	for rows.Next() {
		var log models.AuditLog
		err := rows.Scan(
			&log.ID, &log.UserID, &log.UserEmail, &log.Action, &log.ResourceType,
			&log.ResourceID, &log.Details, &log.IPAddress, &log.UserAgent,
			&log.Status, &log.ErrorMessage, &log.Metadata, &log.CreatedAt,
		)
		if err != nil {
			continue
		}
		logs = append(logs, log)
	}

	// Calculate pagination info
	totalPages := (total + limit - 1) / limit

	c.JSON(http.StatusOK, gin.H{
		"logs":        logs,
		"total":       total,
		"page":        page,
		"limit":       limit,
		"total_pages": totalPages,
	})
}

// GetAuditLog retrieves a single audit log by ID
func (h *AuditLogHandler) GetAuditLog(c *gin.Context) {
	logID := c.Param("id")
	logUUID, err := uuid.Parse(logID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid log ID"})
		return
	}

	var log models.AuditLog
	query := `
		SELECT id, user_id, user_email, action, resource_type, resource_id, 
		       details, ip_address, user_agent, status, error_message, 
		       metadata, created_at
		FROM audit_logs
		WHERE id = $1
	`
	
	err = h.DB.QueryRow(query, logUUID).Scan(
		&log.ID, &log.UserID, &log.UserEmail, &log.Action, &log.ResourceType,
		&log.ResourceID, &log.Details, &log.IPAddress, &log.UserAgent,
		&log.Status, &log.ErrorMessage, &log.Metadata, &log.CreatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Audit log not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, log)
}

// CreateAuditLog creates a new audit log entry
func (h *AuditLogHandler) CreateAuditLog(c *gin.Context) {
	var req struct {
		UserID       *uuid.UUID `json:"user_id"`
		UserEmail    *string    `json:"user_email"`
		Action       string     `json:"action" binding:"required"`
		ResourceType string     `json:"resource_type" binding:"required"`
		ResourceID   *uuid.UUID `json:"resource_id"`
		Details      *string    `json:"details"`
		IPAddress    *string    `json:"ip_address"`
		UserAgent    *string    `json:"user_agent"`
		Status       string     `json:"status"`
		ErrorMessage *string    `json:"error_message"`
		Metadata     *string    `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set default status
	if req.Status == "" {
		req.Status = models.StatusSuccess
	}

	// Get IP from request if not provided
	if req.IPAddress == nil {
		ip := c.ClientIP()
		req.IPAddress = &ip
	}

	// Get User-Agent if not provided
	if req.UserAgent == nil {
		ua := c.GetHeader("User-Agent")
		if ua != "" {
			req.UserAgent = &ua
		}
	}

	query := `
		INSERT INTO audit_logs (user_id, user_email, action, resource_type, resource_id, 
		                        details, ip_address, user_agent, status, error_message, metadata)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, created_at
	`

	var log models.AuditLog
	err := h.DB.QueryRow(query,
		req.UserID, req.UserEmail, req.Action, req.ResourceType, req.ResourceID,
		req.Details, req.IPAddress, req.UserAgent, req.Status, req.ErrorMessage, req.Metadata,
	).Scan(&log.ID, &log.CreatedAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create audit log"})
		return
	}

	log.UserID = req.UserID
	log.UserEmail = req.UserEmail
	log.Action = req.Action
	log.ResourceType = req.ResourceType
	log.ResourceID = req.ResourceID
	log.Details = req.Details
	log.IPAddress = req.IPAddress
	log.UserAgent = req.UserAgent
	log.Status = req.Status
	log.ErrorMessage = req.ErrorMessage
	log.Metadata = req.Metadata

	c.JSON(http.StatusCreated, log)
}

// GetAuditStats retrieves audit log statistics
func (h *AuditLogHandler) GetAuditStats(c *gin.Context) {
	startDate := c.Query("start_date")
	endDate := c.Query("end_date")

	// Default to last 30 days if not specified
	if startDate == "" {
		startDate = time.Now().AddDate(0, 0, -30).Format("2006-01-02")
	}
	if endDate == "" {
		endDate = time.Now().Format("2006-01-02")
	}

	stats := make(map[string]interface{})

	// Total logs
	var total int
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM audit_logs 
		WHERE created_at >= $1 AND created_at <= $2
	`, startDate, endDate+" 23:59:59").Scan(&total)
	stats["total"] = total

	// By action
	rows, _ := h.DB.Query(`
		SELECT action, COUNT(*) as count 
		FROM audit_logs 
		WHERE created_at >= $1 AND created_at <= $2
		GROUP BY action
	`, startDate, endDate+" 23:59:59")
	defer rows.Close()

	byAction := make(map[string]int)
	for rows.Next() {
		var action string
		var count int
		rows.Scan(&action, &count)
		byAction[action] = count
	}
	stats["by_action"] = byAction

	// By status
	rows2, _ := h.DB.Query(`
		SELECT status, COUNT(*) as count 
		FROM audit_logs 
		WHERE created_at >= $1 AND created_at <= $2
		GROUP BY status
	`, startDate, endDate+" 23:59:59")
	defer rows2.Close()

	byStatus := make(map[string]int)
	for rows2.Next() {
		var status string
		var count int
		rows2.Scan(&status, &count)
		byStatus[status] = count
	}
	stats["by_status"] = byStatus

	// Top users
	rows3, _ := h.DB.Query(`
		SELECT user_email, COUNT(*) as count 
		FROM audit_logs 
		WHERE created_at >= $1 AND created_at <= $2 AND user_email IS NOT NULL
		GROUP BY user_email
		ORDER BY count DESC
		LIMIT 10
	`, startDate, endDate+" 23:59:59")
	defer rows3.Close()

	topUsers := []map[string]interface{}{}
	for rows3.Next() {
		var email string
		var count int
		rows3.Scan(&email, &count)
		topUsers = append(topUsers, map[string]interface{}{
			"email": email,
			"count": count,
		})
	}
	stats["top_users"] = topUsers

	c.JSON(http.StatusOK, stats)
}
