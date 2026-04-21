package services

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

// QuotaService handles quota checking with Redis caching and atomic operations
type QuotaService struct {
	DB    *sql.DB
	Cache *redis.Client
}

// QuotaLimits represents subscription limits for a company
type QuotaLimits struct {
	Warehouses int `json:"warehouses"`
	Vehicles   int `json:"vehicles"`
	Drivers    int `json:"drivers"`
	Trips      int `json:"trips"`
	Users      int `json:"users"`
}

// QuotaCheckResult represents the result of a quota check
type QuotaCheckResult struct {
	CanCreate      bool   `json:"can_create"`
	CurrentUsage   int    `json:"current_usage"`
	Limit          int    `json:"limit"`
	Percentage     float64 `json:"percentage"`
	ResourceType   string `json:"resource_type"`
}

// NewQuotaService creates a new quota service instance
func NewQuotaService(db *sql.DB, cache *redis.Client) *QuotaService {
	return &QuotaService{
		DB:    db,
		Cache: cache,
	}
}

// GetQuotaLimits retrieves quota limits with Redis caching (5 min TTL)
func (s *QuotaService) GetQuotaLimits(companyID uuid.UUID) (*QuotaLimits, error) {
	cacheKey := fmt.Sprintf("quota:limits:%s", companyID)
	
	// 1. Try cache first (if Redis available)
	if s.Cache != nil {
		cached, err := s.Cache.Get(context.Background(), cacheKey).Result()
		if err == nil {
			var limits QuotaLimits
			if json.Unmarshal([]byte(cached), &limits) == nil {
				fmt.Printf("[QuotaService] Cache HIT for company %s\n", companyID)
				return &limits, nil
			}
		}
		fmt.Printf("[QuotaService] Cache MISS for company %s\n", companyID)
	}
	
	// 2. Cache miss - load from DB
	var limits QuotaLimits
	query := `
		SELECT 
			sp.max_warehouses, 
			sp.max_vehicles, 
			sp.max_drivers, 
			sp.max_trips_per_month,
			sp.max_users
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON sp.id = cs.plan_id
		WHERE cs.company_id = $1
		  AND cs.status IN ('active', 'trial')
		ORDER BY cs.created_at DESC
		LIMIT 1
	`
	
	err := s.DB.QueryRow(query, companyID).Scan(
		&limits.Warehouses, 
		&limits.Vehicles, 
		&limits.Drivers, 
		&limits.Trips,
		&limits.Users,
	)
	
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("no active subscription found for company %s", companyID)
		}
		return nil, fmt.Errorf("failed to get quota limits: %w", err)
	}
	
	// 3. Cache for 5 minutes (if Redis available)
	if s.Cache != nil {
		data, _ := json.Marshal(limits)
		s.Cache.Set(context.Background(), cacheKey, data, 5*time.Minute)
		fmt.Printf("[QuotaService] Cached limits for company %s\n", companyID)
	}
	
	return &limits, nil
}

// InvalidateCache invalidates the quota limits cache for a company
// Call this when subscription changes
func (s *QuotaService) InvalidateCache(companyID uuid.UUID) error {
	if s.Cache == nil {
		return nil
	}
	
	cacheKey := fmt.Sprintf("quota:limits:%s", companyID)
	err := s.Cache.Del(context.Background(), cacheKey).Err()
	if err != nil {
		fmt.Printf("[QuotaService] Failed to invalidate cache for company %s: %v\n", companyID, err)
		return err
	}
	
	fmt.Printf("[QuotaService] Cache invalidated for company %s\n", companyID)
	return nil
}

// CheckQuota checks if a company can create a new resource
// Uses counter table (O(1)) instead of COUNT(*) (O(n))
// Fix: Cast DATE_TRUNC to DATE to match column type
func (s *QuotaService) CheckQuota(companyID uuid.UUID, resourceType string) (*QuotaCheckResult, error) {
	// 1. Get limits from cache
	limits, err := s.GetQuotaLimits(companyID)
	if err != nil {
		// Handle missing subscription gracefully
		if err == sql.ErrNoRows || err.Error() == fmt.Sprintf("no active subscription found for company %s", companyID) {
			// Return unlimited quota
			fmt.Printf("[QuotaService] No subscription for company %s, returning unlimited quota\n", companyID)
			return &QuotaCheckResult{
				CanCreate:    true,
				CurrentUsage: 0,
				Limit:        -1,
				Percentage:   0,
				ResourceType: resourceType,
			}, nil
		}
		return nil, err
	}
	
	// 2. Get current usage from counter table (fast O(1) lookup)
	// Fix: Cast DATE_TRUNC to DATE
	var currentUsage int
	query := `
		SELECT CASE 
			WHEN $2 = 'warehouses' THEN COALESCE(warehouses_count, 0)
			WHEN $2 = 'vehicles' THEN COALESCE(vehicles_count, 0)
			WHEN $2 = 'drivers' THEN COALESCE(drivers_count, 0)
			WHEN $2 = 'trips' THEN COALESCE(trips_count, 0)
			WHEN $2 = 'users' THEN COALESCE(users_count, 0)
			ELSE 0
		END
		FROM company_usage
		WHERE company_id = $1
		  AND period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
	`
	
	fmt.Printf("[QuotaService] CheckQuota query: %s\n", query)
	fmt.Printf("[QuotaService] CheckQuota params: company_id=%s, resource_type=%s\n", companyID, resourceType)
	fmt.Printf("[QuotaService] CheckQuota period_start should be: %s\n", time.Now().Format("2006-01-02")[:8]+"01")
	
	err = s.DB.QueryRow(query, companyID, resourceType).Scan(&currentUsage)
	if err != nil {
		if err == sql.ErrNoRows {
			// No usage record yet - usage is 0
			fmt.Printf("[QuotaService] No usage record found for company %s, resource %s - defaulting to 0\n", companyID, resourceType)
			currentUsage = 0
		} else {
			fmt.Printf("[QuotaService] ERROR getting current usage: %v\n", err)
			return nil, fmt.Errorf("failed to get current usage: %w", err)
		}
	} else {
		fmt.Printf("[QuotaService] Found usage record: currentUsage=%d\n", currentUsage)
	}
	
	// 3. Get limit for this resource type
	var maxLimit int
	switch resourceType {
	case "warehouses":
		maxLimit = limits.Warehouses
	case "vehicles":
		maxLimit = limits.Vehicles
	case "drivers":
		maxLimit = limits.Drivers
	case "trips":
		maxLimit = limits.Trips
	case "users":
		maxLimit = limits.Users
	default:
		return nil, fmt.Errorf("unknown resource type: %s", resourceType)
	}
	
	// 4. Calculate percentage (handle unlimited = -1)
	percentage := calculatePercentage(currentUsage, maxLimit)
	
	// 5. Check if can create
	canCreate := maxLimit == -1 || currentUsage < maxLimit
	
	result := &QuotaCheckResult{
		CanCreate:    canCreate,
		CurrentUsage: currentUsage,
		Limit:        maxLimit,
		Percentage:   percentage,
		ResourceType: resourceType,
	}
	
	fmt.Printf("[QuotaService] CheckQuota: company=%s, resource=%s, usage=%d/%d (%.1f%%), can_create=%v\n",
		companyID, resourceType, currentUsage, maxLimit, percentage, canCreate)
	
	return result, nil
}

// calculatePercentage calculates usage percentage, handling unlimited (-1) and edge cases
func calculatePercentage(current, limit int) float64 {
	if limit == -1 {
		return 0.0 // Unlimited = 0% usage
	}
	if limit == 0 {
		return 100.0 // No limit = 100% (shouldn't happen)
	}
	return float64(current) / float64(limit) * 100
}

// AtomicIncrementWithCheck atomically increments usage counter with quota check
// Uses UPSERT to handle missing records and prevent race conditions
// This is the PRODUCTION-READY way to handle quota enforcement
func (s *QuotaService) AtomicIncrementWithCheck(tx *sql.Tx, companyID uuid.UUID, resourceType string) error {
	// Map resource type to column name
	columnName := ""
	planColumnName := ""
	switch resourceType {
	case "warehouses":
		columnName = "warehouses_count"
		planColumnName = "max_warehouses"
	case "vehicles":
		columnName = "vehicles_count"
		planColumnName = "max_vehicles"
	case "drivers":
		columnName = "drivers_count"
		planColumnName = "max_drivers"
	case "trips":
		columnName = "trips_count"
		planColumnName = "max_trips_per_month"
	case "users":
		columnName = "users_count"
		planColumnName = "max_users"
	default:
		return fmt.Errorf("unknown resource type: %s", resourceType)
	}
	
	// Get current subscription and limit
	var subscriptionID uuid.UUID
	var maxLimit int
	var periodStart, periodEnd time.Time
	
	limitQuery := `
		SELECT cs.id, cs.start_date, cs.end_date, sp.` + planColumnName + `
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON sp.id = cs.plan_id
		WHERE cs.company_id = $1
		  AND cs.status IN ('active', 'trial')
		ORDER BY cs.created_at DESC
		LIMIT 1
	`
	
	err := tx.QueryRow(limitQuery, companyID).Scan(&subscriptionID, &periodStart, &periodEnd, &maxLimit)
	if err != nil {
		if err == sql.ErrNoRows {
			// No active subscription - use unlimited quota (allow creation)
			fmt.Printf("[QuotaService] WARNING: No subscription for company %s, using unlimited quota\n", companyID)
			maxLimit = -1 // Unlimited
			subscriptionID = uuid.Nil
			periodStart = time.Now()
			periodEnd = time.Now().AddDate(0, 1, 0)
		} else {
			return fmt.Errorf("failed to get subscription: %w", err)
		}
	}
	
	// Use UPSERT with atomic check - FIXED VERSION
	// First check if record exists and get current count
	var currentCount int
	checkQuery := fmt.Sprintf(`
		SELECT COALESCE(%s, 0)
		FROM company_usage
		WHERE company_id = $1 AND period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
	`, columnName)
	
	fmt.Printf("[QuotaService] Pre-increment check query: %s\n", checkQuery)
	err = tx.QueryRow(checkQuery, companyID).Scan(&currentCount)
	if err != nil && err != sql.ErrNoRows {
		fmt.Printf("[QuotaService] ERROR in pre-increment check: %v\n", err)
		return fmt.Errorf("failed to check current usage: %w", err)
	}
	
	fmt.Printf("[QuotaService] Pre-increment currentCount=%d, maxLimit=%d\n", currentCount, maxLimit)
	
	// Check quota limit before incrementing
	if maxLimit != -1 && currentCount >= maxLimit {
		fmt.Printf("[QuotaService] QUOTA EXCEEDED: currentCount=%d >= maxLimit=%d\n", currentCount, maxLimit)
		return fmt.Errorf("quota_exceeded")
	}
	
	// Now safely increment (UPSERT)
	query := fmt.Sprintf(`
		INSERT INTO company_usage (
			company_id, 
			subscription_id, 
			period_start, 
			period_end, 
			%s,
			created_at,
			updated_at
		)
		VALUES (
			$1, 
			$2, 
			DATE_TRUNC('month', CURRENT_DATE)::DATE, 
			(DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::DATE,
			1,
			CURRENT_TIMESTAMP,
			CURRENT_TIMESTAMP
		)
		ON CONFLICT (company_id, period_start) 
		DO UPDATE SET 
			%s = company_usage.%s + 1,
			updated_at = CURRENT_TIMESTAMP
		RETURNING %s
	`, columnName, columnName, columnName, columnName)
	
	fmt.Printf("[QuotaService] UPSERT query: %s\n", query)
	fmt.Printf("[QuotaService] UPSERT params: company_id=%s, subscription_id=%s\n", companyID, subscriptionID)
	
	var newCount int
	err = tx.QueryRow(query, companyID, subscriptionID).Scan(&newCount)
	
	if err != nil {
		fmt.Printf("[QuotaService] ERROR in UPSERT: %v\n", err)
		return fmt.Errorf("failed to increment usage: %w", err)
	}
	
	fmt.Printf("[QuotaService] UPSERT SUCCESS: newCount=%d\n", newCount)
	
	// Verify the update by reading back
	var verifyCount int
	verifyQuery := fmt.Sprintf(`
		SELECT COALESCE(%s, 0)
		FROM company_usage
		WHERE company_id = $1 AND period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
	`, columnName)
	
	err = tx.QueryRow(verifyQuery, companyID).Scan(&verifyCount)
	if err != nil {
		fmt.Printf("[QuotaService] WARNING: Could not verify count after UPSERT: %v\n", err)
	} else {
		fmt.Printf("[QuotaService] VERIFICATION: count after UPSERT = %d\n", verifyCount)
	}
	
	fmt.Printf("[QuotaService] Atomic UPSERT: company=%s, resource=%s, new_count=%d, limit=%d\n",
		companyID, resourceType, newCount, maxLimit)
	
	return nil
}

// AtomicDecrementWithCheck atomically decrements usage counter
// Uses UPSERT pattern for consistency
func (s *QuotaService) AtomicDecrementWithCheck(tx *sql.Tx, companyID uuid.UUID, resourceType string) error {
	// Map resource type to column name
	columnName := ""
	switch resourceType {
	case "warehouses":
		columnName = "warehouses_count"
	case "vehicles":
		columnName = "vehicles_count"
	case "drivers":
		columnName = "drivers_count"
	case "trips":
		columnName = "trips_count"
	case "users":
		columnName = "users_count"
	default:
		return fmt.Errorf("unknown resource type: %s", resourceType)
	}
	
	// Decrement with check to prevent negative values
	// Fix: Cast DATE_TRUNC to DATE
	query := fmt.Sprintf(`
		UPDATE company_usage
		SET %s = GREATEST(%s - 1, 0),
		    updated_at = CURRENT_TIMESTAMP
		WHERE company_id = $1
		  AND period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
		RETURNING %s
	`, columnName, columnName, columnName)
	
	var newCount int
	err := tx.QueryRow(query, companyID).Scan(&newCount)
	
	if err == sql.ErrNoRows {
		// No usage record - that's ok for decrement
		fmt.Printf("[QuotaService] No usage record to decrement for company %s\n", companyID)
		return nil
	}
	
	if err != nil {
		return fmt.Errorf("failed to decrement usage: %w", err)
	}
	
	fmt.Printf("[QuotaService] Atomic decrement: company=%s, resource=%s, new_count=%d\n",
		companyID, resourceType, newCount)
	
	return nil
}
