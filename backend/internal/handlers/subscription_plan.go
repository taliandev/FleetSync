package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type SubscriptionPlanHandler struct {
	DB *sql.DB
}

// GetSubscriptionPlans retrieves all subscription plans
func (h *SubscriptionPlanHandler) GetSubscriptionPlans(c *gin.Context) {
	publicOnly := c.Query("public_only") == "true"
	activeOnly := c.Query("active_only") == "true"

	query := `
		SELECT id, name, code, description, price_monthly, price_yearly,
		       max_trips_per_month, max_drivers, max_vehicles, max_warehouses,
		       max_users, storage_gb, features, is_active, is_public, sort_order,
		       created_at, updated_at
		FROM subscription_plans
		WHERE 1=1
	`

	if publicOnly {
		query += " AND is_public = true"
	}
	if activeOnly {
		query += " AND is_active = true"
	}

	query += " ORDER BY sort_order ASC, price_monthly ASC"

	rows, err := h.DB.Query(query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch plans"})
		return
	}
	defer rows.Close()

	plans := []models.SubscriptionPlan{}
	for rows.Next() {
		var plan models.SubscriptionPlan
		err := rows.Scan(
			&plan.ID, &plan.Name, &plan.Code, &plan.Description,
			&plan.PriceMonthly, &plan.PriceYearly,
			&plan.MaxTripsPerMonth, &plan.MaxDrivers, &plan.MaxVehicles,
			&plan.MaxWarehouses, &plan.MaxUsers, &plan.StorageGB,
			&plan.Features, &plan.IsActive, &plan.IsPublic, &plan.SortOrder,
			&plan.CreatedAt, &plan.UpdatedAt,
		)
		if err != nil {
			continue
		}
		plans = append(plans, plan)
	}

	c.JSON(http.StatusOK, plans)
}

// GetSubscriptionPlan retrieves a single plan
func (h *SubscriptionPlanHandler) GetSubscriptionPlan(c *gin.Context) {
	planID := c.Param("id")
	planUUID, err := uuid.Parse(planID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	var plan models.SubscriptionPlan
	query := `
		SELECT id, name, code, description, price_monthly, price_yearly,
		       max_trips_per_month, max_drivers, max_vehicles, max_warehouses,
		       max_users, storage_gb, features, is_active, is_public, sort_order,
		       created_at, updated_at
		FROM subscription_plans
		WHERE id = $1
	`

	err = h.DB.QueryRow(query, planUUID).Scan(
		&plan.ID, &plan.Name, &plan.Code, &plan.Description,
		&plan.PriceMonthly, &plan.PriceYearly,
		&plan.MaxTripsPerMonth, &plan.MaxDrivers, &plan.MaxVehicles,
		&plan.MaxWarehouses, &plan.MaxUsers, &plan.StorageGB,
		&plan.Features, &plan.IsActive, &plan.IsPublic, &plan.SortOrder,
		&plan.CreatedAt, &plan.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Plan not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	c.JSON(http.StatusOK, plan)
}

// CreateSubscriptionPlan creates a new plan (admin only)
func (h *SubscriptionPlanHandler) CreateSubscriptionPlan(c *gin.Context) {
	var req struct {
		Name             string  `json:"name" binding:"required"`
		Code             string  `json:"code" binding:"required"`
		Description      *string `json:"description"`
		PriceMonthly     float64 `json:"price_monthly" binding:"required"`
		PriceYearly      float64 `json:"price_yearly" binding:"required"`
		MaxTripsPerMonth int     `json:"max_trips_per_month" binding:"required"`
		MaxDrivers       int     `json:"max_drivers" binding:"required"`
		MaxVehicles      int     `json:"max_vehicles" binding:"required"`
		MaxWarehouses    int     `json:"max_warehouses" binding:"required"`
		MaxUsers         int     `json:"max_users" binding:"required"`
		StorageGB        int     `json:"storage_gb" binding:"required"`
		Features         *string `json:"features"`
		IsPublic         bool    `json:"is_public"`
		SortOrder        int     `json:"sort_order"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	query := `
		INSERT INTO subscription_plans (name, code, description, price_monthly, price_yearly,
		                                max_trips_per_month, max_drivers, max_vehicles,
		                                max_warehouses, max_users, storage_gb, features,
		                                is_public, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
		RETURNING id, created_at, updated_at
	`

	var plan models.SubscriptionPlan
	err := h.DB.QueryRow(query,
		req.Name, req.Code, req.Description, req.PriceMonthly, req.PriceYearly,
		req.MaxTripsPerMonth, req.MaxDrivers, req.MaxVehicles,
		req.MaxWarehouses, req.MaxUsers, req.StorageGB, req.Features,
		req.IsPublic, req.SortOrder,
	).Scan(&plan.ID, &plan.CreatedAt, &plan.UpdatedAt)

	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			c.JSON(http.StatusConflict, gin.H{"error": "Plan code already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create plan"})
		return
	}

	plan.Name = req.Name
	plan.Code = req.Code
	plan.Description = req.Description
	plan.PriceMonthly = req.PriceMonthly
	plan.PriceYearly = req.PriceYearly
	plan.MaxTripsPerMonth = req.MaxTripsPerMonth
	plan.MaxDrivers = req.MaxDrivers
	plan.MaxVehicles = req.MaxVehicles
	plan.MaxWarehouses = req.MaxWarehouses
	plan.MaxUsers = req.MaxUsers
	plan.StorageGB = req.StorageGB
	plan.Features = req.Features
	plan.IsPublic = req.IsPublic
	plan.SortOrder = req.SortOrder

	c.JSON(http.StatusCreated, plan)
}

// UpdateSubscriptionPlan updates a plan (admin only)
func (h *SubscriptionPlanHandler) UpdateSubscriptionPlan(c *gin.Context) {
	planID := c.Param("id")
	planUUID, err := uuid.Parse(planID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	var req struct {
		Name             *string  `json:"name"`
		Description      *string  `json:"description"`
		PriceMonthly     *float64 `json:"price_monthly"`
		PriceYearly      *float64 `json:"price_yearly"`
		MaxTripsPerMonth *int     `json:"max_trips_per_month"`
		MaxDrivers       *int     `json:"max_drivers"`
		MaxVehicles      *int     `json:"max_vehicles"`
		MaxWarehouses    *int     `json:"max_warehouses"`
		MaxUsers         *int     `json:"max_users"`
		StorageGB        *int     `json:"storage_gb"`
		Features         *string  `json:"features"`
		IsActive         *bool    `json:"is_active"`
		IsPublic         *bool    `json:"is_public"`
		SortOrder        *int     `json:"sort_order"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.Name != nil {
		updates = append(updates, fmt.Sprintf("name = $%d", argPos))
		args = append(args, *req.Name)
		argPos++
	}
	if req.Description != nil {
		updates = append(updates, fmt.Sprintf("description = $%d", argPos))
		args = append(args, *req.Description)
		argPos++
	}
	if req.PriceMonthly != nil {
		updates = append(updates, fmt.Sprintf("price_monthly = $%d", argPos))
		args = append(args, *req.PriceMonthly)
		argPos++
	}
	if req.PriceYearly != nil {
		updates = append(updates, fmt.Sprintf("price_yearly = $%d", argPos))
		args = append(args, *req.PriceYearly)
		argPos++
	}
	if req.MaxTripsPerMonth != nil {
		updates = append(updates, fmt.Sprintf("max_trips_per_month = $%d", argPos))
		args = append(args, *req.MaxTripsPerMonth)
		argPos++
	}
	if req.MaxDrivers != nil {
		updates = append(updates, fmt.Sprintf("max_drivers = $%d", argPos))
		args = append(args, *req.MaxDrivers)
		argPos++
	}
	if req.MaxVehicles != nil {
		updates = append(updates, fmt.Sprintf("max_vehicles = $%d", argPos))
		args = append(args, *req.MaxVehicles)
		argPos++
	}
	if req.MaxWarehouses != nil {
		updates = append(updates, fmt.Sprintf("max_warehouses = $%d", argPos))
		args = append(args, *req.MaxWarehouses)
		argPos++
	}
	if req.MaxUsers != nil {
		updates = append(updates, fmt.Sprintf("max_users = $%d", argPos))
		args = append(args, *req.MaxUsers)
		argPos++
	}
	if req.StorageGB != nil {
		updates = append(updates, fmt.Sprintf("storage_gb = $%d", argPos))
		args = append(args, *req.StorageGB)
		argPos++
	}
	if req.Features != nil {
		updates = append(updates, fmt.Sprintf("features = $%d", argPos))
		args = append(args, *req.Features)
		argPos++
	}
	if req.IsActive != nil {
		updates = append(updates, fmt.Sprintf("is_active = $%d", argPos))
		args = append(args, *req.IsActive)
		argPos++
	}
	if req.IsPublic != nil {
		updates = append(updates, fmt.Sprintf("is_public = $%d", argPos))
		args = append(args, *req.IsPublic)
		argPos++
	}
	if req.SortOrder != nil {
		updates = append(updates, fmt.Sprintf("sort_order = $%d", argPos))
		args = append(args, *req.SortOrder)
		argPos++
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")
	args = append(args, planUUID)

	query := "UPDATE subscription_plans SET " + strings.Join(updates, ", ") + fmt.Sprintf(" WHERE id = $%d", argPos)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update plan"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Plan not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Plan updated successfully"})
}

// DeleteSubscriptionPlan deletes a plan (admin only)
func (h *SubscriptionPlanHandler) DeleteSubscriptionPlan(c *gin.Context) {
	planID := c.Param("id")
	planUUID, err := uuid.Parse(planID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid plan ID"})
		return
	}

	// Check if plan is in use
	var count int
	h.DB.QueryRow("SELECT COUNT(*) FROM company_subscriptions WHERE plan_id = $1", planUUID).Scan(&count)
	if count > 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete plan that is in use"})
		return
	}

	result, err := h.DB.Exec("DELETE FROM subscription_plans WHERE id = $1", planUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete plan"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Plan not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Plan deleted successfully"})
}
