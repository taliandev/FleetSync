package tracking

import (
	"sync"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

// Client represents a WebSocket subscriber listening for trip updates.
type Client struct {
	conn      *websocket.Conn
	send      chan []byte
	closeOnce sync.Once
}

// NewClient creates a client around an upgraded WebSocket connection.
func NewClient(conn *websocket.Conn) *Client {
	return &Client{
		conn: conn,
		send: make(chan []byte, 32),
	}
}

// WritePump pushes messages from the send channel to the websocket connection.
func (c *Client) WritePump(onClose func()) {
	defer func() {
		c.Stop()
		_ = c.conn.Close()
		if onClose != nil {
			onClose()
		}
	}()

	for msg := range c.send {
		if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
			return
		}
	}
}

// Stop terminates the client send loop.
func (c *Client) Stop() {
	c.closeOnce.Do(func() {
		close(c.send)
	})
}

// Hub manages WebSocket subscribers per trip.
type Hub struct {
	mu       sync.RWMutex
	clients  map[uuid.UUID]map[*Client]struct{}
	shutdown chan struct{}
}

// NewHub constructs a hub instance.
func NewHub() *Hub {
	return &Hub{
		clients:  make(map[uuid.UUID]map[*Client]struct{}),
		shutdown: make(chan struct{}),
	}
}

// Register adds a client to receive updates for a trip.
func (h *Hub) Register(tripID uuid.UUID, client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if _, ok := h.clients[tripID]; !ok {
		h.clients[tripID] = make(map[*Client]struct{})
	}
	h.clients[tripID][client] = struct{}{}
}

// Unregister removes a client subscription from a trip.
func (h *Hub) Unregister(tripID uuid.UUID, client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if subs, ok := h.clients[tripID]; ok {
		if _, exists := subs[client]; exists {
			delete(subs, client)
			client.Stop()
			if len(subs) == 0 {
				delete(h.clients, tripID)
			}
		}
	}
}

// Broadcast sends a message to all subscribers of a trip.
func (h *Hub) Broadcast(tripID uuid.UUID, payload []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	subs, ok := h.clients[tripID]
	if !ok {
		return
	}

	for client := range subs {
		select {
		case client.send <- payload:
		default:
			// backpressure: drop client
			go h.Unregister(tripID, client)
		}
	}
}

// Shutdown closes all client connections.
func (h *Hub) Shutdown() {
	h.mu.Lock()
	defer h.mu.Unlock()

	select {
	case <-h.shutdown:
		return
	default:
		close(h.shutdown)
	}

	for tripID, subs := range h.clients {
		for client := range subs {
			client.Stop()
			_ = client.conn.Close()
		}
		delete(h.clients, tripID)
	}
}
