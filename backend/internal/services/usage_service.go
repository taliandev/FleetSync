package services

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
)

type UsageService struct {
	DB *sql.DB
}

func NewUsageService(db *sql.DB) *UsageService {
	return &UsageService{DB: db}
}

// IncrementUserCount increments users_count for current period
func (s *UsageService) IncrementUserCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "users_count", 1)
}

// DecrementUserCount decrements users_count for current period
func (s *UsageService) DecrementUserCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "users_count", -1)
}

// IncrementDriverCount increments drivers_count for current period
func (s *UsageService) IncrementDriverCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "drivers_count", 1)
}

// DecrementDriverCount decrements drivers_count for current period
func (s *UsageService) DecrementDriverCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "drivers_count", -1)
}

// IncrementVehicleCount increments vehicles_count for current period
func (s *UsageService) IncrementVehicleCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "vehicles_count", 1)
}

// DecrementVehicleCount decrements vehicles_count for current period
func (s *UsageService) DecrementVehicleCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "vehicles_count", -1)
}

// IncrementWarehouseCount increments warehouses_count for current period
func (s *UsageService) IncrementWarehouseCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "warehouses_count", 1)
}

// DecrementWarehouseCount decrements warehouses_count for current period
func (s *UsageService) DecrementWarehouseCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "warehouses_count", -1)
}

// IncrementTripCount increments trips_count for current period
func (s *UsageService) IncrementTripCount(companyID uuid.UUID) error {
	return s.incrementMetric(companyID, "trips_count", 1)
}

// incrementMetric is a helper to increment/decrement any metric
func (s *UsageService) incrementMetric(companyID uuid.UUID, metric string, delta int) error {
	fmt.Printf("[UsageService] incrementMetric called: company=%s, metric=%s, delta=%d\n", companyID, metric, delta)
	
	// Get subscription for this company to determine billing period
	var subscriptionID *uuid.UUID
	var billingCycle string
	var currentPeriodStart, currentPeriodEnd time.Time
	
	// Try to get current_period_start/end first, fallback to start_date/end_date
	err := s.DB.QueryRow(`
		SELECT id, billing_cycle, start_date, end_date
		FROM company_subscriptions 
		WHERE company_id = $1 AND status IN ('active', 'trial')
		ORDER BY created_at DESC LIMIT 1
	`, companyID).Scan(&subscriptionID, &billingCycle, &currentPeriodStart, &currentPeriodEnd)
	
	if err != nil && err != sql.ErrNoRows {
		fmt.Printf("[UsageService] ERROR getting subscription: %v\n", err)
		return fmt.Errorf("failed to get subscription: %w", err)
	}
	
	// If no subscription found, use monthly period as fallback
	if err == sql.ErrNoRows {
		fmt.Printf("[UsageService] No subscription found, using monthly fallback\n")
		now := time.Now()
		currentPeriodStart = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
		currentPeriodEnd = currentPeriodStart.AddDate(0, 1, 0).Add(-time.Second)
	} else {
		fmt.Printf("[UsageService] Found subscription: id=%v, cycle=%s, period=%s to %s\n", 
			subscriptionID, billingCycle, currentPeriodStart.Format("2006-01-02"), currentPeriodEnd.Format("2006-01-02"))
	}

	// Check if the update would result in negative value
	if delta < 0 {
		var currentValue int
		checkQuery := fmt.Sprintf(`
			SELECT COALESCE(%s, 0) FROM company_usage 
			WHERE company_id = $1 AND period_start = $2
		`, metric)
		
		err = s.DB.QueryRow(checkQuery, companyID, currentPeriodStart.Format("2006-01-02")).Scan(&currentValue)
		if err != nil && err != sql.ErrNoRows {
			fmt.Printf("[UsageService] ERROR checking current value: %v\n", err)
			return fmt.Errorf("failed to check current value: %w", err)
		}
		
		// Prevent negative values
		if currentValue+delta < 0 {
			fmt.Printf("[UsageService] ERROR: would result in negative value (current=%d, delta=%d)\n", currentValue, delta)
			return fmt.Errorf("cannot decrement %s: would result in negative value (current: %d, delta: %d)", metric, currentValue, delta)
		}
	}

	// Upsert usage record
	query := fmt.Sprintf(`
		INSERT INTO company_usage 
		(company_id, subscription_id, period_start, period_end, %s)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (company_id, period_start) 
		DO UPDATE SET 
			%s = company_usage.%s + $5,
			updated_at = CURRENT_TIMESTAMP
	`, metric, metric, metric)

	fmt.Printf("[UsageService] Executing upsert query for period %s\n", currentPeriodStart.Format("2006-01-02"))
	
	_, err = s.DB.Exec(query,
		companyID,
		subscriptionID,
		currentPeriodStart.Format("2006-01-02"),
		currentPeriodEnd.Format("2006-01-02"),
		delta,
	)

	if err != nil {
		fmt.Printf("[UsageService] ERROR executing upsert: %v\n", err)
		return fmt.Errorf("failed to update usage: %w", err)
	}

	fmt.Printf("[UsageService] SUCCESS: %s updated for company %s\n", metric, companyID)
	return nil
}

// RecalculateUsage recalculates all usage metrics for current period
func (s *UsageService) RecalculateUsage(companyID uuid.UUID) error {
	// Get subscription for this company to determine billing period
	var subscriptionID *uuid.UUID
	var currentPeriodStart, currentPeriodEnd time.Time
	
	err := s.DB.QueryRow(`
		SELECT id, start_date, end_date
		FROM company_subscriptions 
		WHERE company_id = $1 AND status IN ('active', 'trial')
		ORDER BY created_at DESC LIMIT 1
	`, companyID).Scan(&subscriptionID, &currentPeriodStart, &currentPeriodEnd)
	
	// If no subscription found, use monthly period as fallback
	if err == sql.ErrNoRows {
		now := time.Now()
		currentPeriodStart = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
		currentPeriodEnd = currentPeriodStart.AddDate(0, 1, 0).Add(-time.Second)
	} else if err != nil {
		return fmt.Errorf("failed to get subscription: %w", err)
	}

	// Count actual resources - using direct company_id filtering
	var usersCount, driversCount, vehiclesCount, warehousesCount, tripsCount int

	s.DB.QueryRow("SELECT COUNT(*) FROM users WHERE company_id = $1 AND status = 'active'", companyID).Scan(&usersCount)
	s.DB.QueryRow("SELECT COUNT(*) FROM drivers WHERE company_id = $1 AND status != 'inactive'", companyID).Scan(&driversCount)
	s.DB.QueryRow("SELECT COUNT(*) FROM vehicles WHERE company_id = $1 AND status != 'inactive'", companyID).Scan(&vehiclesCount)
	s.DB.QueryRow("SELECT COUNT(*) FROM warehouses WHERE company_id = $1 AND status = 'active'", companyID).Scan(&warehousesCount)
	
	// Fixed trips query - use company_id directly instead of JOIN
	s.DB.QueryRow(`
		SELECT COUNT(*) FROM trips 
		WHERE company_id = $1
		AND created_at >= $2 AND created_at < $3
	`, companyID, currentPeriodStart, currentPeriodEnd).Scan(&tripsCount)

	// Upsert with actual counts
	_, err = s.DB.Exec(`
		INSERT INTO company_usage 
		(company_id, subscription_id, period_start, period_end, 
		 users_count, drivers_count, vehicles_count, warehouses_count, trips_count)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		ON CONFLICT (company_id, period_start) 
		DO UPDATE SET 
			users_count = $5,
			drivers_count = $6,
			vehicles_count = $7,
			warehouses_count = $8,
			trips_count = $9,
			updated_at = CURRENT_TIMESTAMP
	`, companyID, subscriptionID,
		currentPeriodStart.Format("2006-01-02"),
		currentPeriodEnd.Format("2006-01-02"),
		usersCount, driversCount, vehiclesCount, warehousesCount, tripsCount,
	)

	return err
}
