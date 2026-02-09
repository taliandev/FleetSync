package auth

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// AuthMiddleware validates JWT token and extracts user information
// Supports three authentication methods (in order of priority):
// 1. httpOnly Cookie: "token" (preferred for web browsers - most secure)
// 2. Authorization header: "Bearer <token>" (for API clients)
// 3. Query parameter: ?token=<token> (for WebSocket connections, file downloads)
//
// After successful validation, stores user info in Gin context:
// - user_id, userID: User UUID
// - user_email: User email address
// - user_role, userRole: User role (admin, company_admin, dispatcher, warehouse_manager, driver)
// - userCompanyID: Company UUID (for multi-tenant isolation)
// - userWarehouseIDs: Array of warehouse UUIDs (for warehouse_manager access control)
func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		var token string

		// Step 1: Try to get token from httpOnly cookie (preferred for web browsers)
		cookieToken, err := c.Cookie("token")
		if err == nil && cookieToken != "" {
			token = cookieToken
		} else {
			// Step 2: Fallback to Authorization header
			authHeader := c.GetHeader("Authorization")
			if authHeader != "" {
				// Expected format: "Bearer <jwt_token>"
				parts := strings.Split(authHeader, " ")
				
				// Validate header format
				if len(parts) != 2 || parts[0] != "Bearer" {
					c.JSON(http.StatusUnauthorized, gin.H{
						"error": "Invalid authorization header format. Expected: 'Bearer <token>'",
					})
					c.Abort()
					return
				}
				
				token = parts[1]
			} else {
				// Step 3: Fallback to query parameter (for special cases)
				// Used for: WebSocket connections, file downloads, report generation
				token = c.Query("token")
				
				if token == "" {
					c.JSON(http.StatusUnauthorized, gin.H{
						"error": "Authorization required. Provide token via cookie, header, or query parameter",
					})
					c.Abort()
					return
				}
			}
		}

		// Step 3: Validate JWT token and extract claims
		claims, err := ValidateToken(token)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid or expired token",
			})
			c.Abort()
			return
		}

		// Step 4: Store user information in Gin context for downstream handlers
		// Using both snake_case and camelCase for backward compatibility
		
		// User ID (UUID)
		c.Set("user_id", claims.UserID)   // Legacy format
		c.Set("userID", claims.UserID)    // New format (used by RBAC middleware)
		
		// User email
		c.Set("user_email", claims.Email)
		
		// User role (admin, company_admin, dispatcher, warehouse_manager, driver)
		c.Set("user_role", claims.Role)   // Legacy format
		c.Set("userRole", claims.Role)    // New format (used by RBAC middleware)
		
		// Step 5: Store multi-tenant and access control information
		
		// Company ID for multi-tenant isolation
		// NULL for system admin, required for all other roles
		if claims.CompanyID != nil {
			c.Set("userCompanyID", *claims.CompanyID)
		}
		
		// Warehouse IDs for warehouse_manager role
		// Restricts which warehouses the manager can access
		if claims.WarehouseIDs != nil && len(claims.WarehouseIDs) > 0 {
			c.Set("userWarehouseIDs", claims.WarehouseIDs)
		}

		// Step 6: Continue to next middleware/handler
		c.Next()
	}
}

// RoleMiddleware checks if user has one of the allowed roles
// Must be used after AuthMiddleware
//
// Usage:
//   router.GET("/admin/users", auth.RoleMiddleware("admin"), handler)
//   router.POST("/trips", auth.RoleMiddleware("dispatcher", "company_admin"), handler)
//
// Returns:
//   - 401 Unauthorized: If user role not found in context (AuthMiddleware not called)
//   - 403 Forbidden: If user role is not in allowedRoles list
func RoleMiddleware(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Step 1: Get user role from context (set by AuthMiddleware)
		userRole, exists := c.Get("user_role")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "User role not found. Ensure AuthMiddleware is applied first",
			})
			c.Abort()
			return
		}

		// Step 2: Type assertion to string
		role := userRole.(string)
		
		// Step 3: Check if user's role is in the allowed roles list
		allowed := false
		for _, allowedRole := range allowedRoles {
			if role == allowedRole {
				allowed = true
				break
			}
		}

		// Step 4: Reject if role not allowed
		if !allowed {
			c.JSON(http.StatusForbidden, gin.H{
				"error":         "Insufficient permissions",
				"required_role": allowedRoles,
				"your_role":     role,
			})
			c.Abort()
			return
		}

		// Step 5: Role authorized, continue to handler
		c.Next()
	}
}
