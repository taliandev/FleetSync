package handlers

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type SettingHandler struct {
	DB *sql.DB
}

// GetSettings retrieves system settings
func (h *SettingHandler) GetSettings(c *gin.Context) {
	category := c.Query("category")

	query := `
		SELECT id, setting_key, setting_value, setting_type, category, description, updated_by, created_at, updated_at
		FROM system_settings
	`

	args := []interface{}{}
	if category != "" {
		query += " WHERE category = $1"
		args = append(args, category)
	}

	query += " ORDER BY category, setting_key"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	settings := []models.SystemSetting{}
	for rows.Next() {
		var setting models.SystemSetting
		err := rows.Scan(
			&setting.ID, &setting.SettingKey, &setting.SettingValue,
			&setting.SettingType, &setting.Category, &setting.Description,
			&setting.UpdatedBy, &setting.CreatedAt, &setting.UpdatedAt,
		)
		if err != nil {
			continue
		}
		settings = append(settings, setting)
	}

	c.JSON(http.StatusOK, settings)
}

// GetSettingByKey retrieves a single setting by key
func (h *SettingHandler) GetSettingByKey(c *gin.Context) {
	key := c.Param("key")

	query := `
		SELECT id, setting_key, setting_value, setting_type, category, description, updated_by, created_at, updated_at
		FROM system_settings
		WHERE setting_key = $1
	`

	var setting models.SystemSetting
	err := h.DB.QueryRow(query, key).Scan(
		&setting.ID, &setting.SettingKey, &setting.SettingValue,
		&setting.SettingType, &setting.Category, &setting.Description,
		&setting.UpdatedBy, &setting.CreatedAt, &setting.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Setting not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, setting)
}

// validateSettingValue validates setting value based on type and key
func validateSettingValue(key, value, settingType string) error {
	switch settingType {
	case "boolean":
		if value != "true" && value != "false" {
			return errors.New("Boolean value must be 'true' or 'false'")
		}
	case "number":
		// Check if value is numeric
		var num float64
		if _, err := fmt.Sscanf(value, "%f", &num); err != nil {
			return errors.New("Value must be a valid number")
		}
		// Specific validations
		switch key {
		case "session_timeout":
			if num < 5 || num > 1440 {
				return errors.New("Session timeout must be between 5 and 1440 minutes")
			}
		case "password_min_length":
			if num < 6 || num > 32 {
				return errors.New("Password minimum length must be between 6 and 32")
			}
		case "max_login_attempts":
			if num < 3 || num > 10 {
				return errors.New("Max login attempts must be between 3 and 10")
			}
		case "backup_retention_days":
			if num < 1 || num > 365 {
				return errors.New("Backup retention days must be between 1 and 365")
			}
		}
	case "string":
		// Specific validations for string fields
		switch key {
		case "backup_frequency":
			if value != "daily" && value != "weekly" && value != "monthly" {
				return errors.New("Backup frequency must be 'daily', 'weekly', or 'monthly'")
			}
		case "timezone":
			// Basic timezone validation (could be more comprehensive)
			if len(value) < 3 {
				return errors.New("Invalid timezone format")
			}
		}
	}
	return nil
}

// UpdateSetting updates a single setting
func (h *SettingHandler) UpdateSetting(c *gin.Context) {
	key := c.Param("key")
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	var req models.UpdateSettingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get setting type for validation
	var settingType string
	err := h.DB.QueryRow("SELECT setting_type FROM system_settings WHERE setting_key = $1", key).Scan(&settingType)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Setting not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Validate value
	if err := validateSettingValue(key, req.SettingValue, settingType); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := `
		UPDATE system_settings
		SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP
		WHERE setting_key = $3
	`

	result, err := h.DB.Exec(query, req.SettingValue, userIDUUID, key)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Setting not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Setting updated successfully"})
}

// UpdateSettings updates multiple settings at once
func (h *SettingHandler) UpdateSettings(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	var req models.UpdateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Get setting types for validation
	settingTypes := make(map[string]string)
	for key := range req.Settings {
		var settingType string
		err := tx.QueryRow("SELECT setting_type FROM system_settings WHERE setting_key = $1", key).Scan(&settingType)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid setting key: " + key})
			return
		}
		settingTypes[key] = settingType
	}

	// Validate all values before updating
	for key, value := range req.Settings {
		if err := validateSettingValue(key, value, settingTypes[key]); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Validation failed for %s: %v", key, err)})
			return
		}
	}

	// Update each setting
	query := `
		UPDATE system_settings
		SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP
		WHERE setting_key = $3
	`

	for key, value := range req.Settings {
		_, err := tx.Exec(query, value, userIDUUID, key)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update setting: " + key})
			return
		}
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Settings updated successfully"})
}

// Default values map for reset functionality
var defaultSettings = map[string]string{
	// General
	"company_name":  "Fleet Management System",
	"system_email":  "admin@fleetmanagement.com",
	"timezone":      "Asia/Ho_Chi_Minh",
	"language":      "vi",
	// Notifications
	"email_notifications": "true",
	"push_notifications":  "true",
	"sms_notifications":   "false",
	"low_fuel_alerts":     "true",
	"incident_alerts":     "true",
	// Security
	"two_factor_auth":     "false",
	"session_timeout":     "30",
	"password_min_length": "8",
	"max_login_attempts":  "5",
	// Integrations
	"google_maps_api_key":     "",
	"sms_gateway_enabled":     "false",
	"email_service_enabled":   "true",
	"payment_gateway_enabled": "false",
	// Backup
	"auto_backup_enabled":   "true",
	"backup_frequency":      "daily",
	"backup_time":           "02:00",
	"backup_retention_days": "30",
}

// ResetSettings resets settings to default values
func (h *SettingHandler) ResetSettings(c *gin.Context) {
	category := c.Query("category")
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	// Start transaction
	tx, err := h.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Get settings to reset
	var query string
	var args []interface{}
	if category != "" {
		query = "SELECT setting_key FROM system_settings WHERE category = $1"
		args = append(args, category)
	} else {
		query = "SELECT setting_key FROM system_settings"
	}

	rows, err := tx.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	// Collect keys to reset
	var keysToReset []string
	for rows.Next() {
		var key string
		if err := rows.Scan(&key); err != nil {
			continue
		}
		keysToReset = append(keysToReset, key)
	}

	// Reset each setting to default value
	updateQuery := `
		UPDATE system_settings
		SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP
		WHERE setting_key = $3
	`

	resetCount := 0
	for _, key := range keysToReset {
		if defaultValue, exists := defaultSettings[key]; exists {
			_, err := tx.Exec(updateQuery, defaultValue, userIDUUID, key)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reset setting: " + key})
				return
			}
			resetCount++
		}
	}

	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":      "Settings reset successfully",
		"reset_count":  resetCount,
		"total_keys":   len(keysToReset),
	})
}
