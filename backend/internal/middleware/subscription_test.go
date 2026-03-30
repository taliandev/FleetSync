package middleware

import (
	"database/sql"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"slog-backend/internal/cache"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func TestSubscriptionMiddleware_SoftLock_ActiveSubscription(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Mock cache with active subscription
	mockCache := &mockSubscriptionCache{
		data: map[uuid.UUID]*cache.CachedSubscription{
			uuid.MustParse("00000000-0000-0000-0000-000000000001"): {
				Status:    "active",
				IsExpired: false,
			},
		},
	}

	middleware := &SubscriptionMiddleware{
		Cache: mockCache,
		SM:    models.NewSubscriptionStateMachine(),
	}

	// Test write operation with active subscription
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest("POST", "/api/trips", nil)
	c.Set("company_id", uuid.MustParse("00000000-0000-0000-0000-000000000001"))

	middleware.SoftLockMiddleware()(c)

	assert.Equal(t, http.StatusOK, w.Code)
}

func TestSubscriptionMiddleware_SoftLock_ExpiredSubscription_WriteBlocked(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Mock cache with expired subscription
	mockCache := &mockSubscriptionCache{
		data: map[uuid.UUID]*cache.CachedSubscription{
			uuid.MustParse("00000000-0000-0000-0000-000000000001"): {
				Status:    "grace_period",
				IsExpired: true,
			},
		},
	}

	middleware := &SubscriptionMiddleware{
		Cache: mockCache,
		SM:    models.NewSubscriptionStateMachine(),
	}

	// Test write operation with expired subscription
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest("POST", "/api/trips", nil)
	c.FullPath()
	c.Set("company_id", uuid.MustParse("00000000-0000-0000-0000-000000000001"))

	middleware.SoftLockMiddleware()(c)

	assert.Equal(t, http.StatusForbidden, w.Code)
}

func TestSubscriptionMiddleware_SoftLock_ExpiredSubscription_ReadAllowed(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Mock cache with expired subscription
	mockCache := &mockSubscriptionCache{
		data: map[uuid.UUID]*cache.CachedSubscription{
			uuid.MustParse("00000000-0000-0000-0000-000000000001"): {
				Status:    "suspended",
				IsExpired: true,
			},
		},
	}

	middleware := &SubscriptionMiddleware{
		Cache: mockCache,
		SM:    models.NewSubscriptionStateMachine(),
	}

	// Test read operation with expired subscription
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest("GET", "/api/trips", nil)
	c.Set("company_id", uuid.MustParse("00000000-0000-0000-0000-000000000001"))

	middleware.SoftLockMiddleware()(c)

	// Should allow read
	assert.NotEqual(t, http.StatusForbidden, w.Code)
	
	// Should set expired flag
	expired, exists := c.Get("subscription_expired")
	assert.True(t, exists)
	assert.True(t, expired.(bool))
}

func TestSubscriptionMiddleware_IsWriteOperation(t *testing.T) {
	gin.SetMode(gin.TestMode)

	middleware := &SubscriptionMiddleware{}

	tests := []struct {
		name     string
		method   string
		path     string
		expected bool
	}{
		{"POST trip", "POST", "/api/trips", true},
		{"GET trips", "GET", "/api/trips", false},
		{"PUT trip", "PUT", "/api/trips/:id", true},
		{"DELETE trip", "DELETE", "/api/trips/:id", true},
		{"POST search", "POST", "/api/trips/search", true}, // Fallback to method
		{"GET profile", "GET", "/api/auth/profile", false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, _ := gin.CreateTestContext(httptest.NewRecorder())
			c.Request = httptest.NewRequest(tt.method, tt.path, nil)
			
			result := middleware.isWriteOperation(c)
			assert.Equal(t, tt.expected, result)
		})
	}
}

// Mock cache for testing
type mockSubscriptionCache struct {
	data map[uuid.UUID]*cache.CachedSubscription
}

func (m *mockSubscriptionCache) Get(companyID uuid.UUID) (*cache.CachedSubscription, error) {
	if sub, ok := m.data[companyID]; ok {
		return sub, nil
	}
	return nil, nil
}

func (m *mockSubscriptionCache) Set(companyID uuid.UUID, sub *cache.CachedSubscription, ttl time.Duration) error {
	m.data[companyID] = sub
	return nil
}

func (m *mockSubscriptionCache) Invalidate(companyID uuid.UUID) error {
	delete(m.data, companyID)
	return nil
}
