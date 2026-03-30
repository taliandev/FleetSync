package handlers

import (
	"fmt"
	"log"
	"net/http"
	"strings"

	"slog-backend/internal/models"
	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CreateWarehouseWithQuota creates a new warehouse with atomic quota enforcement
// This replaces the old CreateWarehouse to fix race condition
func (h *WarehouseHandler) CreateWarehouseWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		fmt.Println("🔥 [QUOTA] Using NEW CreateWarehouseWithQuota handler with atomic quota check")
		
		// Get company ID from context for company isolation
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		if userCompanyID == nil {
			c.JSON(http.StatusForbidden, gin.H{"error": "Company ID required"})
			return
		}

		var req models.CreateWarehouseRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		// Auto-detect region based on latitude if not provided
		region := req.Region
		if region == nil || *region == "" {
			detectedRegion := detectRegion(req.Latitude)
			region = &detectedRegion
		}

		// ============================================
		// ATOMIC TRANSACTION WITH QUOTA CHECK
		// This prevents race condition
		// ============================================
		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		
		// Use committed flag to prevent defer rollback after successful commit
		committed := false
		defer func() {
			if !committed {
				tx.Rollback()
				fmt.Printf("[CreateWarehouse] Transaction rolled back (not committed)\n")
			}
		}()

		// 1. Atomic increment with quota check (UPSERT pattern)
		err = quotaService.AtomicIncrementWithCheck(tx, *userCompanyID, "warehouses")
		if err != nil {
			if strings.Contains(err.Error(), "quota_exceeded") {
				// Get current quota info for error message
				result, _ := quotaService.CheckQuota(*userCompanyID, "warehouses")
				limitText := fmt.Sprintf("%d", result.Limit)
				if result.Limit == -1 {
					limitText = "unlimited"
				}
				
				c.JSON(http.StatusForbidden, gin.H{
					"error":         "quota_exceeded",
					"message":       fmt.Sprintf("Warehouse limit reached (%d/%s). Please upgrade your subscription.", result.CurrentUsage, limitText),
					"current_usage": result.CurrentUsage,
					"limit":         result.Limit,
					"percentage":    result.Percentage,
					"resource_type": "warehouses",
					"upgrade_url":   "/company/subscription/upgrade",
				})
				return
			}
			
			log.Printf("Failed to check quota: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// 2. Create warehouse (quota already incremented atomically)
		query := `
			INSERT INTO warehouses (name, code, address, latitude, longitude, contact_person, contact_phone, region, manager_id, status, company_id)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10)
			RETURNING id, name, code, address, latitude, longitude, contact_person, contact_phone, region, manager_id, status, created_at
		`

		var warehouse models.Warehouse
		err = tx.QueryRow(query,
			req.Name, req.Code, req.Address, req.Latitude, req.Longitude,
			req.ContactPerson, req.ContactPhone, region, req.ManagerID, *userCompanyID,
		).Scan(
			&warehouse.ID, &warehouse.Name, &warehouse.Code, &warehouse.Address,
			&warehouse.Latitude, &warehouse.Longitude, &warehouse.ContactPerson,
			&warehouse.ContactPhone, &warehouse.Region, &warehouse.ManagerID,
			&warehouse.Status, &warehouse.CreatedAt,
		)

		if err != nil {
			// Rollback will automatically decrement counter
			if strings.Contains(err.Error(), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"error": "Warehouse code already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create warehouse"})
			return
		}

		// 3. Commit transaction
		fmt.Printf("[CreateWarehouse] About to commit transaction...\n")
		if err = tx.Commit(); err != nil {
			fmt.Printf("[CreateWarehouse] ❌ COMMIT FAILED: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction", "details": err.Error()})
			return
		}
		committed = true  // Prevent defer rollback
		fmt.Printf("[CreateWarehouse] ✅ COMMIT SUCCESSFUL (committed flag set)\n")

		log.Printf("[CreateWarehouse] SUCCESS: company=%s, warehouse=%s, id=%s", 
			userCompanyID, warehouse.Name, warehouse.ID)

		c.JSON(http.StatusCreated, warehouse)
	}
}

// DeleteWarehouseWithQuota deletes a warehouse with atomic quota decrement
func (h *WarehouseHandler) DeleteWarehouseWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get company ID from context for company isolation
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		warehouseID := c.Param("id")
		warehouseUUID, err := uuid.Parse(warehouseID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
			return
		}

		// ============================================
		// ATOMIC TRANSACTION WITH QUOTA DECREMENT
		// ============================================
		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		// 1. Soft delete by setting status to inactive with company isolation
		query := "UPDATE warehouses SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
		args := []interface{}{warehouseUUID}

		if userCompanyID != nil {
			query += " AND company_id = $2"
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete warehouse"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
			return
		}

		// 2. Atomic decrement quota
		if userCompanyID != nil {
			err = quotaService.AtomicDecrementWithCheck(tx, *userCompanyID, "warehouses")
			if err != nil {
				log.Printf("Failed to decrement warehouse count: %v", err)
				// Don't fail the request, just log
			}
		}

		// 3. Commit transaction
		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Warehouse deleted successfully"})
	}
}
