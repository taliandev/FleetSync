package models

import (
	"time"

	"github.com/google/uuid"
)

type MessageType string
type RoomStatus string

const (
	MessageTypeText     MessageType = "text"
	MessageTypeImage    MessageType = "image"
	MessageTypeVideo    MessageType = "video"
	MessageTypeAudio    MessageType = "audio"
	MessageTypeFile     MessageType = "file"
	MessageTypeLocation MessageType = "location"
	MessageTypeSystem   MessageType = "system"

	RoomStatusActive   RoomStatus = "active"
	RoomStatusArchived RoomStatus = "archived"
	RoomStatusClosed   RoomStatus = "closed"
)

type ChatRoom struct {
	ID                 uuid.UUID   `json:"id"`
	TripID             uuid.UUID   `json:"trip_id"`
	DriverID           uuid.UUID   `json:"driver_id"`
	Name               *string     `json:"name,omitempty"`
	Status             RoomStatus  `json:"status"`
	Participants       []uuid.UUID `json:"participants"`
	LastMessageAt      *time.Time  `json:"last_message_at,omitempty"`
	LastMessagePreview *string     `json:"last_message_preview,omitempty"`
	CreatedAt          time.Time   `json:"created_at"`
	UpdatedAt          time.Time   `json:"updated_at"`
}

type ChatMessage struct {
	ID          uuid.UUID   `json:"id"`
	RoomID      uuid.UUID   `json:"room_id"`
	SenderID    uuid.UUID   `json:"sender_id"`
	MessageType MessageType `json:"message_type"`
	Content     *string     `json:"content,omitempty"`
	FileURL     *string     `json:"file_url,omitempty"`
	FileName    *string     `json:"file_name,omitempty"`
	FileSize    *int        `json:"file_size,omitempty"`
	FileType    *string     `json:"file_type,omitempty"`
	Latitude    *float64    `json:"latitude,omitempty"`
	Longitude   *float64    `json:"longitude,omitempty"`
	ReplyToID   *uuid.UUID  `json:"reply_to_id,omitempty"`
	EditedAt    *time.Time  `json:"edited_at,omitempty"`
	DeletedAt   *time.Time  `json:"deleted_at,omitempty"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`
}

type SendMessageRequest struct {
	MessageType MessageType `json:"message_type" binding:"required"`
	Content     *string     `json:"content,omitempty"`
	FileURL     *string     `json:"file_url,omitempty"`
	FileName    *string     `json:"file_name,omitempty"`
	FileSize    *int        `json:"file_size,omitempty"`
	FileType    *string     `json:"file_type,omitempty"`
	Latitude    *float64    `json:"latitude,omitempty"`
	Longitude   *float64    `json:"longitude,omitempty"`
	ReplyToID   *uuid.UUID  `json:"reply_to_id,omitempty"`
}

type MarkAsReadRequest struct {
	MessageIDs []uuid.UUID `json:"message_ids" binding:"required"`
}
