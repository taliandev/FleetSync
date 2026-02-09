package utils

import (
	"fmt"
	"strings"
	"time"
)

// NormalizeEmail normalizes an email address for consistent storage and comparison
// - Converts to lowercase
// - Trims whitespace
// - Validates basic format
//
// This ensures:
// - user@example.com == User@Example.COM
// - Prevents duplicate accounts with different cases
// - Consistent database queries
func NormalizeEmail(email string) string {
	// Trim whitespace
	email = strings.TrimSpace(email)
	
	// Convert to lowercase
	email = strings.ToLower(email)
	
	return email
}

// ValidateEmail performs basic email validation
// For production, consider using a proper email validation library
func ValidateEmail(email string) bool {
	email = NormalizeEmail(email)
	
	// Basic validation: contains @ and domain
	if !strings.Contains(email, "@") {
		return false
	}
	
	parts := strings.Split(email, "@")
	if len(parts) != 2 {
		return false
	}
	
	// Check local part (before @)
	if len(parts[0]) == 0 {
		return false
	}
	
	// Check domain part (after @)
	if len(parts[1]) == 0 || !strings.Contains(parts[1], ".") {
		return false
	}
	
	return true
}

// SendPasswordChangeEmail sends a notification email when password is changed
//
// Parameters:
// - email: User's email address
// - ip: IP address where password was changed
// - timestamp: When the password was changed
//
// Returns error if email sending fails
//
// TODO: Implement actual email sending using SMTP or email service (SendGrid, AWS SES, etc.)
// For now, this is a placeholder that logs the action
func SendPasswordChangeEmail(email string, ip string, timestamp time.Time) error {
	// TODO: Replace with actual email sending implementation
	// Example using SMTP:
	// - Configure SMTP server (Gmail, SendGrid, AWS SES)
	// - Create email template
	// - Send email with password change notification
	
	// For now, just log the action
	fmt.Printf(`
========================================
PASSWORD CHANGE NOTIFICATION
========================================
To: %s
Subject: Password Changed Successfully

Dear User,

Your password was successfully changed on %s from IP address %s.

If you did not make this change, please contact support immediately.

Time: %s
IP Address: %s
Location: [TODO: Add IP geolocation]

Best regards,
SLog Security Team
========================================
`, email, timestamp.Format("2006-01-02 15:04:05"), ip, timestamp.Format(time.RFC3339), ip)

	// Return nil for now (success)
	// In production, return actual error from email service
	return nil
}

// SendWelcomeEmail sends a welcome email to new users
func SendWelcomeEmail(email string, fullName string) error {
	// TODO: Implement welcome email
	fmt.Printf("Welcome email would be sent to: %s (%s)\n", email, fullName)
	return nil
}

// SendPasswordResetEmail sends password reset link to user
func SendPasswordResetEmail(email string, resetToken string) error {
	// TODO: Implement password reset email
	fmt.Printf("Password reset email would be sent to: %s with token: %s\n", email, resetToken)
	return nil
}

// SendAccountActivationEmail sends account activation link
func SendAccountActivationEmail(email string, activationToken string) error {
	// TODO: Implement activation email
	fmt.Printf("Activation email would be sent to: %s with token: %s\n", email, activationToken)
	return nil
}

// SendSecurityAlertEmail sends security alert for suspicious activity
func SendSecurityAlertEmail(email string, alertType string, details string) error {
	// TODO: Implement security alert email
	fmt.Printf("Security alert email would be sent to: %s\nType: %s\nDetails: %s\n", email, alertType, details)
	return nil
}
