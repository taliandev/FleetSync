package models

import (
	"time"

	"github.com/google/uuid"
)

type SystemSetting struct {
	ID           uuid.UUID  `json:"id"`
	SettingKey   string     `json:"setting_key"`
	SettingValue string     `json:"setting_value"`
	SettingType  string     `json:"setting_type"` // string, boolean, number, json
	Category     string     `json:"category"`
	Description  string     `json:"description,omitempty"`
	UpdatedBy    *uuid.UUID `json:"updated_by,omitempty"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

type GetSettingsRequest struct {
	Category string `form:"category"`
}

type UpdateSettingRequest struct {
	SettingValue string `json:"setting_value" binding:"required"`
}

type UpdateSettingsRequest struct {
	Settings map[string]string `json:"settings" binding:"required"`
}
