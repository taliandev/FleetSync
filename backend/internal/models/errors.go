package models

// ErrorResponse represents a standardized error response
type ErrorResponse struct {
	Error   string                 `json:"error"`           // User-friendly error message
	Code    string                 `json:"code,omitempty"`  // Error code for client handling
	Details map[string]interface{} `json:"details,omitempty"` // Additional error details
}

// NewErrorResponse creates a new error response
func NewErrorResponse(message string) ErrorResponse {
	return ErrorResponse{
		Error: message,
	}
}

// WithCode adds an error code
func (e ErrorResponse) WithCode(code string) ErrorResponse {
	e.Code = code
	return e
}

// WithDetails adds error details
func (e ErrorResponse) WithDetails(details map[string]interface{}) ErrorResponse {
	e.Details = details
	return e
}

// Common error codes
const (
	ErrCodeInvalidRequest      = "INVALID_REQUEST"
	ErrCodeUnauthorized        = "UNAUTHORIZED"
	ErrCodeForbidden           = "FORBIDDEN"
	ErrCodeNotFound            = "NOT_FOUND"
	ErrCodeConflict            = "CONFLICT"
	ErrCodeRateLimitExceeded   = "RATE_LIMIT_EXCEEDED"
	ErrCodeInternalError       = "INTERNAL_ERROR"
	ErrCodeServiceUnavailable  = "SERVICE_UNAVAILABLE"
	ErrCodeInvalidCredentials  = "INVALID_CREDENTIALS"
	ErrCodeAccountInactive     = "ACCOUNT_INACTIVE"
	ErrCodeAccountSuspended    = "ACCOUNT_SUSPENDED"
	ErrCodeAccountDeleted      = "ACCOUNT_DELETED"
)

// Common error messages
var (
	ErrInvalidCredentials = NewErrorResponse("Invalid email or password").WithCode(ErrCodeInvalidCredentials)
	ErrAccountInactive    = NewErrorResponse("Account is inactive. Please contact administrator").WithCode(ErrCodeAccountInactive)
	ErrAccountSuspended   = NewErrorResponse("Account has been suspended. Please contact support").WithCode(ErrCodeAccountSuspended)
	ErrAccountDeleted     = NewErrorResponse("Account no longer exists").WithCode(ErrCodeAccountDeleted)
	ErrRateLimitExceeded  = NewErrorResponse("Too many login attempts. Please try again later").WithCode(ErrCodeRateLimitExceeded)
	ErrServiceUnavailable = NewErrorResponse("Authentication service temporarily unavailable").WithCode(ErrCodeServiceUnavailable)
)
