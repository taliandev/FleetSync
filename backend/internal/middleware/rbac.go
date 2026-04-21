package middleware

import (
	"net/http"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// RequireRole middleware checks if user has required role
func RequireRole(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		userRole, exists := c.Get("userRole")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			c.Abort()
			return
		}

		role := userRole.(string)
		for _, allowedRole := range allowedRoles {
			if role == allowedRole {
				c.Next()
				return
			}
		}

		c.JSON(http.StatusForbidden, gin.H{"error": "Insufficient permissions"})
		c.Abort()
	}
}

// RequirePermission middleware checks if user can perform action on resource
func RequirePermission(resource, action string) gin.HandlerFunc {
	return func(c *gin.Context) {
		userRole, exists := c.Get("userRole")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			c.Abort()
			return
		}

		role := userRole.(string)
		if !models.CanAccess(role, resource, action) {
			c.JSON(http.StatusForbidden, gin.H{
				"error":   "Insufficient permissions",
				"details": "You don't have permission to " + action + " " + resource,
			})
			c.Abort()
			return
		}

		c.Next()
	}
}

// RequireCompanyAccess ensures user belongs to the company
func RequireCompanyAccess() gin.HandlerFunc {
	return func(c *gin.Context) {
		userRole, _ := c.Get("userRole")
		role := userRole.(string)

		// System admin can access all companies
		if role == models.RoleAdmin {
			c.Next()
			return
		}

		// Get user's company ID
		userCompanyID, exists := c.Get("userCompanyID")
		if !exists {
			c.JSON(http.StatusForbidden, gin.H{"error": "No company access"})
			c.Abort()
			return
		}

		// Get requested company ID from params or query
		requestedCompanyID := c.Param("company_id")
		if requestedCompanyID == "" {
			requestedCompanyID = c.Query("company_id")
		}

		// If no specific company requested, allow (will be filtered by user's company)
		if requestedCompanyID == "" {
			c.Next()
			return
		}

		// Check if user's company matches requested company
		userCompanyUUID := userCompanyID.(uuid.UUID)
		requestedUUID, err := uuid.Parse(requestedCompanyID)
		if err != nil || userCompanyUUID != requestedUUID {
			c.JSON(http.StatusForbidden, gin.H{"error": "Access denied to this company"})
			c.Abort()
			return
		}

		c.Next()
	}
}

// RequireWarehouseAccess ensures warehouse manager can only access their warehouses
func RequireWarehouseAccess() gin.HandlerFunc {
	return func(c *gin.Context) {
		userRole, _ := c.Get("userRole")
		role := userRole.(string)

		// Admin and company admin can access all warehouses
		if role == models.RoleAdmin || role == models.RoleCompanyAdmin {
			c.Next()
			return
		}

		// Warehouse manager - check if they have access to this warehouse
		if role == models.RoleWarehouseManager {
			warehouseID := c.Param("id")
			if warehouseID == "" {
				c.Next() // List endpoint, will be filtered
				return
			}

			warehouseUUID, err := uuid.Parse(warehouseID)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid warehouse ID"})
				c.Abort()
				return
			}

			// Get user's warehouse IDs
			userWarehouseIDs, exists := c.Get("userWarehouseIDs")
			if !exists {
				c.JSON(http.StatusForbidden, gin.H{"error": "No warehouse access"})
				c.Abort()
				return
			}

			warehouseIDs := userWarehouseIDs.([]uuid.UUID)
			hasAccess := false
			for _, id := range warehouseIDs {
				if id == warehouseUUID {
					hasAccess = true
					break
				}
			}

			if !hasAccess {
				c.JSON(http.StatusForbidden, gin.H{"error": "Access denied to this warehouse"})
				c.Abort()
				return
			}
		}

		c.Next()
	}
}

// GetUserCompanyID helper to get company ID from context
func GetUserCompanyID(c *gin.Context) (*uuid.UUID, bool) {
	companyID, exists := c.Get("userCompanyID")
	if !exists {
		return nil, false
	}
	id := companyID.(uuid.UUID)
	return &id, true
}

// GetUserRole helper to get role from context
func GetUserRole(c *gin.Context) (string, bool) {
	role, exists := c.Get("userRole")
	if !exists {
		return "", false
	}
	return role.(string), true
}

// IsSystemAdmin checks if user is system admin
func IsSystemAdmin(c *gin.Context) bool {
	role, exists := GetUserRole(c)
	return exists && role == models.RoleAdmin
}

// IsCompanyAdmin checks if user is company admin
func IsCompanyAdmin(c *gin.Context) bool {
	role, exists := GetUserRole(c)
	return exists && role == models.RoleCompanyAdmin
}

// IsDispatcher checks if user is dispatcher
func IsDispatcher(c *gin.Context) bool {
	role, exists := GetUserRole(c)
	return exists && role == models.RoleDispatcher
}

// IsWarehouseManager checks if user is warehouse manager
func IsWarehouseManager(c *gin.Context) bool {
	role, exists := GetUserRole(c)
	return exists && role == models.RoleWarehouseManager
}
