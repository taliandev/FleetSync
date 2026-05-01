package middleware

import (
	"fmt"
	"net/http"

	"slog-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// QuotaMiddleware checks quota before allowing resource creation
// This middleware prevents code duplication across handlers
func QuotaMiddleware(quotaService *services.QuotaService, resourceType string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get company ID from context (set by auth middleware)
		companyID := getCompanyIDFromContext(c)
		if companyID == uuid.Nil {
			// No company ID - skip quota check (might be admin or public route)
			c.Next()
			return
		}
		
		// Check quota (with cache)
		result, err := quotaService.CheckQuota(companyID, resourceType)
		
		if err != nil {
			// SECURITY FIX: Fail closed - block request on error
			fmt.Printf("[QuotaMiddleware] ❌ Error checking quota: %v - BLOCKING REQUEST\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error":   "quota_check_failed",
				"message": "Unable to verify quota limits. Please contact support.",
				"details": err.Error(),
			})
			c.Abort()
			return
		}
		
		// Check if quota exceeded
		if !result.CanCreate {
			limitText := fmt.Sprintf("%d", result.Limit)
			if result.Limit == -1 {
				limitText = "unlimited"
			}
			
			c.JSON(http.StatusForbidden, gin.H{
				"error":         "quota_exceeded",
				"message":       fmt.Sprintf("%s limit reached (%d/%s). Please upgrade your subscription.", resourceType, result.CurrentUsage, limitText),
				"current_usage": result.CurrentUsage,
				"limit":         result.Limit,
				"percentage":    result.Percentage,
				"resource_type": resourceType,
				"upgrade_url":   "/company/subscription/upgrade",
			})
			c.Abort()
			return
		}
		
		// Pass quota info to handler (useful for logging)
		c.Set("quota_current", result.CurrentUsage)
		c.Set("quota_limit", result.Limit)
		c.Set("quota_percentage", result.Percentage)
		
		c.Next()
	}
}

// getCompanyIDFromContext extracts company ID from gin context
func getCompanyIDFromContext(c *gin.Context) uuid.UUID {
	// Try userCompanyID first (set by auth middleware)
	if companyIDVal, exists := c.Get("userCompanyID"); exists {
		if companyID, ok := companyIDVal.(uuid.UUID); ok {
			return companyID
		}
	}
	
	// Try company_id (alternative key)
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
