package handlers

import (
	"net/http"
	"strconv"

	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type BackupHandler struct {
	BackupService *services.BackupService
}

// CreateBackup creates a manual backup
// @Summary Create database backup
// @Description Creates a manual backup of the database
// @Tags backups
// @Accept json
// @Produce json
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]string
// @Router /backups [post]
func (h *BackupHandler) CreateBackup(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}
	userIDUUID := userID.(uuid.UUID)

	// Create backup in background (non-blocking)
	result, err := h.BackupService.CreateDatabaseBackup(&userIDUUID, "manual")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":          "Backup created successfully",
		"backup_id":        result.ID,
		"file_path":        result.FilePath,
		"file_size_bytes":  result.FileSize,
		"file_size_mb":     float64(result.FileSize) / 1024 / 1024,
		"duration_seconds": result.Duration.Seconds(),
	})
}

// ListBackups returns backup history
// @Summary List all backups
// @Description Returns a list of all backups with pagination
// @Tags backups
// @Accept json
// @Produce json
// @Param limit query int false "Limit" default(50)
// @Param offset query int false "Offset" default(0)
// @Success 200 {object} models.BackupListResponse
// @Failure 500 {object} map[string]string
// @Router /backups [get]
func (h *BackupHandler) ListBackups(c *gin.Context) {
	limit := 50
	if l := c.Query("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil {
			limit = parsed
		}
	}

	offset := 0
	if o := c.Query("offset"); o != "" {
		if parsed, err := strconv.Atoi(o); err == nil {
			offset = parsed
		}
	}

	backups, total, err := h.BackupService.ListBackups(limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"backups": backups,
		"total":   total,
		"limit":   limit,
		"offset":  offset,
	})
}

// RestoreBackup restores from a backup
// @Summary Restore database from backup
// @Description Restores the database from a specific backup file
// @Tags backups
// @Accept json
// @Produce json
// @Param id path string true "Backup ID"
// @Success 200 {object} map[string]string
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /backups/{id}/restore [post]
func (h *BackupHandler) RestoreBackup(c *gin.Context) {
	backupID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid backup ID"})
		return
	}

	err = h.BackupService.RestoreDatabaseBackup(backupID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "Database restored successfully",
		"backup_id": backupID,
	})
}

// GetLastBackup returns the most recent backup info
// @Summary Get last backup
// @Description Returns information about the most recent completed backup
// @Tags backups
// @Accept json
// @Produce json
// @Success 200 {object} map[string]interface{}
// @Router /backups/last [get]
func (h *BackupHandler) GetLastBackup(c *gin.Context) {
	lastBackup, err := h.BackupService.GetLastBackup()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"last_backup": lastBackup,
	})
}

// GetBackupStats returns backup statistics
// @Summary Get backup statistics
// @Description Returns statistics about backups (total, size, etc)
// @Tags backups
// @Accept json
// @Produce json
// @Success 200 {object} map[string]interface{}
// @Router /backups/stats [get]
func (h *BackupHandler) GetBackupStats(c *gin.Context) {
	stats, err := h.BackupService.GetBackupStats()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// CleanupOldBackups manually triggers cleanup of old backups
// @Summary Cleanup old backups
// @Description Deletes backups older than retention days
// @Tags backups
// @Accept json
// @Produce json
// @Param retention_days query int false "Retention days" default(30)
// @Success 200 {object} map[string]interface{}
// @Router /backups/cleanup [post]
func (h *BackupHandler) CleanupOldBackups(c *gin.Context) {
	retentionDays := 30
	if r := c.Query("retention_days"); r != "" {
		if parsed, err := strconv.Atoi(r); err == nil {
			retentionDays = parsed
		}
	}

	deletedCount, err := h.BackupService.CleanupOldBackups(retentionDays)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":        "Cleanup completed",
		"deleted_count":  deletedCount,
		"retention_days": retentionDays,
	})
}
