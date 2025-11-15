package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"slog-backend/internal/tracking"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

// TrackingHandler manages realtime tracking endpoints.
type TrackingHandler struct {
	Service  *tracking.Service
	upgrader websocket.Upgrader
}

// NewTrackingHandler constructs a handler with sane defaults.
func NewTrackingHandler(service *tracking.Service) *TrackingHandler {
	return &TrackingHandler{
		Service: service,
		upgrader: websocket.Upgrader{
			ReadBufferSize:  1024,
			WriteBufferSize: 1024,
			CheckOrigin: func(r *http.Request) bool {
				return true
			},
		},
	}
}

// DriverStream upgrades to WebSocket for driver GPS updates.
func (h *TrackingHandler) DriverStream(c *gin.Context) {
	conn, err := h.upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		c.Status(http.StatusBadRequest)
		return
	}
	defer conn.Close()

	userIDRaw, _ := c.Get("user_id")
	roleRaw, _ := c.Get("user_role")
	userID, _ := userIDRaw.(uuid.UUID)
	role, _ := roleRaw.(string)

	for {
		_, data, err := conn.ReadMessage()
		if err != nil {
			return
		}

		var msg tracking.DriverMessage
		if err := json.Unmarshal(data, &msg); err != nil {
			_ = conn.WriteJSON(gin.H{"type": "error", "message": "invalid payload"})
			continue
		}

		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		err = h.Service.HandleDriverUpdate(ctx, userID, role, msg)
		cancel()
		if err != nil {
			_ = conn.WriteJSON(gin.H{"type": "error", "message": err.Error()})
			continue
		}

		_ = conn.WriteJSON(gin.H{"type": "ack"})
	}
}

// TripStream allows managers to subscribe to realtime trip updates.
func (h *TrackingHandler) TripStream(c *gin.Context) {
	tripIDParam := c.Param("id")
	tripID, err := uuid.Parse(tripIDParam)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid trip id"})
		return
	}

	conn, err := h.upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		c.Status(http.StatusBadRequest)
		return
	}

	client := tracking.NewClient(conn)
	h.Service.RegisterSubscriber(tripID, client)

	go client.WritePump(func() {
		h.Service.UnregisterSubscriber(tripID, client)
	})

	// Consume incoming frames to detect client disconnects.
	for {
		if _, _, err := conn.ReadMessage(); err != nil {
			client.Stop()
			return
		}
	}
}

// GetLastLocation returns the latest cached location for a trip.
func (h *TrackingHandler) GetLastLocation(c *gin.Context) {
	tripIDParam := c.Param("id")
	tripID, err := uuid.Parse(tripIDParam)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid trip id"})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	location, err := h.Service.GetLastPoint(ctx, tripID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if location == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "no location data"})
		return
	}

	c.JSON(http.StatusOK, location)
}
