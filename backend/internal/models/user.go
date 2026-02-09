package models

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
	ID           uuid.UUID   `json:"id" db:"id"`
	Email        string      `json:"email" db:"email"`
	PasswordHash string      `json:"-" db:"password_hash"`
	FullName     string      `json:"full_name" db:"full_name"`
	Phone        *string     `json:"phone" db:"phone"`
	Role         string      `json:"role" db:"role"` // admin, company_admin, dispatcher, warehouse_manager, driver
	CompanyID    *uuid.UUID  `json:"company_id" db:"company_id"`
	WarehouseIDs []uuid.UUID `json:"warehouse_ids" db:"warehouse_ids"` // For warehouse_manager
	Status       string      `json:"status" db:"status"`
	AvatarURL    *string     `json:"avatar_url" db:"avatar_url"`
	CreatedAt    time.Time   `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time   `json:"updated_at" db:"updated_at"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}
