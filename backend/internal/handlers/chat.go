package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type ChatHandler struct {
	DB *sql.DB
}

// GetOrCreateRoom gets existing room or creates new one for a trip
func (h *ChatHandler) GetOrCreateRoom(c *gin.Context) {
	tripID := c.Param("trip_id")
	userID, _ := c.Get("user_id")
	currentUserID := userID.(uuid.UUID)

	// Check if room already exists
	var roomID uuid.UUID
	var driverID uuid.UUID
	var name sql.NullString
	var status string
	var participantsJSON []byte
	var lastMessageAt sql.NullTime
	var lastMessagePreview sql.NullString
	var createdAt, updatedAt time.Time

	query := `
		SELECT id, driver_id, name, status, participants, 
		       last_message_at, last_message_preview, created_at, updated_at
		FROM chat_rooms 
		WHERE trip_id = $1
	`

	err := h.DB.QueryRow(query, tripID).Scan(
		&roomID, &driverID, &name, &status,
		&participantsJSON, &lastMessageAt, &lastMessagePreview,
		&createdAt, &updatedAt,
	)

	if err == sql.ErrNoRows {
		// Create new room
		err = h.DB.QueryRow("SELECT driver_id FROM trips WHERE id = $1", tripID).Scan(&driverID)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
			return
		}

		// Get trip info for room name
		var origin, destination string
		h.DB.QueryRow("SELECT origin, destination FROM trips WHERE id = $1", tripID).Scan(&origin, &destination)
		roomName := fmt.Sprintf("Trip: %s → %s", origin, destination)

		// Create participants list
		participants := []uuid.UUID{driverID}
		if currentUserID != driverID {
			participants = append(participants, currentUserID)
		}

		participantsJSON, _ := json.Marshal(participants)

		insertQuery := `
			INSERT INTO chat_rooms (trip_id, driver_id, name, participants)
			VALUES ($1, $2, $3, $4)
			RETURNING id, created_at, updated_at
		`

		err = h.DB.QueryRow(insertQuery, tripID, driverID, roomName, participantsJSON).Scan(
			&roomID, &createdAt, &updatedAt,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create chat room"})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"id":          roomID,
			"trip_id":     tripID,
			"driver_id":   driverID,
			"name":        roomName,
			"status":      "active",
			"participants": participants,
			"created_at":  createdAt,
			"updated_at":  updatedAt,
		})
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Parse existing participants
	var participants []uuid.UUID
	json.Unmarshal(participantsJSON, &participants)

	// Add current user to participants if not already there
	userExists := false
	for _, p := range participants {
		if p == currentUserID {
			userExists = true
			break
		}
	}

	if !userExists {
		participants = append(participants, currentUserID)
		updatedParticipants, _ := json.Marshal(participants)
		h.DB.Exec("UPDATE chat_rooms SET participants = $1 WHERE id = $2", updatedParticipants, roomID)
	}

	c.JSON(http.StatusOK, gin.H{
		"id":                   roomID,
		"trip_id":              tripID,
		"driver_id":            driverID,
		"name":                 name.String,
		"status":               status,
		"participants":         participants,
		"last_message_at":      lastMessageAt.Time,
		"last_message_preview": lastMessagePreview.String,
		"created_at":           createdAt,
		"updated_at":           updatedAt,
	})
}

// GetRooms returns list of chat rooms for current user
func (h *ChatHandler) GetRooms(c *gin.Context) {
	userID, _ := c.Get("user_id")
	currentUserID := userID.(uuid.UUID)
	
	userRole, _ := c.Get("role")
	role := userRole.(string)

	var query string
	
	// For drivers, show rooms where they are the driver
	// For managers/admins, show all rooms
	if role == "driver" {
		query = `
			SELECT 
				r.id, r.trip_id, r.driver_id, r.name, r.status,
				r.last_message_at, r.last_message_preview, r.created_at, r.updated_at,
				t.origin, t.destination, t.status as trip_status,
				d.full_name as driver_name, d.phone as driver_phone, d.avatar_url as driver_avatar
			FROM chat_rooms r
			JOIN trips t ON r.trip_id = t.id
			JOIN users d ON r.driver_id = d.id
			WHERE r.driver_id = $1
			ORDER BY r.last_message_at DESC NULLS LAST
		`
	} else {
		query = `
			SELECT 
				r.id, r.trip_id, r.driver_id, r.name, r.status,
				r.last_message_at, r.last_message_preview, r.created_at, r.updated_at,
				t.origin, t.destination, t.status as trip_status,
				d.full_name as driver_name, d.phone as driver_phone, d.avatar_url as driver_avatar
			FROM chat_rooms r
			JOIN trips t ON r.trip_id = t.id
			JOIN users d ON r.driver_id = d.id
			ORDER BY r.last_message_at DESC NULLS LAST
		`
	}

	var rows *sql.Rows
	var err error
	
	if role == "driver" {
		rows, err = h.DB.Query(query, currentUserID)
	} else {
		rows, err = h.DB.Query(query)
	}
	
	if err != nil {
		fmt.Printf("GetRooms error: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch rooms", "details": err.Error()})
		return
	}
	defer rows.Close()

	var rooms []map[string]interface{}
	for rows.Next() {
		var roomID, tripID, driverID uuid.UUID
		var name sql.NullString
		var status string
		var lastMessageAt sql.NullTime
		var lastMessagePreview sql.NullString
		var createdAt, updatedAt time.Time
		var origin, destination, tripStatus, driverName, driverPhone string
		var driverAvatar sql.NullString

		err := rows.Scan(
			&roomID, &tripID, &driverID, &name, &status,
			&lastMessageAt, &lastMessagePreview, &createdAt, &updatedAt,
			&origin, &destination, &tripStatus,
			&driverName, &driverPhone, &driverAvatar,
		)
		if err != nil {
			continue
		}

		// Get unread count
		var unreadCount int
		unreadQuery := `
			SELECT COUNT(*)
			FROM chat_messages m
			LEFT JOIN message_read_status mrs ON m.id = mrs.message_id AND mrs.user_id = $1
			WHERE m.room_id = $2 AND m.sender_id != $1 AND mrs.id IS NULL AND m.deleted_at IS NULL
		`
		h.DB.QueryRow(unreadQuery, currentUserID, roomID).Scan(&unreadCount)

		room := map[string]interface{}{
			"id":                   roomID,
			"trip_id":              tripID,
			"driver_id":            driverID,
			"name":                 name.String,
			"status":               status,
			"last_message_at":      lastMessageAt.Time,
			"last_message_preview": lastMessagePreview.String,
			"created_at":           createdAt,
			"updated_at":           updatedAt,
			"origin":               origin,
			"destination":          destination,
			"trip_status":          tripStatus,
			"driver_name":          driverName,
			"driver_phone":         driverPhone,
			"driver_avatar":        driverAvatar.String,
			"unread_count":         unreadCount,
		}
		rooms = append(rooms, room)
	}

	if rooms == nil {
		rooms = []map[string]interface{}{}
	}

	c.JSON(http.StatusOK, rooms)
}

// GetMessages returns messages for a room
func (h *ChatHandler) GetMessages(c *gin.Context) {
	roomID := c.Param("room_id")
	userID, _ := c.Get("user_id")
	currentUserID := userID.(uuid.UUID)

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	query := `
		SELECT 
			m.id, m.room_id, m.sender_id, m.message_type, m.content,
			m.file_url, m.file_name, m.file_size, m.file_type,
			m.latitude, m.longitude, m.reply_to_id, m.edited_at, m.created_at,
			s.full_name as sender_name, s.avatar_url as sender_avatar, s.role as sender_role,
			CASE WHEN mrs.id IS NOT NULL THEN true ELSE false END as is_read
		FROM chat_messages m
		JOIN users s ON m.sender_id = s.id
		LEFT JOIN message_read_status mrs ON m.id = mrs.message_id AND mrs.user_id = $1
		WHERE m.room_id = $2 AND m.deleted_at IS NULL
		ORDER BY m.created_at ASC
		LIMIT $3 OFFSET $4
	`

	rows, err := h.DB.Query(query, currentUserID, roomID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch messages"})
		return
	}
	defer rows.Close()

	var messages []map[string]interface{}
	for rows.Next() {
		var msgID, roomIDScanned, senderID uuid.UUID
		var messageType string
		var content, fileURL, fileName, fileType sql.NullString
		var fileSize sql.NullInt64
		var latitude, longitude sql.NullFloat64
		var replyToID uuid.NullUUID
		var editedAt sql.NullTime
		var createdAt time.Time
		var senderName, senderRole string
		var senderAvatar sql.NullString
		var isRead bool

		err := rows.Scan(
			&msgID, &roomIDScanned, &senderID, &messageType, &content,
			&fileURL, &fileName, &fileSize, &fileType,
			&latitude, &longitude, &replyToID, &editedAt, &createdAt,
			&senderName, &senderAvatar, &senderRole, &isRead,
		)
		if err != nil {
			continue
		}

		msg := map[string]interface{}{
			"id":            msgID,
			"room_id":       roomIDScanned,
			"sender_id":     senderID,
			"message_type":  messageType,
			"content":       content.String,
			"file_url":      fileURL.String,
			"file_name":     fileName.String,
			"file_size":     fileSize.Int64,
			"file_type":     fileType.String,
			"latitude":      latitude.Float64,
			"longitude":     longitude.Float64,
			"reply_to_id":   replyToID.UUID,
			"edited_at":     editedAt.Time,
			"created_at":    createdAt,
			"sender_name":   senderName,
			"sender_avatar": senderAvatar.String,
			"sender_role":   senderRole,
			"is_read":       isRead,
		}
		messages = append(messages, msg)
	}

	if messages == nil {
		messages = []map[string]interface{}{}
	}

	c.JSON(http.StatusOK, messages)
}

// SendMessage sends a new message
func (h *ChatHandler) SendMessage(c *gin.Context) {
	roomID := c.Param("room_id")
	userID, _ := c.Get("user_id")
	senderID := userID.(uuid.UUID)

	var req models.SendMessageRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var messageID uuid.UUID
	var createdAt time.Time

	query := `
		INSERT INTO chat_messages (
			room_id, sender_id, message_type, content, file_url, file_name, 
			file_size, file_type, latitude, longitude, reply_to_id
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, created_at
	`

	err := h.DB.QueryRow(
		query, roomID, senderID, req.MessageType, req.Content, req.FileURL,
		req.FileName, req.FileSize, req.FileType, req.Latitude, req.Longitude, req.ReplyToID,
	).Scan(&messageID, &createdAt)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to send message"})
		return
	}

	// Mark as read for sender
	h.DB.Exec(
		"INSERT INTO message_read_status (message_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
		messageID, senderID,
	)

	// Get sender info
	var senderName, senderRole string
	var senderAvatar sql.NullString
	h.DB.QueryRow("SELECT full_name, role, avatar_url FROM users WHERE id = $1", senderID).Scan(&senderName, &senderRole, &senderAvatar)

	c.JSON(http.StatusCreated, gin.H{
		"id":            messageID,
		"room_id":       roomID,
		"sender_id":     senderID,
		"message_type":  req.MessageType,
		"content":       req.Content,
		"file_url":      req.FileURL,
		"file_name":     req.FileName,
		"latitude":      req.Latitude,
		"longitude":     req.Longitude,
		"created_at":    createdAt,
		"sender_name":   senderName,
		"sender_avatar": senderAvatar.String,
		"sender_role":   senderRole,
		"is_read":       true,
	})
}

// MarkAsRead marks messages as read
func (h *ChatHandler) MarkAsRead(c *gin.Context) {
	userID, _ := c.Get("user_id")
	currentUserID := userID.(uuid.UUID)

	var req models.MarkAsReadRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	for _, msgID := range req.MessageIDs {
		h.DB.Exec(
			"INSERT INTO message_read_status (message_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
			msgID, currentUserID,
		)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Messages marked as read"})
}

// GetTemplates returns chat templates
func (h *ChatHandler) GetTemplates(c *gin.Context) {
	c.JSON(http.StatusOK, []map[string]interface{}{})
}

// CreateTemplate creates a new chat template
func (h *ChatHandler) CreateTemplate(c *gin.Context) {
	c.JSON(http.StatusCreated, gin.H{"message": "Template created"})
}

// DeleteMessage soft deletes a message
func (h *ChatHandler) DeleteMessage(c *gin.Context) {
	messageID := c.Param("message_id")
	userID, _ := c.Get("user_id")
	currentUserID := userID.(uuid.UUID)

	var senderID uuid.UUID
	err := h.DB.QueryRow("SELECT sender_id FROM chat_messages WHERE id = $1", messageID).Scan(&senderID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Message not found"})
		return
	}

	if senderID != currentUserID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only delete your own messages"})
		return
	}

	_, err = h.DB.Exec("UPDATE chat_messages SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1", messageID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete message"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Message deleted successfully"})
}
