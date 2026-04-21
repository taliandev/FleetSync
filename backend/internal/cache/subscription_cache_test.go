package cache

import (
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/go-redis/redis/v8"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func setupTestRedis(t *testing.T) (*redis.Client, *miniredis.Miniredis) {
	mr, err := miniredis.Run()
	if err != nil {
		t.Fatalf("Failed to start miniredis: %v", err)
	}

	client := redis.NewClient(&redis.Options{
		Addr: mr.Addr(),
	})

	return client, mr
}

func TestSubscriptionCache_SetAndGet(t *testing.T) {
	client, mr := setupTestRedis(t)
	defer mr.Close()

	cache := NewSubscriptionCache(client)
	companyID := uuid.New()

	sub := &CachedSubscription{
		Status:       "trial",
		TrialEndDate: time.Now().Add(14 * 24 * time.Hour),
		EndDate:      time.Now().Add(30 * 24 * time.Hour),
		PlanID:       uuid.New(),
		IsExpired:    false,
	}

	// Set cache
	err := cache.Set(companyID, sub, 10*time.Minute)
	assert.NoError(t, err)

	// Get cache
	cached, err := cache.Get(companyID)
	assert.NoError(t, err)
	assert.NotNil(t, cached)
	assert.Equal(t, sub.Status, cached.Status)
	assert.Equal(t, sub.PlanID, cached.PlanID)
}

func TestSubscriptionCache_CacheMiss(t *testing.T) {
	client, mr := setupTestRedis(t)
	defer mr.Close()

	cache := NewSubscriptionCache(client)
	companyID := uuid.New()

	// Get non-existent cache
	cached, err := cache.Get(companyID)
	assert.NoError(t, err)
	assert.Nil(t, cached)
}

func TestSubscriptionCache_Invalidate(t *testing.T) {
	client, mr := setupTestRedis(t)
	defer mr.Close()

	cache := NewSubscriptionCache(client)
	companyID := uuid.New()

	sub := &CachedSubscription{
		Status:    "trial",
		PlanID:    uuid.New(),
		IsExpired: false,
	}

	// Set cache
	err := cache.Set(companyID, sub, 10*time.Minute)
	assert.NoError(t, err)

	// Invalidate
	err = cache.Invalidate(companyID)
	assert.NoError(t, err)

	// Verify cache is gone
	cached, err := cache.Get(companyID)
	assert.NoError(t, err)
	assert.Nil(t, cached)
}

func TestCachedSubscription_IsExpired(t *testing.T) {
	tests := []struct {
		name     string
		status   string
		expected bool
	}{
		{"Active subscription", "active", false},
		{"Trial subscription", "trial", false},
		{"Grace period", "grace_period", true},
		{"Suspended", "suspended", true},
		{"Cancelled", "cancelled", true},
		{"Past due", "past_due", true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			sub := &CachedSubscription{Status: tt.status}
			assert.Equal(t, tt.expected, sub.IsExpired())
		})
	}
}
