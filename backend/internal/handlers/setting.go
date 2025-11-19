package handlers

import (
	"database/sql"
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

// ResetSettings resets settings to default values
func (h *SettingHandler) ResetSettings(c *gin.Context) {
	category := c.Query("category")

	query := `
		UPDATE system_settings
		SET updated_at = CURRENT_TIMESTAMP
	`

	if category != "" {
		query += " WHERE category = $1"
		_, err := h.DB.Exec(query, category)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
			return
		}
	} else {
		_, err := h.DB.Exec(query)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Settings reset successfully"})
}
