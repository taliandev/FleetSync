package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"
	"time"

	"slog-backend/internal/auth"
	"slog-backend/internal/models"
	"slog-backend/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

type AuthHandler struct {
	DB          *sql.DB
	RateLimiter *utils.RateLimiter
	Logger      *utils.Logger
}

// NewAuthHandler creates a new auth handler with rate limiting
func NewAuthHandler(db *sql.DB) *AuthHandler {
	return &AuthHandler{
		DB:          db,
		RateLimiter: utils.NewRateLimiter(5, time.Minute), // 5 attempts per minute
		Logger:      utils.NewLogger(utils.INFO),
	}
}

// Login handles user authentication with rate limiting and comprehensive logging
// 
// Flow:
// 1. Normalize and validate email
// 2. Check rate limit (5 attempts per minute per email)
// 3. Find user by email in database
// 4. Verify password hash (constant-time comparison)
// 5. Check account status (active/inactive/suspended)
// 6. Generate JWT token with user claims
// 7. Reset rate limit on successful login
// 8. Log authentication attempt for audit trail
// 9. Return token and sanitized user data
//
// Security features:
// - Rate limiting to prevent brute force attacks
// - Generic error messages to prevent user enumeration
// - Email normalization for consistent comparison
// - Password hash never returned in response
// - Account status validation before token generation
// - Comprehensive audit logging
// - Multi-tenant support via company_id in token
//
// Returns:
//   - 200 OK: Successful login with token and user data
//   - 400 Bad Request: Invalid request body or email format
//   - 401 Unauthorized: Invalid credentials
//   - 403 Forbidden: Account not active
//   - 429 Too Many Requests: Rate limit exceeded
//   - 500 Internal Server Error: Database or token generation error
func (h *AuthHandler) Login(c *gin.Context) {
	startTime := time.Now()
	clientIP := c.ClientIP()
	userAgent := c.Request.UserAgent()

	// Step 1: Parse and validate request body
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		h.Logger.Warn("Invalid login request format", map[string]interface{}{
			"error": err.Error(),
			"ip":    clientIP,
		})
		
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("Invalid request format").
			WithCode(models.ErrCodeInvalidRequest).
			WithDetails(map[string]interface{}{
				"validation_error": err.Error(),
			}))
		return
	}

	// Step 2: Normalize email (lowercase, trim whitespace)
	// This ensures consistent comparison and prevents duplicate accounts
	normalizedEmail := utils.NormalizeEmail(req.Email)
	
	// Validate email format
	if !utils.ValidateEmail(normalizedEmail) {
		h.Logger.Warn("Invalid email format", map[string]interface{}{
			"email": normalizedEmail,
			"ip":    clientIP,
		})
		
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("Invalid email format").
			WithCode(models.ErrCodeInvalidRequest))
		return
	}

	// Step 3: Check rate limit (5 attempts per minute per email)
	// Prevents brute force attacks
	if !h.RateLimiter.Allow(normalizedEmail) {
		remaining := h.RateLimiter.Remaining(normalizedEmail)
		
		h.Logger.Warn("Rate limit exceeded", map[string]interface{}{
			"email":     normalizedEmail,
			"ip":        clientIP,
			"remaining": remaining,
		})
		
		c.JSON(http.StatusTooManyRequests, models.ErrRateLimitExceeded.
			WithDetails(map[string]interface{}{
				"retry_after": "60 seconds",
				"remaining":   remaining,
			}))
		return
	}

	// Step 4: Query user from database by normalized email
	var user models.User
	query := `
		SELECT 
			id, 
			email, 
			password_hash, 
			full_name, 
			phone, 
			role, 
			company_id, 
			warehouse_ids, 
			status 
		FROM users 
		WHERE email = $1
	`
	
	err := h.DB.QueryRow(query, normalizedEmail).Scan(
		&user.ID, 
		&user.Email, 
		&user.PasswordHash, 
		&user.FullName, 
		&user.Phone, 
		&user.Role, 
		&user.CompanyID, 
		pq.Array(&user.WarehouseIDs), 
		&user.Status,
	)

	// Step 5: Handle database errors
	if err == sql.ErrNoRows {
		// Security: Use generic error message to prevent user enumeration
		// Don't reveal whether email exists or password is wrong
		h.Logger.Info("Login failed - user not found", map[string]interface{}{
			"email": normalizedEmail,
			"ip":    clientIP,
		})
		
		c.JSON(http.StatusUnauthorized, models.ErrInvalidCredentials)
		return
	}
	
	if err != nil {
		// Log error for debugging
		h.Logger.Error("Database error during login", map[string]interface{}{
			"error": err.Error(),
			"email": normalizedEmail,
			"ip":    clientIP,
		})
		
		c.JSON(http.StatusInternalServerError, models.ErrServiceUnavailable)
		return
	}

	// Step 6: Verify password using bcrypt
	// Constant-time comparison to prevent timing attacks
	if !utils.CheckPasswordHash(req.Password, user.PasswordHash) {
		// Security: Same generic error as "user not found"
		h.Logger.Info("Login failed - invalid password", map[string]interface{}{
			"user_id": user.ID,
			"email":   normalizedEmail,
			"ip":      clientIP,
		})
		
		c.JSON(http.StatusUnauthorized, models.ErrInvalidCredentials)
		return
	}

	// Step 7: Validate account status
	// Possible statuses: active, inactive, suspended, deleted
	if user.Status != "active" {
		h.Logger.Warn("Login failed - account not active", map[string]interface{}{
			"user_id": user.ID,
			"email":   normalizedEmail,
			"status":  user.Status,
			"ip":      clientIP,
		})
		
		// Return specific error based on status
		var errResponse models.ErrorResponse
		switch user.Status {
		case "inactive":
			errResponse = models.ErrAccountInactive
		case "suspended":
			errResponse = models.ErrAccountSuspended
		case "deleted":
			errResponse = models.ErrAccountDeleted
		default:
			errResponse = models.NewErrorResponse("Account is not active").
				WithCode(models.ErrCodeForbidden)
		}
		
		c.JSON(http.StatusForbidden, errResponse.WithDetails(map[string]interface{}{
			"status": user.Status,
		}))
		return
	}

	// Step 8: Generate JWT token with user claims
	// Token includes: user_id, email, role, company_id, warehouse_ids
	// Used for authentication and authorization in subsequent requests
	token, err := auth.GenerateTokenWithCompany(
		user.ID, 
		user.Email, 
		user.Role, 
		user.CompanyID, 
		user.WarehouseIDs,
	)
	
	if err != nil {
		h.Logger.Error("Token generation failed", map[string]interface{}{
			"error":   err.Error(),
			"user_id": user.ID,
			"email":   normalizedEmail,
		})
		
		c.JSON(http.StatusInternalServerError, models.NewErrorResponse("Failed to generate authentication token").
			WithCode(models.ErrCodeInternalError))
		return
	}

	// Step 9: Reset rate limit on successful login
	// Allows user to login again immediately if needed
	h.RateLimiter.Reset(normalizedEmail)

	// Step 10: Set httpOnly cookie for secure token storage
	// This prevents XSS attacks and provides better security
	maxAge := 24 * 60 * 60 // 24 hours in seconds
	c.SetCookie(
		"token",           // name
		token,             // value
		maxAge,            // maxAge (seconds)
		"/",               // path
		"",                // domain (empty = current domain)
		false,             // secure (set to true in production with HTTPS)
		true,              // httpOnly (prevents JavaScript access)
	)

	// Step 11: Sanitize user data before sending response
	// Security: Remove sensitive data (password hash)
	user.PasswordHash = ""

	// Step 12: Log successful login for audit trail
	duration := time.Since(startTime)
	h.Logger.Info("Login successful", map[string]interface{}{
		"user_id":    user.ID,
		"email":      normalizedEmail,
		"role":       user.Role,
		"company_id": user.CompanyID,
		"ip":         clientIP,
		"user_agent": userAgent,
		"duration":   duration.String(),
	})

	// Step 13: Return successful login response
	// Note: Token is also in httpOnly cookie, but we return it for backward compatibility
	c.JSON(http.StatusOK, models.LoginResponse{
		Token: token,
		User:  user,
	})
}

// GetProfile returns current authenticated user's profile
//
// Flow:
// 1. Extract user ID from JWT token (set by AuthMiddleware)
// 2. Query user profile from database
// 3. Return sanitized user data (no password hash)
//
// Security:
// - User can only access their own profile
// - Password hash never returned
// - Requires valid JWT token
//
// Returns:
//   - 200 OK: User profile data
//   - 404 Not Found: User not found (should not happen if token is valid)
//   - 500 Internal Server Error: Database error
func (h *AuthHandler) GetProfile(c *gin.Context) {
	// Step 1: Extract user ID from context (set by AuthMiddleware)
	userID, exists := c.Get("user_id")
	if !exists {
		h.Logger.Error("User ID not found in context", map[string]interface{}{
			"ip": c.ClientIP(),
		})
		
		c.JSON(http.StatusUnauthorized, models.NewErrorResponse("Authentication required").
			WithCode(models.ErrCodeUnauthorized))
		return
	}
	
	userIDUUID := userID.(uuid.UUID)

	// Step 2: Query user profile from database
	// Note: Not selecting password_hash for security
	var user models.User
	query := `
		SELECT 
			id, 
			email, 
			full_name, 
			phone, 
			role, 
			company_id,
			warehouse_ids,
			status, 
			avatar_url, 
			created_at, 
			updated_at 
		FROM users 
		WHERE id = $1
	`
	
	err := h.DB.QueryRow(query, userIDUUID).Scan(
		&user.ID, 
		&user.Email, 
		&user.FullName, 
		&user.Phone, 
		&user.Role, 
		&user.CompanyID,
		pq.Array(&user.WarehouseIDs),
		&user.Status,
		&user.AvatarURL, 
		&user.CreatedAt, 
		&user.UpdatedAt,
	)

	// Step 3: Handle database errors
	if err == sql.ErrNoRows {
		// This should not happen if token is valid
		h.Logger.Error("User not found for valid token", map[string]interface{}{
			"user_id": userIDUUID,
			"ip":      c.ClientIP(),
		})
		
		c.JSON(http.StatusNotFound, models.NewErrorResponse("User not found").
			WithCode(models.ErrCodeNotFound))
		return
	}
	
	if err != nil {
		h.Logger.Error("Database error fetching profile", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userIDUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.ErrServiceUnavailable)
		return
	}

	// Step 4: Log profile access for audit
	h.Logger.Debug("Profile accessed", map[string]interface{}{
		"user_id": userIDUUID,
		"email":   user.Email,
		"ip":      c.ClientIP(),
	})

	// Step 5: Return user profile
	c.JSON(http.StatusOK, user)
}

// UpdateProfile updates current authenticated user's profile
//
// Flow:
// 1. Extract user ID from JWT token
// 2. Parse and validate update request
// 3. Build dynamic SQL UPDATE query (only for provided fields)
// 4. Execute update query
// 5. Fetch and return updated profile
//
// Updatable fields:
// - full_name: User's display name
// - phone: Contact phone number
// - avatar_url: Profile picture URL
//
// Security:
// - User can only update their own profile
// - Cannot update: email, role, status, company_id (admin only)
// - Input validation for phone format
// - Sanitized avatar URL
//
// Returns:
//   - 200 OK: Updated profile data
//   - 400 Bad Request: Invalid input or no fields to update
//   - 500 Internal Server Error: Database error
func (h *AuthHandler) UpdateProfile(c *gin.Context) {
	// Step 1: Extract user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, models.NewErrorResponse("Authentication required").
			WithCode(models.ErrCodeUnauthorized))
		return
	}
	
	userIDUUID := userID.(uuid.UUID)

	// Step 2: Parse update request
	var req struct {
		FullName  *string `json:"full_name" binding:"omitempty,min=2,max=100"`
		Phone     *string `json:"phone" binding:"omitempty,min=10,max=20"`
		AvatarURL *string `json:"avatar_url" binding:"omitempty,url"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		h.Logger.Warn("Invalid profile update request", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userIDUUID,
		})
		
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("Invalid request format").
			WithCode(models.ErrCodeInvalidRequest).
			WithDetails(map[string]interface{}{
				"validation_error": err.Error(),
			}))
		return
	}

	// Step 3: Build dynamic UPDATE query
	// Only update fields that are provided (not nil)
	updates := []string{}
	args := []interface{}{}
	argPos := 1

	if req.FullName != nil {
		// Validate and sanitize full name
		trimmedName := strings.TrimSpace(*req.FullName)
		if len(trimmedName) < 2 {
			c.JSON(http.StatusBadRequest, models.NewErrorResponse("Full name must be at least 2 characters").
				WithCode(models.ErrCodeInvalidRequest))
			return
		}
		
		updates = append(updates, fmt.Sprintf("full_name = $%d", argPos))
		args = append(args, trimmedName)
		argPos++
	}

	if req.Phone != nil {
		// Validate phone format
		if !utils.ValidatePhone(*req.Phone) {
			c.JSON(http.StatusBadRequest, models.NewErrorResponse("Invalid phone number format").
				WithCode(models.ErrCodeInvalidRequest))
			return
		}
		
		updates = append(updates, fmt.Sprintf("phone = $%d", argPos))
		args = append(args, *req.Phone)
		argPos++
	}

	if req.AvatarURL != nil {
		// Validate URL format (already validated by binding tag)
		updates = append(updates, fmt.Sprintf("avatar_url = $%d", argPos))
		args = append(args, *req.AvatarURL)
		argPos++
	}

	// Step 4: Check if any fields to update
	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("No fields to update").
			WithCode(models.ErrCodeInvalidRequest))
		return
	}

	// Add updated_at timestamp
	updates = append(updates, "updated_at = CURRENT_TIMESTAMP")

	// Add user ID as last parameter
	args = append(args, userIDUUID)

	// Step 5: Execute UPDATE query
	query := fmt.Sprintf(
		"UPDATE users SET %s WHERE id = $%d", 
		strings.Join(updates, ", "), 
		argPos,
	)

	result, err := h.DB.Exec(query, args...)
	if err != nil {
		h.Logger.Error("Failed to update profile", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userIDUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.NewErrorResponse("Failed to update profile").
			WithCode(models.ErrCodeInternalError))
		return
	}

	// Check if user was actually updated
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		h.Logger.Warn("No rows updated", map[string]interface{}{
			"user_id": userIDUUID,
		})
	}

	// Step 6: Fetch and return updated profile
	var user models.User
	selectQuery := `
		SELECT 
			id, 
			email, 
			full_name, 
			phone, 
			role, 
			company_id,
			warehouse_ids,
			status, 
			avatar_url, 
			created_at, 
			updated_at 
		FROM users 
		WHERE id = $1
	`
	
	err = h.DB.QueryRow(selectQuery, userIDUUID).Scan(
		&user.ID, 
		&user.Email, 
		&user.FullName, 
		&user.Phone, 
		&user.Role, 
		&user.CompanyID,
		pq.Array(&user.WarehouseIDs),
		&user.Status,
		&user.AvatarURL, 
		&user.CreatedAt, 
		&user.UpdatedAt,
	)

	if err != nil {
		h.Logger.Error("Failed to fetch updated profile", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userIDUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.NewErrorResponse("Failed to fetch updated profile").
			WithCode(models.ErrCodeInternalError))
		return
	}

	// Step 7: Log profile update for audit
	h.Logger.Info("Profile updated", map[string]interface{}{
		"user_id":       userIDUUID,
		"email":         user.Email,
		"updated_fields": len(updates) - 1, // Exclude updated_at
		"ip":            c.ClientIP(),
	})

	// Step 8: Return updated profile
	c.JSON(http.StatusOK, user)
}

// ChangePassword allows authenticated user to change their password
//
// Flow:
// 1. Extract user ID from JWT token
// 2. Parse and validate password change request
// 3. Verify current password (constant-time comparison)
// 4. Validate new password strength
// 5. Hash new password using bcrypt
// 6. Update password in database
// 7. Optionally invalidate all existing sessions
// 8. Send email notification about password change
//
// Security features:
// - Requires current password verification
// - Password strength validation (min 8 chars, complexity rules)
// - Bcrypt hashing with cost factor 12
// - Constant-time password comparison
// - Rate limiting (via middleware)
// - Audit logging
// - Email notification for security
//
// Returns:
//   - 200 OK: Password changed successfully
//   - 400 Bad Request: Invalid request or weak password
//   - 401 Unauthorized: Current password incorrect
//   - 500 Internal Server Error: Database or hashing error
func (h *AuthHandler) ChangePassword(c *gin.Context) {
	// Step 1: Extract user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, models.NewErrorResponse("Authentication required").
			WithCode(models.ErrCodeUnauthorized))
		return
	}
	
	userUUID := userID.(uuid.UUID)

	// Step 2: Parse and validate request
	var req struct {
		CurrentPassword string `json:"current_password" binding:"required"`
		NewPassword     string `json:"new_password" binding:"required,min=8"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		h.Logger.Warn("Invalid password change request", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userUUID,
		})
		
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("Invalid request format").
			WithCode(models.ErrCodeInvalidRequest).
			WithDetails(map[string]interface{}{
				"validation_error": err.Error(),
			}))
		return
	}

	// Step 3: Validate new password strength
	// Requirements: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number
	if !utils.ValidatePasswordStrength(req.NewPassword) {
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("Password does not meet security requirements").
			WithCode(models.ErrCodeInvalidRequest).
			WithDetails(map[string]interface{}{
				"requirements": []string{
					"Minimum 8 characters",
					"At least 1 uppercase letter",
					"At least 1 lowercase letter",
					"At least 1 number",
					"At least 1 special character (optional but recommended)",
				},
			}))
		return
	}

	// Step 4: Check if new password is same as current
	if req.CurrentPassword == req.NewPassword {
		c.JSON(http.StatusBadRequest, models.NewErrorResponse("New password must be different from current password").
			WithCode(models.ErrCodeInvalidRequest))
		return
	}

	// Step 5: Get current password hash and user email
	var currentHash string
	var userEmail string
	err := h.DB.QueryRow(
		"SELECT password_hash, email FROM users WHERE id = $1", 
		userUUID,
	).Scan(&currentHash, &userEmail)
	
	if err != nil {
		h.Logger.Error("Failed to fetch user for password change", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.ErrServiceUnavailable)
		return
	}

	// Step 6: Verify current password (constant-time comparison)
	if !utils.CheckPasswordHash(req.CurrentPassword, currentHash) {
		h.Logger.Warn("Password change failed - incorrect current password", map[string]interface{}{
			"user_id": userUUID,
			"email":   userEmail,
			"ip":      c.ClientIP(),
		})
		
		c.JSON(http.StatusUnauthorized, models.NewErrorResponse("Current password is incorrect").
			WithCode(models.ErrCodeUnauthorized))
		return
	}

	// Step 7: Hash new password using bcrypt (cost factor 12)
	newHash, err := utils.HashPassword(req.NewPassword)
	if err != nil {
		h.Logger.Error("Failed to hash new password", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.NewErrorResponse("Failed to process password").
			WithCode(models.ErrCodeInternalError))
		return
	}

	// Step 8: Update password in database
	_, err = h.DB.Exec(`
		UPDATE users 
		SET 
			password_hash = $1, 
			updated_at = CURRENT_TIMESTAMP 
		WHERE id = $2
	`, newHash, userUUID)

	if err != nil {
		h.Logger.Error("Failed to update password", map[string]interface{}{
			"error":   err.Error(),
			"user_id": userUUID,
		})
		
		c.JSON(http.StatusInternalServerError, models.NewErrorResponse("Failed to update password").
			WithCode(models.ErrCodeInternalError))
		return
	}

	// Step 9: Log password change for audit trail
	h.Logger.Info("Password changed successfully", map[string]interface{}{
		"user_id": userUUID,
		"email":   userEmail,
		"ip":      c.ClientIP(),
	})

	// Step 10: Send email notification (async)
	// Security: Notify user about password change
	go func() {
		err := utils.SendPasswordChangeEmail(userEmail, c.ClientIP(), time.Now())
		if err != nil {
			h.Logger.Error("Failed to send password change email", map[string]interface{}{
				"error":   err.Error(),
				"user_id": userUUID,
				"email":   userEmail,
			})
		}
	}()

	// Step 11: Return success response
	c.JSON(http.StatusOK, gin.H{
		"message": "Password changed successfully",
		"details": "A confirmation email has been sent to your registered email address",
	})
	
	// Optional: Invalidate all existing sessions/tokens
	// This would require a token blacklist or session store
	// For now, current token remains valid until expiry
}

// Logout clears the httpOnly cookie and logs the user out
//
// Flow:
// 1. Extract user ID from JWT token (optional, for logging)
// 2. Clear the httpOnly cookie by setting maxAge to -1
// 3. Log logout event for audit trail
//
// Security:
// - Clears httpOnly cookie to prevent further authenticated requests
// - Logs logout for audit trail
//
// Returns:
//   - 200 OK: Logout successful
func (h *AuthHandler) Logout(c *gin.Context) {
	// Step 1: Extract user ID from context (optional, for logging)
	userID, exists := c.Get("user_id")
	var userUUID uuid.UUID
	if exists {
		userUUID = userID.(uuid.UUID)
	}

	// Step 2: Clear the httpOnly cookie
	c.SetCookie(
		"token",  // name
		"",       // value (empty)
		-1,       // maxAge (-1 = delete immediately)
		"/",      // path
		"",       // domain
		false,    // secure
		true,     // httpOnly
	)

	// Step 3: Log logout for audit trail
	if exists {
		h.Logger.Info("User logged out", map[string]interface{}{
			"user_id": userUUID,
			"ip":      c.ClientIP(),
		})
	}

	// Step 4: Return success response
	c.JSON(http.StatusOK, gin.H{
		"message": "Logged out successfully",
	})
}
