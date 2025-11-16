package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type NotificationHandler struct {
	DB *sql.DB
}

// GetNotifications retrieves notifications for current user
func (h *NotificationHandler) GetNotifications(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	unreadOnly := c.Query("unread") == "true"

	query := `
		SELECT id, user_id, type, title, message, data, read, created_at, read_at
		FROM notifications
		WHERE user_id = $1
	`
	if unreadOnly {
		query += " AND read = false"
	}
	query += " ORDER BY created_at DESC LIMIT 50"

	rows, err := h.DB.Query(query, userIDUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}
	defer rows.Close()

	notifications := []models.Notification{}
	for rows.Next() {
		var notif models.Notification
		err := rows.Scan(
			&notif.ID, &notif.UserID, &notif.Type, &notif.Title, &notif.Message,
			&notif.Data, &notif.Read, &notif.CreatedAt, &notif.ReadAt,
		)
		if err != nil {
			continue
		}
		notifications = append(notifications, notif)
	}

	c.JSON(http.StatusOK, notifications)
}

// MarkAsRead marks a notification as read
func (h *NotificationHandler) MarkAsRead(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)
	notifID := c.Param("id")
	notifUUID, err := uuid.Parse(notifID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid notification ID"})
		return
	}

	query := `
		UPDATE notifications
		SET read = true, read_at = CURRENT_TIMESTAMP
		WHERE id = $1 AND user_id = $2
	`
	result, err := h.DB.Exec(query, notifUUID, userIDUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Notification not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Notification marked as read"})
}

// MarkAllAsRead marks all notifications as read for current user
func (h *NotificationHandler) MarkAllAsRead(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userIDUUID := userID.(uuid.UUID)

	query := `
		UPDATE notifications
		SET read = true, read_at = CURRENT_TIMESTAMP
		WHERE user_id = $1 AND read = false
	`
	_, err := h.DB.Exec(query, userIDUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "All notifications marked as read"})
}

// CreateNotification creates a notification (internal use)
func CreateNotification(db *sql.DB, userID uuid.UUID, notifType, title, message string, data interface{}) error {
	var dataJSON *string
	if data != nil {
		bytes, err := json.Marshal(data)
		if err != nil {
			return fmt.Errorf("failed to marshal notification data: %w", err)
		}
		str := string(bytes)
		dataJSON = &str
	}

	query := `
		INSERT INTO notifications (user_id, type, title, message, data)
		VALUES ($1, $2, $3, $4, $5)
	`
	_, err := db.Exec(query, userID, notifType, title, message, dataJSON)
	if err != nil {
		log.Printf("Failed to create notification: %v", err)
		return err
	}
	return nil
}
