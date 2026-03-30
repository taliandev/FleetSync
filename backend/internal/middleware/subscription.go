package middleware

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/cache"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// SubscriptionMiddleware handles subscription validation and soft lock
type SubscriptionMiddleware struct {
	DB    *sql.DB
	Cache cache.SubscriptionCacheInterface
	SM    *models.SubscriptionStateMachine
}

// NewSubscriptionMiddleware creates a new subscription middleware instance
func NewSubscriptionMiddleware(db *sql.DB, cacheImpl cache.SubscriptionCacheInterface) *SubscriptionMiddleware {
	return &SubscriptionMiddleware{
		DB:    db,
		Cache: cacheImpl,
		SM:    models.NewSubscriptionStateMachine(),
	}
}

// SoftLockMiddleware implements soft lock logic
// - Allows READ operations for expired subscriptions
// - Blocks WRITE operations for expired subscriptions
func (m *SubscriptionMiddleware) SoftLockMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		companyID := m.getCompanyID(c)
		if companyID == uuid.Nil {
			// No company ID - skip check (might be admin or public route)
			c.Next()
			return
		}

		// Load subscription (cache-first if available)
		sub := m.loadSubscription(companyID)
		
		if sub == nil {
			// No subscription found - allow (might be new account)
			c.Next()
			return
		}

		// Check if subscription is expired
		if sub.IsExpired() {
			// Check if this is a write operation
			if m.isWriteOperation(c) {
				c.JSON(http.StatusForbidden, gin.H{
					"error":     "subscription_inactive",
					"status":    sub.Status,
					"message":   "Your subscription has expired. Please upgrade to continue creating new data.",
					"can_read":  true,
					"can_write": false,
				})
				c.Abort()
				return
			}
			// Read operation - allow but set flag
			c.Set("subscription_expired", true)
			c.Set("subscription_status", sub.Status)
		}

		c.Next()
	}
}

// loadSubscription loads subscription with cache-first strategy
func (m *SubscriptionMiddleware) loadSubscription(companyID uuid.UUID) *cache.CachedSubscription {
	// Try cache first (if available)
	if m.Cache != nil {
		sub, err := m.Cache.Get(companyID)
		if err != nil {
			// Cache error - log and fallback to DB
			fmt.Printf("Cache error for company %s: %v, falling back to DB\n", companyID, err)
		} else if sub != nil {
			// Cache hit
			return sub
		}
		// Cache miss - continue to DB
	}

	// Load from database
	sub := m.loadFromDB(companyID)
	
	// Cache the result if cache is available
	if sub != nil && m.Cache != nil {
		if err := m.Cache.Set(companyID, sub, 10*time.Minute); err != nil {
			// Log cache set error but don't fail the request
			fmt.Printf("Failed to cache subscription for company %s: %v\n", companyID, err)
		}
	}
	
	return sub
}

// loadFromDB loads subscription from database
func (m *SubscriptionMiddleware) loadFromDB(companyID uuid.UUID) *cache.CachedSubscription {
	var sub cache.CachedSubscription
	var trialEndDate, endDate, gracePeriodEnd sql.NullTime

	err := m.DB.QueryRow(`
		SELECT status, trial_end_date, end_date, grace_period_end_date, plan_id
		FROM company_subscriptions
		WHERE company_id = $1
		ORDER BY created_at DESC
		LIMIT 1
	`, companyID).Scan(
		&sub.Status,
		&trialEndDate,
		&endDate,
		&gracePeriodEnd,
		&sub.PlanID,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil
		}
		// Log error but don't block request
		fmt.Printf("Error loading subscription: %v\n", err)
		return nil
	}

	// Convert sql.NullTime to time.Time
	if trialEndDate.Valid {
		sub.TrialEndDate = trialEndDate.Time
	}
	if endDate.Valid {
		sub.EndDate = endDate.Time
	}
	if gracePeriodEnd.Valid {
		sub.GracePeriodEnd = gracePeriodEnd.Time
	}

	return &sub
}

// getCompanyID extracts company ID from context
func (m *SubscriptionMiddleware) getCompanyID(c *gin.Context) uuid.UUID {
	// Try to get from context (set by auth middleware)
	if companyIDVal, exists := c.Get("company_id"); exists {
		if companyID, ok := companyIDVal.(uuid.UUID); ok {
			return companyID
		}
		// Try string conversion
		if companyIDStr, ok := companyIDVal.(string); ok {
			if companyID, err := uuid.Parse(companyIDStr); err == nil {
				return companyID
			}
		}
	}

	return uuid.Nil
}

// isWriteOperation determines if the request is a write operation
// Uses endpoint metadata instead of just HTTP method
func (m *SubscriptionMiddleware) isWriteOperation(c *gin.Context) bool {
	method := c.Request.Method
	path := c.FullPath()

	// Define write operations by endpoint
	writeEndpoints := map[string]bool{
		// Trips
		"POST /api/trips":                true,
		"PUT /api/trips/:id":             true,
		"DELETE /api/trips/:id":          true,
		"POST /api/trips/:id/accept":     true,
		"POST /api/trips/:id/cargo":      true,
		"DELETE /api/trips/:id/cargo/:cargoId": true,
		
		// Drivers
		"POST /api/drivers":   true,
		"PUT /api/drivers/:id": true,
		"DELETE /api/drivers/:id": true,
		
		// Vehicles
		"POST /api/vehicles":   true,
		"PUT /api/vehicles/:id": true,
		"DELETE /api/vehicles/:id": true,
		
		// Warehouses
		"POST /api/warehouses":   true,
		"PUT /api/warehouses/:id": true,
		"DELETE /api/warehouses/:id": true,
		
		// Products
		"POST /api/products":   true,
		"PUT /api/products/:id": true,
		"DELETE /api/products/:id": true,
		
		// Inventory
		"POST /api/warehouses/:id/inventory": true,
		"POST /api/warehouses/:id/inventory/adjust": true,
		
		// Users
		"POST /api/users":   true,
		"PUT /api/users/:id": true,
		"DELETE /api/users/:id": true,
	}

	// Check if endpoint is in write list
	endpoint := fmt.Sprintf("%s %s", method, path)
	if writeEndpoints[endpoint] {
		return true
	}

	// Fallback: Check HTTP method
	// POST, PUT, DELETE, PATCH are typically write operations
	return method == "POST" || method == "PUT" || method == "DELETE" || method == "PATCH"
}
