package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CompanyUsageHandler struct {
	DB *sql.DB
}

// GetCompanyUsage retrieves usage for a company
func (h *CompanyUsageHandler) GetCompanyUsage(c *gin.Context) {
	companyID := c.Param("company_id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	// Check permission
	userRole := c.GetString("userRole")
	
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userRole == "company_admin" && userCompanyID != nil && *userCompanyID != companyUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied"})
		return
	}

	periodStart := c.Query("period_start")
	periodEnd := c.Query("period_end")

	// Default to current month
	if periodStart == "" {
		now := time.Now()
		periodStart = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
	}
	if periodEnd == "" {
		now := time.Now()
		periodEnd = time.Date(now.Year(), now.Month()+1, 0, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
	}

	var usage models.CompanyUsage
	query := `
		SELECT id, company_id, subscription_id, period_start, period_end,
		       trips_count, drivers_count, vehicles_count, warehouses_count,
		       users_count, storage_used_gb, api_calls, created_at, updated_at
		FROM company_usage
		WHERE company_id = $1 AND period_start = $2
	`

	err = h.DB.QueryRow(query, companyUUID, periodStart).Scan(
		&usage.ID, &usage.CompanyID, &usage.SubscriptionID, &usage.PeriodStart, &usage.PeriodEnd,
		&usage.TripsCount, &usage.DriversCount, &usage.VehiclesCount, &usage.WarehousesCount,
		&usage.UsersCount, &usage.StorageUsedGB, &usage.APICalls, &usage.CreatedAt, &usage.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		// Calculate current usage if not found
		usage = h.calculateCurrentUsage(companyUUID, periodStart, periodEnd)
		c.JSON(http.StatusOK, usage)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, usage)
}

// GetUsageWithQuota returns usage with quota limits
func (h *CompanyUsageHandler) GetUsageWithQuota(c *gin.Context) {
	companyID := c.Param("company_id")
	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	// Check permission
	userRole := c.GetString("userRole")
	
	// Get company ID from context for company isolation (UUID fix)
	var userCompanyID *uuid.UUID
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
			userCompanyID = &companyUUID
		}
	}
	
	if userRole == "company_admin" && userCompanyID != nil && *userCompanyID != companyUUID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied"})
		return
	}

	// Get current subscription and plan
	var plan models.SubscriptionPlan
	err = h.DB.QueryRow(`
		SELECT sp.max_trips_per_month, sp.max_drivers, sp.max_vehicles,
		       sp.max_warehouses, sp.max_users, sp.storage_gb
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON cs.plan_id = sp.id
		WHERE cs.company_id = $1 AND cs.status IN ('trial', 'active')
		ORDER BY cs.created_at DESC
		LIMIT 1
	`, companyUUID).Scan(
		&plan.MaxTripsPerMonth, &plan.MaxDrivers, &plan.MaxVehicles,
		&plan.MaxWarehouses, &plan.MaxUsers, &plan.StorageGB,
	)

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "No active subscription found"})
		return
	}

	// Get current usage from company_usage table (faster)
	// First, try to get from company_usage table
	var usage models.CompanyUsage
	var usageFound bool
	
	// Get subscription period
	var periodStart, periodEnd time.Time
	err = h.DB.QueryRow(`
		SELECT start_date, end_date
		FROM company_subscriptions
		WHERE company_id = $1 AND status IN ('trial', 'active')
		ORDER BY created_at DESC LIMIT 1
	`, companyUUID).Scan(&periodStart, &periodEnd)
	
	if err == nil {
		// Try to get usage from company_usage table
		err = h.DB.QueryRow(`
			SELECT trips_count, drivers_count, vehicles_count, warehouses_count, users_count, storage_used_gb
			FROM company_usage
			WHERE company_id = $1 AND period_start = $2
		`, companyUUID, periodStart.Format("2006-01-02")).Scan(
			&usage.TripsCount, &usage.DriversCount, &usage.VehiclesCount,
			&usage.WarehousesCount, &usage.UsersCount, &usage.StorageUsedGB,
		)
		
		if err == nil {
			usageFound = true
		}
	}
	
	// Fallback: Calculate if not found in company_usage
	if !usageFound {
		now := time.Now()
		periodStartStr := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
		periodEndStr := time.Date(now.Year(), now.Month()+1, 0, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
		usage = h.calculateCurrentUsage(companyUUID, periodStartStr, periodEndStr)
	}

	// Calculate percentages
	response := gin.H{
		"usage": gin.H{
			"trips_this_month":    usage.TripsCount,
			"total_drivers":       usage.DriversCount,
			"total_vehicles":      usage.VehiclesCount,
			"total_warehouses":    usage.WarehousesCount,
			"total_users":         usage.UsersCount,
			"storage_used_gb":     usage.StorageUsedGB,
		},
		"quota": gin.H{
			"max_trips_per_month": plan.MaxTripsPerMonth,
			"max_drivers":         plan.MaxDrivers,
			"max_vehicles":        plan.MaxVehicles,
			"max_warehouses":      plan.MaxWarehouses,
			"max_users":           plan.MaxUsers,
			"storage_gb":          plan.StorageGB,
		},
		"percentage": gin.H{
			"trips":      h.calculatePercentage(usage.TripsCount, plan.MaxTripsPerMonth),
			"drivers":    h.calculatePercentage(usage.DriversCount, plan.MaxDrivers),
			"vehicles":   h.calculatePercentage(usage.VehiclesCount, plan.MaxVehicles),
			"warehouses": h.calculatePercentage(usage.WarehousesCount, plan.MaxWarehouses),
			"users":      h.calculatePercentage(usage.UsersCount, plan.MaxUsers),
			"storage":    h.calculatePercentage(int(usage.StorageUsedGB), plan.StorageGB),
		},
	}

	c.JSON(http.StatusOK, response)
}

// Helper function to calculate current usage
func (h *CompanyUsageHandler) calculateCurrentUsage(companyID uuid.UUID, periodStart, periodEnd string) models.CompanyUsage {
	usage := models.CompanyUsage{
		CompanyID:   companyID,
		PeriodStart: periodStart,
		PeriodEnd:   periodEnd,
	}

	// Count trips in period
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM trips 
		WHERE company_id = $1 AND created_at >= $2 AND created_at < $3
	`, companyID, periodStart, periodEnd).Scan(&usage.TripsCount)

	// Count active drivers
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM drivers 
		WHERE company_id = $1 AND status = 'active'
	`, companyID).Scan(&usage.DriversCount)

	// Count active vehicles
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM vehicles 
		WHERE company_id = $1 AND status = 'active'
	`, companyID).Scan(&usage.VehiclesCount)

	// Count active warehouses
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM warehouses 
		WHERE company_id = $1 AND status = 'active'
	`, companyID).Scan(&usage.WarehousesCount)

	// Count active users
	h.DB.QueryRow(`
		SELECT COUNT(*) FROM users 
		WHERE company_id = $1 AND status = 'active'
	`, companyID).Scan(&usage.UsersCount)

	// Storage calculation would need actual file tracking
	usage.StorageUsedGB = 0

	return usage
}

// Helper to calculate percentage
func (h *CompanyUsageHandler) calculatePercentage(current, max int) float64 {
	if max == -1 {
		return 0 // Unlimited
	}
	if max == 0 {
		return 100
	}
	percentage := (float64(current) / float64(max)) * 100
	if percentage > 100 {
		return 100
	}
	return percentage
}

// CheckQuota checks if company can perform an action
func (h *CompanyUsageHandler) CheckQuota(c *gin.Context) {
	companyID := c.Param("company_id")
	resourceType := c.Query("resource_type") // trips, drivers, vehicles, etc.

	companyUUID, err := uuid.Parse(companyID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid company ID"})
		return
	}

	// Get quota limits
	var maxLimit int
	err = h.DB.QueryRow(fmt.Sprintf(`
		SELECT sp.max_%s
		FROM company_subscriptions cs
		JOIN subscription_plans sp ON cs.plan_id = sp.id
		WHERE cs.company_id = $1 AND cs.status IN ('trial', 'active')
		ORDER BY cs.created_at DESC
		LIMIT 1
	`, resourceType), companyUUID).Scan(&maxLimit)

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "No active subscription"})
		return
	}

	// Get current count
	var currentCount int
	tableName := resourceType
	if resourceType == "trips_per_month" {
		now := time.Now()
		periodStart := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC).Format("2006-01-02")
		h.DB.QueryRow(`
			SELECT COUNT(*) FROM trips 
			WHERE company_id = $1 AND created_at >= $2
		`, companyUUID, periodStart).Scan(&currentCount)
	} else {
		h.DB.QueryRow(fmt.Sprintf(`
			SELECT COUNT(*) FROM %s 
			WHERE company_id = $1 AND status = 'active'
		`, tableName), companyUUID).Scan(&currentCount)
	}

	canAdd := maxLimit == -1 || currentCount < maxLimit

	c.JSON(http.StatusOK, gin.H{
		"can_add":       canAdd,
		"current_count": currentCount,
		"max_limit":     maxLimit,
		"remaining":     maxLimit - currentCount,
	})
}
