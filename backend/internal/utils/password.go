package utils

import (
	"regexp"
	"unicode"

	"golang.org/x/crypto/bcrypt"
)

// HashPassword hashes a password using bcrypt with cost factor 12
// Cost factor 12 provides good balance between security and performance
func HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	return string(bytes), err
}

// CheckPasswordHash compares a password with a hash using constant-time comparison
// This prevents timing attacks
func CheckPasswordHash(password, hash string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}

// ValidatePasswordStrength checks if password meets security requirements
//
// Requirements:
// - Minimum 8 characters
// - At least 1 uppercase letter
// - At least 1 lowercase letter
// - At least 1 number
// - At least 1 special character (optional but recommended)
//
// Returns true if password meets all requirements
func ValidatePasswordStrength(password string) bool {
	// Check minimum length
	if len(password) < 8 {
		return false
	}

	// Check maximum length (prevent DoS)
	if len(password) > 128 {
		return false
	}

	var (
		hasUpper  bool
		hasLower  bool
		hasNumber bool
	)

	// Check character types
	for _, char := range password {
		switch {
		case unicode.IsUpper(char):
			hasUpper = true
		case unicode.IsLower(char):
			hasLower = true
		case unicode.IsNumber(char):
			hasNumber = true
		}
	}

	// Require at least uppercase, lowercase, and number
	// Special character is optional but recommended
	return hasUpper && hasLower && hasNumber
}

// ValidatePasswordStrengthStrict checks if password meets strict security requirements
// including special characters
func ValidatePasswordStrengthStrict(password string) bool {
	if !ValidatePasswordStrength(password) {
		return false
	}

	// Additionally require special character
	hasSpecial := false
	for _, char := range password {
		if unicode.IsPunct(char) || unicode.IsSymbol(char) {
			hasSpecial = true
			break
		}
	}

	return hasSpecial
}

// GetPasswordStrengthScore returns a score from 0-5 indicating password strength
//
// Score breakdown:
// 0: Very weak (< 6 chars)
// 1: Weak (6-7 chars, no variety)
// 2: Fair (8+ chars, some variety)
// 3: Good (8+ chars, good variety)
// 4: Strong (12+ chars, good variety)
// 5: Very strong (16+ chars, excellent variety)
func GetPasswordStrengthScore(password string) int {
	length := len(password)
	
	// Very weak
	if length < 6 {
		return 0
	}

	var (
		hasUpper   bool
		hasLower   bool
		hasNumber  bool
		hasSpecial bool
	)

	for _, char := range password {
		switch {
		case unicode.IsUpper(char):
			hasUpper = true
		case unicode.IsLower(char):
			hasLower = true
		case unicode.IsNumber(char):
			hasNumber = true
		case unicode.IsPunct(char) || unicode.IsSymbol(char):
			hasSpecial = true
		}
	}

	variety := 0
	if hasUpper {
		variety++
	}
	if hasLower {
		variety++
	}
	if hasNumber {
		variety++
	}
	if hasSpecial {
		variety++
	}

	// Calculate score based on length and variety
	switch {
	case length >= 16 && variety >= 4:
		return 5 // Very strong
	case length >= 12 && variety >= 3:
		return 4 // Strong
	case length >= 8 && variety >= 3:
		return 3 // Good
	case length >= 8 && variety >= 2:
		return 2 // Fair
	default:
		return 1 // Weak
	}
}

// ValidatePhone checks if phone number is in valid format
// Supports Vietnamese phone formats:
// - Mobile: 09x, 08x, 07x, 05x, 03x (10 digits)
// - With country code: +84 or 84
// - International format
func ValidatePhone(phone string) bool {
	if phone == "" {
		return false
	}

	// Remove spaces and dashes for validation
	cleanPhone := regexp.MustCompile(`[\s\-\(\)]`).ReplaceAllString(phone, "")

	// Vietnamese mobile patterns
	vietnamesePatterns := []string{
		`^(0|\+84|84)(3|5|7|8|9)[0-9]{8}$`,  // Vietnamese mobile
		`^(0|\+84|84)(2)[0-9]{9}$`,          // Vietnamese landline
	}

	for _, pattern := range vietnamesePatterns {
		matched, _ := regexp.MatchString(pattern, cleanPhone)
		if matched {
			return true
		}
	}

	// International format (10-15 digits with optional + prefix)
	internationalPattern := `^\+?[1-9]\d{9,14}$`
	matched, _ := regexp.MatchString(internationalPattern, cleanPhone)
	
	return matched
}
