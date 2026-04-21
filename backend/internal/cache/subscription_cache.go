package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/google/uuid"
)

// SubscriptionCacheInterface defines the cache interface for testing
type SubscriptionCacheInterface interface {
	Get(companyID uuid.UUID) (*CachedSubscription, error)
	Set(companyID uuid.UUID, sub *CachedSubscription, ttl time.Duration) error
	Invalidate(companyID uuid.UUID) error
}

// SubscriptionCache handles caching of subscription data
type SubscriptionCache struct {
	redis *redis.Client
}

// CachedSubscription represents cached subscription data
type CachedSubscription struct {
	Status         string    `json:"status"`
	TrialEndDate   time.Time `json:"trial_end_date"`
	EndDate        time.Time `json:"end_date"`
	GracePeriodEnd time.Time `json:"grace_period_end"`
	PlanID         uuid.UUID `json:"plan_id"`
	CachedAt       time.Time `json:"cached_at"`
}

const (
	// Redis operation timeout
	redisTimeout = 2 * time.Second
)

// NewSubscriptionCache creates a new subscription cache instance
func NewSubscriptionCache(redisClient *redis.Client) *SubscriptionCache {
	return &SubscriptionCache{
		redis: redisClient,
	}
}

// Get retrieves subscription from cache
func (c *SubscriptionCache) Get(companyID uuid.UUID) (*CachedSubscription, error) {
	ctx, cancel := context.WithTimeout(context.Background(), redisTimeout)
	defer cancel()
	
	key := fmt.Sprintf("company_sub:%s", companyID.String())
	
	val, err := c.redis.Get(ctx, key).Result()
	if err == redis.Nil {
		return nil, nil // Cache miss
	}
	if err != nil {
		return nil, fmt.Errorf("redis get error: %w", err)
	}

	var sub CachedSubscription
	if err := json.Unmarshal([]byte(val), &sub); err != nil {
		return nil, fmt.Errorf("json unmarshal error: %w", err)
	}

	return &sub, nil
}

// Set stores subscription in cache with TTL
func (c *SubscriptionCache) Set(companyID uuid.UUID, sub *CachedSubscription, ttl time.Duration) error {
	ctx, cancel := context.WithTimeout(context.Background(), redisTimeout)
	defer cancel()
	
	key := fmt.Sprintf("company_sub:%s", companyID.String())
	
	sub.CachedAt = time.Now()
	data, err := json.Marshal(sub)
	if err != nil {
		return fmt.Errorf("json marshal error: %w", err)
	}

	if err := c.redis.Set(ctx, key, data, ttl).Err(); err != nil {
		return fmt.Errorf("redis set error: %w", err)
	}

	return nil
}

// Invalidate removes subscription from cache
func (c *SubscriptionCache) Invalidate(companyID uuid.UUID) error {
	ctx, cancel := context.WithTimeout(context.Background(), redisTimeout)
	defer cancel()
	
	key := fmt.Sprintf("company_sub:%s", companyID.String())
	
	if err := c.redis.Del(ctx, key).Err(); err != nil {
		return fmt.Errorf("redis del error: %w", err)
	}

	return nil
}

// IsExpired checks if subscription is expired based on status
func (sub *CachedSubscription) IsExpired() bool {
	// Only active and trial are valid states
	return sub.Status != "active" && sub.Status != "trial"
}
