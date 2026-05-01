package handlers

import (
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

// CreateUserWithQuota creates a new user with atomic quota enforcement
func (h *UserHandler) CreateUserWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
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

		var req struct {
			Email       string     `json:"email" binding:"required,email"`
			Password    string     `json:"password" binding:"required,min=6"`
			FullName    string     `json:"full_name" binding:"required"`
			Phone       string     `json:"phone"`
			Role        string     `json:"role" binding:"required"`
			CompanyID   *uuid.UUID `json:"company_id"`
			WarehouseID *uuid.UUID `json:"warehouse_id"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		// ⭐ Validate warehouse_id for manager and warehouse_manager roles
		if req.Role == "manager" || req.Role == "warehouse_manager" {
			if req.WarehouseID == nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "warehouse_id is required for manager and warehouse_manager roles"})
				return
			}
			
			// Verify warehouse exists and belongs to the same company
			var warehouseCompanyID uuid.UUID
			err := h.DB.QueryRow(`
				SELECT company_id FROM warehouses WHERE id = $1
			`, req.WarehouseID).Scan(&warehouseCompanyID)
			
			if err != nil {
				c.JSON(http.StatusNotFound, gin.H{"error": "Warehouse not found"})
				return
			}
			
			if warehouseCompanyID != *userCompanyID {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Warehouse does not belong to your company"})
				return
			}
		}

		// Hash password
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
			return
		}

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
			}
		}()

		// Atomic increment with quota check
		err = quotaService.AtomicIncrementWithCheck(tx, *userCompanyID, "users")
		if err != nil {
			if strings.Contains(err.Error(), "quota_exceeded") {
				result, _ := quotaService.CheckQuota(*userCompanyID, "users")
				limitText := fmt.Sprintf("%d", result.Limit)
				if result.Limit == -1 {
					limitText = "unlimited"
				}
				
				c.JSON(http.StatusForbidden, gin.H{
					"error":         "quota_exceeded",
					"message":       fmt.Sprintf("User limit reached (%d/%s). Please upgrade.", result.CurrentUsage, limitText),
					"current_usage": result.CurrentUsage,
					"limit":         result.Limit,
					"upgrade_url":   "/company/subscription/upgrade",
				})
				return
			}
			
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to check quota"})
			return
		}

		// Create user
		query := `
			INSERT INTO users (email, password_hash, full_name, phone, role, status, company_id, warehouse_id)
			VALUES ($1, $2, $3, $4, $5, 'active', $6, $7)
			RETURNING id, email, full_name, phone, role, status, created_at
		`

		var user struct {
			ID        uuid.UUID `json:"id"`
			Email     string    `json:"email"`
			FullName  string    `json:"full_name"`
			Phone     string    `json:"phone"`
			Role      string    `json:"role"`
			Status    string    `json:"status"`
			CreatedAt time.Time `json:"created_at"`
		}

		err = tx.QueryRow(query,
			req.Email, string(hashedPassword), req.FullName, req.Phone, req.Role, *userCompanyID, req.WarehouseID,
		).Scan(
			&user.ID, &user.Email, &user.FullName, &user.Phone,
			&user.Role, &user.Status, &user.CreatedAt,
		)

		if err != nil {
			if strings.Contains(err.Error(), "duplicate key") {
				c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
			return
		}

		// If creating a driver, auto-create driver record
		if req.Role == "driver" {
			// Generate temporary license number
			tempLicenseNumber := fmt.Sprintf("TEMP_%s", user.ID.String()[:8])
			defaultLicenseType := "B" // Default car license
			
			driverQuery := `
				INSERT INTO drivers (
					user_id, full_name, phone, license_number, license_type, 
					status, company_id, hire_date, created_at, updated_at
				) VALUES (
					$1, $2, $3, $4, $5, 'available', $6, CURRENT_DATE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
				)
			`
			
			var phone *string
			if req.Phone != "" {
				phone = &req.Phone
			}
			
			_, err = tx.Exec(driverQuery,
				user.ID,              // user_id
				req.FullName,         // full_name  
				phone,                // phone
				tempLicenseNumber,    // license_number (temporary)
				defaultLicenseType,   // license_type (default)
				*userCompanyID,       // company_id
			)
			
			if err != nil {
				fmt.Printf("[CreateUserWithQuota] Failed to create driver record: %v\n", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create driver profile"})
				return
			}
			
			fmt.Printf("[CreateUserWithQuota] Auto-created driver record for user %s with temp license %s\n", 
				user.ID, tempLicenseNumber)
		}

		if err = tx.Commit(); err != nil {
			fmt.Printf("❌ [CreateUser] COMMIT FAILED: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit", "details": err.Error()})
			return
		}
		committed = true  // Prevent defer rollback
		fmt.Printf("✅ [CreateUser] COMMIT SUCCESSFUL\n")

		// 🔥 INVALIDATE CACHE after successful user creation for realtime updates
		if err := quotaService.InvalidateCache(*userCompanyID); err != nil {
			fmt.Printf("⚠️ [CreateUser] Failed to invalidate cache: %v\n", err)
		} else {
			fmt.Printf("🧹 [CreateUser] Cache invalidated for company %s\n", *userCompanyID)
		}

		// POST-COMMIT VERIFICATION: Check if quota was actually updated
		time.Sleep(100 * time.Millisecond)  // Wait for commit to propagate
		var verifyQuotaCount int
		err = h.DB.QueryRow(`
			SELECT COALESCE(users_count, 0)
			FROM company_usage
			WHERE company_id = $1 AND period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
		`, *userCompanyID).Scan(&verifyQuotaCount)
		
		if err != nil {
			fmt.Printf("⚠️ [CreateUser] POST-COMMIT: Could not verify quota: %v\n", err)
		} else {
			fmt.Printf("🔍 [CreateUser] POST-COMMIT VERIFICATION: users_count in DB = %d\n", verifyQuotaCount)
		}

		log.Printf("[CreateUser] SUCCESS: company=%s, user=%s", userCompanyID, user.Email)
		c.JSON(http.StatusCreated, user)
	}
}

// DeleteUserWithQuota deletes a user with atomic quota decrement
func (h *UserHandler) DeleteUserWithQuota(quotaService *services.QuotaService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var userCompanyID *uuid.UUID
		if companyIDVal, exists := c.Get("userCompanyID"); exists {
			if companyUUID, ok := companyIDVal.(uuid.UUID); ok {
				userCompanyID = &companyUUID
			}
		}

		userID := c.Param("id")
		userUUID, err := uuid.Parse(userID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
			return
		}

		tx, err := h.DB.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
			return
		}
		defer tx.Rollback()

		query := "UPDATE users SET status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1"
		args := []interface{}{userUUID}

		if userCompanyID != nil {
			query += " AND company_id = $2"
			args = append(args, *userCompanyID)
		}

		result, err := tx.Exec(query, args...)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete user"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}

		if userCompanyID != nil {
			quotaService.AtomicDecrementWithCheck(tx, *userCompanyID, "users")
		}

		if err = tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit"})
			return
		}

		// 🔥 INVALIDATE CACHE after successful user deletion for realtime updates
		if userCompanyID != nil {
			if err := quotaService.InvalidateCache(*userCompanyID); err != nil {
				fmt.Printf("⚠️ [DeleteUser] Failed to invalidate cache: %v\n", err)
			} else {
				fmt.Printf("🧹 [DeleteUser] Cache invalidated for company %s\n", *userCompanyID)
			}
		}

		c.JSON(http.StatusOK, gin.H{"message": "User deleted successfully"})
	}
}
