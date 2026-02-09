package auth

import (
	"errors"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

var jwtSecret = []byte(getJWTSecret())

func getJWTSecret() string {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return "default-secret-key-change-in-production-min-32-chars"
	}
	return secret
}

type Claims struct {
	UserID       uuid.UUID     `json:"user_id"`
	Email        string        `json:"email"`
	Role         string        `json:"role"`
	CompanyID    *uuid.UUID    `json:"company_id,omitempty"`
	WarehouseIDs []uuid.UUID   `json:"warehouse_ids,omitempty"`
	jwt.RegisteredClaims
}

// GenerateToken generates a JWT token for a user
func GenerateToken(userID uuid.UUID, email, role string) (string, error) {
	return GenerateTokenWithCompany(userID, email, role, nil, nil)
}

// GenerateTokenWithCompany generates a JWT token with company and warehouse info
func GenerateTokenWithCompany(userID uuid.UUID, email, role string, companyID *uuid.UUID, warehouseIDs []uuid.UUID) (string, error) {
	expiryHours := 24
	if os.Getenv("JWT_EXPIRY_HOURS") != "" {
		// Parse from env if needed
		expiryHours = 24
	}

	expirationTime := time.Now().Add(time.Duration(expiryHours) * time.Hour)
	claims := &Claims{
		UserID:       userID,
		Email:        email,
		Role:         role,
		CompanyID:    companyID,
		WarehouseIDs: warehouseIDs,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

// ValidateToken validates a JWT token and returns the claims
func ValidateToken(tokenString string) (*Claims, error) {
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		return jwtSecret, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, errors.New("invalid token")
	}

	return claims, nil
}
