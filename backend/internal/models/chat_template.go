package models

import (
	"time"

	"github.com/google/uuid"
)

type ChatTemplate struct {
	ID          uuid.UUID `json:"id"`
	Name        string    `json:"name"`
	Content     string    `json:"content"`
	Category    string    `json:"category"`
	Variables   []string  `json:"variables"`
	CreatedBy   uuid.UUID `json:"created_by"`
	IsActive    bool      `json:"is_active"`
	UsageCount  int       `json:"usage_count"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type CreateChatTemplateRequest struct {
	Name     string `json:"name" binding:"required,min=3,max=100"`
	Content  string `json:"content" binding:"required,min=10,max=1000"`
	Category string `json:"category" binding:"required"`
}

type UpdateChatTemplateRequest struct {
	Name     *string `json:"name"`
	Content  *string `json:"content"`
	Category *string `json:"category"`
	IsActive *bool   `json:"is_active"`
}

type UseTemplateRequest struct {
	TemplateID uuid.UUID         `json:"template_id" binding:"required"`
	Variables  map[string]string `json:"variables"`
}

type UseTemplateResponse struct {
	Content   string   `json:"content"`
	Variables []string `json:"variables"`
}
