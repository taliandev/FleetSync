package tracking

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

// Service orchestrates realtime tracking.
type Service struct {
	db         *sql.DB
	redis      *redis.Client
	hub        *Hub
	persistCh  chan persistRequest
	cancelFunc context.CancelFunc
}

type persistRequest struct {
	tripID    uuid.UUID
	latitude  float64
	longitude float64
	speed     *float64
	heading   *float64
	accuracy  *float64
	recorded  time.Time
}

// DriverMessage is the payload expected from driver websocket clients.
type DriverMessage struct {
	TripID    string   `json:"trip_id"`
	Latitude  float64  `json:"latitude"`
	Longitude float64  `json:"longitude"`
	Speed     *float64 `json:"speed,omitempty"`
	Heading   *float64 `json:"heading,omitempty"`
	Accuracy  *float64 `json:"accuracy,omitempty"`
	Timestamp *int64   `json:"timestamp,omitempty"`
}

// NewService builds a tracking service and starts background workers.
func NewService(db *sql.DB, redis *redis.Client) *Service {
	ctx, cancel := context.WithCancel(context.Background())
	svc := &Service{
		db:         db,
		redis:      redis,
		hub:        NewHub(),
		persistCh:  make(chan persistRequest, 1024),
		cancelFunc: cancel,
	}
	go svc.persistWorker(ctx)
	return svc
}

// Close shuts down the service gracefully.
// Note: Does not close Redis client - that's managed by main.go
func (s *Service) Close() error {
	if s.cancelFunc != nil {
		s.cancelFunc()
	}
	close(s.persistCh)
	s.hub.Shutdown()
	
	// Redis client is shared and managed by main.go
	// Do not close it here
	return nil
}

// Hub exposes the internal websocket hub.
func (s *Service) Hub() *Hub {
	return s.hub
}

// HandleDriverUpdate processes an incoming driver message.
func (s *Service) HandleDriverUpdate(ctx context.Context, userID uuid.UUID, role string, msg DriverMessage) error {
	if msg.TripID == "" {
		return errors.New("trip_id is required")
	}
	tripID, err := uuid.Parse(msg.TripID)
	if err != nil {
		return fmt.Errorf("invalid trip_id: %w", err)
	}

	if msg.Latitude == 0 && msg.Longitude == 0 {
		return errors.New("latitude and longitude are required")
	}

	if err := s.ensureTripOwnership(ctx, userID, role, tripID); err != nil {
		return err
	}

	recordedAt := time.Now().UTC()
	if msg.Timestamp != nil {
		recordedAt = time.UnixMilli(*msg.Timestamp).UTC()
	}

	persist := persistRequest{
		tripID:    tripID,
		latitude:  msg.Latitude,
		longitude: msg.Longitude,
		speed:     msg.Speed,
		heading:   msg.Heading,
		accuracy:  msg.Accuracy,
		recorded:  recordedAt,
	}

	if err := s.cacheLastPoint(ctx, persist); err != nil {
		log.Printf("tracking: failed to cache last point: %v", err)
	}

	select {
	case s.persistCh <- persist:
	default:
		log.Printf("tracking: dropping persist request for trip %s due to backpressure", tripID)
	}

	s.broadcastUpdate(persist)

	return nil
}

// RegisterSubscriber attaches a websocket client to trip updates.
func (s *Service) RegisterSubscriber(tripID uuid.UUID, client *Client) {
	s.hub.Register(tripID, client)
}

// UnregisterSubscriber detaches a websocket client from trip updates.
func (s *Service) UnregisterSubscriber(tripID uuid.UUID, client *Client) {
	s.hub.Unregister(tripID, client)
}

// GetLastPoint retrieves the latest cached location for a trip.
func (s *Service) GetLastPoint(ctx context.Context, tripID uuid.UUID) (*models.GPSLocation, error) {
	key := s.redisKey(tripID)
	if s.redis != nil {
		val, err := s.redis.Get(ctx, key).Bytes()
		if err == nil {
			var loc models.GPSLocation
			if err := json.Unmarshal(val, &loc); err == nil {
				return &loc, nil
			}
		} else if err != redis.Nil {
			return nil, err
		}
	}

	query := `
		SELECT id, trip_id, latitude, longitude, speed, heading, accuracy, recorded_at
		FROM gps_locations
		WHERE trip_id = $1
		ORDER BY recorded_at DESC
		LIMIT 1
	`

	var loc models.GPSLocation
	err := s.db.QueryRowContext(ctx, query, tripID).Scan(
		&loc.ID, &loc.TripID, &loc.Latitude, &loc.Longitude,
		&loc.Speed, &loc.Heading, &loc.Accuracy, &loc.RecordedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	if cacheErr := s.cacheLastPoint(ctx, persistRequest{
		tripID:    loc.TripID,
		latitude:  loc.Latitude,
		longitude: loc.Longitude,
		speed:     loc.Speed,
		heading:   loc.Heading,
		accuracy:  loc.Accuracy,
		recorded:  loc.RecordedAt,
	}); cacheErr != nil {
		log.Printf("tracking: failed to refresh cache from db: %v", cacheErr)
	}

	return &loc, nil
}

func (s *Service) persistWorker(ctx context.Context) {
	for {
		select {
		case <-ctx.Done():
			return
		case req, ok := <-s.persistCh:
			if !ok {
				return
			}
			if err := s.persistToDatabase(ctx, req); err != nil {
				log.Printf("tracking: persist error for trip %s: %v", req.tripID, err)
			}
		}
	}
}

func (s *Service) persistToDatabase(ctx context.Context, req persistRequest) error {
	// Get company_id from trips table
	var companyID uuid.UUID
	err := s.db.QueryRowContext(ctx, "SELECT company_id FROM trips WHERE id = $1", req.tripID).Scan(&companyID)
	if err != nil {
		return fmt.Errorf("failed to get company_id for trip: %w", err)
	}

	query := `
		INSERT INTO gps_locations (trip_id, company_id, latitude, longitude, speed, heading, accuracy, recorded_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`
	_, err = s.db.ExecContext(ctx, query,
		req.tripID, companyID, req.latitude, req.longitude, req.speed, req.heading, req.accuracy, req.recorded,
	)
	return err
}

func (s *Service) ensureTripOwnership(ctx context.Context, userID uuid.UUID, role string, tripID uuid.UUID) error {
	if role != "driver" {
		return nil
	}

	var driverID uuid.UUID
	err := s.db.QueryRowContext(ctx, "SELECT driver_id FROM trips WHERE id = $1", tripID).Scan(&driverID)
	if err == sql.ErrNoRows {
		return errors.New("trip not found")
	}
	if err != nil {
		return fmt.Errorf("failed to verify trip: %w", err)
	}
	if driverID != userID {
		return errors.New("not authorized for this trip")
	}
	return nil
}

func (s *Service) cacheLastPoint(ctx context.Context, req persistRequest) error {
	if s.redis == nil {
		return nil
	}

	data, err := json.Marshal(models.GPSLocation{
		TripID:     req.tripID,
		Latitude:   req.latitude,
		Longitude:  req.longitude,
		Speed:      req.speed,
		Heading:    req.heading,
		Accuracy:   req.accuracy,
		RecordedAt: req.recorded,
	})
	if err != nil {
		return err
	}

	return s.redis.Set(ctx, s.redisKey(req.tripID), data, 0).Err()
}

func (s *Service) broadcastUpdate(req persistRequest) {
	event := map[string]interface{}{
		"type":    "trip_location",
		"trip_id": req.tripID.String(),
		"payload": map[string]interface{}{
			"latitude":  req.latitude,
			"longitude": req.longitude,
			"speed":     req.speed,
			"heading":   req.heading,
			"accuracy":  req.accuracy,
		},
		"recorded_at": req.recorded,
	}

	data, err := json.Marshal(event)
	if err != nil {
		log.Printf("tracking: failed to marshal broadcast event: %v", err)
		return
	}
	s.hub.Broadcast(req.tripID, data)
}

func (s *Service) redisKey(tripID uuid.UUID) string {
	return fmt.Sprintf("trip:last_point:%s", tripID.String())
}
