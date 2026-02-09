package middleware

import (
	"slog-backend/internal/audit"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// AuditMiddleware logs important actions automatically
func AuditMiddleware(auditSvc *audit.Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Process request first
		c.Next()

		// Only log successful requests (2xx status codes)
		if c.Writer.Status() < 200 || c.Writer.Status() >= 300 {
			return
		}

		// Get user info from context
		userID, exists := c.Get("user_id")
		if !exists {
			return
		}

		userEmail, _ := c.Get("user_email")
		email := ""
		if userEmail != nil {
			email = userEmail.(string)
		}

		uid := userID.(uuid.UUID)
		ip := c.ClientIP()
		method := c.Request.Method
		path := c.Request.URL.Path

		// Map routes to audit actions
		action, resourceType := mapRouteToAudit(method, path)
		if action == "" {
			return // Skip non-auditable routes
		}

		// Extract resource ID from path if available
		var resourceID *uuid.UUID
		if id := c.Param("id"); id != "" {
			if parsed, err := uuid.Parse(id); err == nil {
				resourceID = &parsed
			}
		}

		// Create audit log entry
		details := generateDetails(method, path, c)

		auditSvc.LogAsync(audit.LogEntry{
			UserID:       uid,
			UserEmail:    email,
			Action:       action,
			ResourceType: resourceType,
			ResourceID:   resourceID,
			Details:      details,
			IPAddress:    ip,
			UserAgent:    c.Request.UserAgent(),
			Status:       "success",
		})
	}
}

// mapRouteToAudit maps HTTP method + path to audit action and resource type
func mapRouteToAudit(method, path string) (action, resourceType string) {
	// Companies
	if contains(path, "/companies") {
		resourceType = "company"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Users
	if contains(path, "/users") {
		resourceType = "user"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Vehicles
	if contains(path, "/vehicles") {
		resourceType = "vehicle"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Drivers
	if contains(path, "/drivers") {
		resourceType = "driver"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Trips
	if contains(path, "/trips") {
		resourceType = "trip"
		switch method {
		case "POST":
			if contains(path, "/status") {
				action = "UPDATE_STATUS"
			} else {
				action = "CREATE"
			}
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Warehouses
	if contains(path, "/warehouses") {
		resourceType = "warehouse"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Subscriptions
	if contains(path, "/subscriptions") {
		resourceType = "subscription"
		switch method {
		case "POST":
			if contains(path, "/cancel") {
				action = "CANCEL"
			} else if contains(path, "/suspend") {
				action = "SUSPEND"
			} else if contains(path, "/reactivate") {
				action = "REACTIVATE"
			} else {
				action = "CREATE"
			}
		case "PUT", "PATCH":
			action = "UPDATE"
		}
		return
	}

	// Subscription Plans
	if contains(path, "/subscription-plans") {
		resourceType = "subscription_plan"
		switch method {
		case "POST":
			action = "CREATE"
		case "PUT", "PATCH":
			action = "UPDATE"
		case "DELETE":
			action = "DELETE"
		}
		return
	}

	// Settings
	if contains(path, "/settings") {
		resourceType = "settings"
		if method == "PUT" || method == "PATCH" {
			action = "UPDATE"
		}
		return
	}

	return "", ""
}

func generateDetails(method, path string, c *gin.Context) string {
	switch method {
	case "POST":
		return "Created new " + extractResourceName(path)
	case "PUT", "PATCH":
		return "Updated " + extractResourceName(path)
	case "DELETE":
		return "Deleted " + extractResourceName(path)
	default:
		return method + " " + path
	}
}

func extractResourceName(path string) string {
	if contains(path, "/companies") {
		return "company"
	}
	if contains(path, "/users") {
		return "user"
	}
	if contains(path, "/vehicles") {
		return "vehicle"
	}
	if contains(path, "/drivers") {
		return "driver"
	}
	if contains(path, "/trips") {
		return "trip"
	}
	if contains(path, "/warehouses") {
		return "warehouse"
	}
	if contains(path, "/subscriptions") {
		return "subscription"
	}
	if contains(path, "/subscription-plans") {
		return "subscription plan"
	}
	if contains(path, "/settings") {
		return "settings"
	}
	return "resource"
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || findSubstring(s, substr))
}

func findSubstring(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
