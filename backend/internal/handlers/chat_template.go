package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strings"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type ChatTemplateHandler struct {
	DB *sql.DB
}

// GetTemplates retrieves all chat templates with filters
func (h *ChatTemplateHandler) GetTemplates(c *gin.Context) {
	category := c.Query("category")
	isActive := c.Query("is_active")
	search := c.Query("search")

	query := `
		SELECT id, name, content, category, variables, created_by,
		       is_active, usage_count, created_at, updated_at
		FROM chat_templates
		WHERE 1=1
	`

	args := []interface{}{}
	argPos := 1

	if category != "" {
		query += fmt.Sprintf(" AND category = $%d", argPos)
		args = append(args, category)
		argPos++
	}

	if isActive != "" {
		query += fmt.Sprintf(" AND is_active = $%d", argPos)
		args = append(args, isActive == "true")
		argPos++
	}

	if search != "" {
		query += fmt.Sprintf(" AND (name ILIKE $%d OR content ILIKE $%d)", argPos, argPos)
		searchPattern := "%" + search + "%"
		args = append(args, searchPattern)
		argPos++
	}

	query += " ORDER BY usage_count DESC, created_at DESC LIMIT 50"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get templates"})
		return
	}
	defer rows.Close()

	templates := []models.ChatTemplate{}
	for rows.Next() {
		var template models.ChatTemplate
		var variablesJSON []byte

		err := rows.Scan(
			&template.ID,
			&template.Name,
			&template.Content,
			&template.Category,
			&variablesJSON,
			&template.CreatedBy,
			&template.IsActive,
			&template.UsageCount,
			&template.CreatedAt,
			&template.UpdatedAt,
		)
		if err != nil {
			continue
		}

		if len(variablesJSON) > 0 {
			json.Unmarshal(variablesJSON, &template.Variables)
		}

		templates = append(templates, template)
	}

	c.JSON(http.StatusOK, templates)
}

// GetTemplate retrieves a single template by ID
func (h *ChatTemplateHandler) GetTemplate(c *gin.Context) {
	templateID := c.Param("id")
	templateUUID, err := uuid.Parse(templateID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid template ID"})
		return
	}

	query := `
		SELECT id, name, content, category, variables, created_by,
		       is_active, usage_count, created_at, updated_at
		FROM chat_templates
		WHERE id = $1
	`

	var template models.ChatTemplate
	var variablesJSON []byte

	err = h.DB.QueryRow(query, templateUUID).Scan(
		&template.ID,
		&template.Name,
		&template.Content,
		&template.Category,
		&variablesJSON,
		&template.CreatedBy,
		&template.IsActive,
		&template.UsageCount,
		&template.CreatedAt,
		&template.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Template not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if len(variablesJSON) > 0 {
		json.Unmarshal(variablesJSON, &template.Variables)
	}

	c.JSON(http.StatusOK, template)
}

// CreateTemplate creates a new chat template
func (h *ChatTemplateHandler) CreateTemplate(c *gin.Context) {
	userID, _ := c.Get("user_id")
	createdBy := userID.(uuid.UUID)

	var req models.CreateChatTemplateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate category
	validCategories := []string{"confirmation", "incident", "request", "notification", "safety", "delivery", "general"}
	isValidCategory := false
	for _, cat := range validCategories {
		if req.Category == cat {
			isValidCategory = true
			break
		}
	}
	if !isValidCategory {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid category"})
		return
	}

	// Extract variables from content
	variables := extractVariables(req.Content)
	variablesJSON, _ := json.Marshal(variables)

	templateID := uuid.New()
	query := `
		INSERT INTO chat_templates (
			id, name, content, category, variables, created_by, 
			is_active, usage_count, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		RETURNING created_at
	`

	var createdAt string
	err := h.DB.QueryRow(query,
		templateID,
		req.Name,
		req.Content,
		req.Category,
		variablesJSON,
		createdBy,
		true,
		0,
	).Scan(&createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create template"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":         templateID,
		"name":       req.Name,
		"variables":  variables,
		"created_at": createdAt,
		"message":    "Template created successfully",
	})
}

// UpdateTemplate updates a chat template
func (h *ChatTemplateHandler) UpdateTemplate(c *gin.Context) {
	templateID := c.Param("id")
	templateUUID, err := uuid.Parse(templateID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid template ID"})
		return
	}

	var req models.UpdateChatTemplateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Build update query dynamically
	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.Name != nil {
		updates = append(updates, fmt.Sprintf("name = $%d", argPos))
		args = append(args, *req.Name)
		argPos++
	}

	if req.Content != nil {
		updates = append(updates, fmt.Sprintf("content = $%d", argPos))
		args = append(args, *req.Content)
		argPos++

		// Re-extract variables
		variables := extractVariables(*req.Content)
		variablesJSON, _ := json.Marshal(variables)
		updates = append(updates, fmt.Sprintf("variables = $%d", argPos))
		args = append(args, variablesJSON)
		argPos++
	}

	if req.Category != nil {
		updates = append(updates, fmt.Sprintf("category = $%d", argPos))
		args = append(args, *req.Category)
		argPos++
	}

	if req.IsActive != nil {
		updates = append(updates, fmt.Sprintf("is_active = $%d", argPos))
		args = append(args, *req.IsActive)
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	args = append(args, templateUUID)

	query := fmt.Sprintf("UPDATE chat_templates SET %s WHERE id = $%d", strings.Join(updates, ", "), argPos)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update template"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Template not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Template updated successfully"})
}

// DeleteTemplate deletes a chat template
func (h *ChatTemplateHandler) DeleteTemplate(c *gin.Context) {
	templateID := c.Param("id")
	templateUUID, err := uuid.Parse(templateID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid template ID"})
		return
	}

	query := `DELETE FROM chat_templates WHERE id = $1`

	result, err := h.DB.Exec(query, templateUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete template"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Template not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Template deleted successfully"})
}

// UseTemplate applies a template with variable substitution
func (h *ChatTemplateHandler) UseTemplate(c *gin.Context) {
	var req models.UseTemplateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get template
	query := `
		SELECT id, name, content, variables
		FROM chat_templates
		WHERE id = $1 AND is_active = true
	`

	var template models.ChatTemplate
	var variablesJSON []byte

	err := h.DB.QueryRow(query, req.TemplateID).Scan(
		&template.ID,
		&template.Name,
		&template.Content,
		&variablesJSON,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Template not found or inactive"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if len(variablesJSON) > 0 {
		json.Unmarshal(variablesJSON, &template.Variables)
	}

	// Replace variables in content
	content := template.Content
	for key, value := range req.Variables {
		placeholder := "{" + key + "}"
		content = strings.ReplaceAll(content, placeholder, value)
	}

	// Increment usage count
	h.DB.Exec("UPDATE chat_templates SET usage_count = usage_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1", req.TemplateID)

	c.JSON(http.StatusOK, gin.H{
		"content":   content,
		"variables": template.Variables,
	})
}

// GetCategories returns available template categories
func (h *ChatTemplateHandler) GetCategories(c *gin.Context) {
	categories := []map[string]string{
		{"value": "confirmation", "label": "Xác nhận"},
		{"value": "incident", "label": "Sự cố"},
		{"value": "request", "label": "Yêu cầu"},
		{"value": "notification", "label": "Thông báo"},
		{"value": "safety", "label": "An toàn"},
		{"value": "delivery", "label": "Giao hàng"},
		{"value": "general", "label": "Chung"},
	}

	c.JSON(http.StatusOK, gin.H{"categories": categories})
}

// Helper function to extract variables from content
func extractVariables(content string) []string {
	re := regexp.MustCompile(`\{([a-zA-Z_][a-zA-Z0-9_]*)\}`)
	matches := re.FindAllStringSubmatch(content, -1)

	variables := []string{}
	seen := make(map[string]bool)

	for _, match := range matches {
		if len(match) > 1 {
			varName := match[1]
			if !seen[varName] {
				variables = append(variables, varName)
				seen[varName] = true
			}
		}
	}

	return variables
}
