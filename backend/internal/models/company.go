package models

import (
	"time"

	"github.com/google/uuid"
)

// Company represents a logistics business (tenant)
type Company struct {
	ID                   uuid.UUID              `json:"id" db:"id"`
	Name                 string                 `json:"name" db:"name"`
	Code                 string                 `json:"code" db:"code"`
	BusinessType         string                 `json:"business_type" db:"business_type"`
	Address              *string                `json:"address" db:"address"`
	Phone                *string                `json:"phone" db:"phone"`
	Email                *string                `json:"email" db:"email"`
	Website              *string                `json:"website" db:"website"`
	SubscriptionPlan     string                 `json:"subscription_plan" db:"subscription_plan"`
	SubscriptionStatus   string                 `json:"subscription_status" db:"subscription_status"`
	SubscriptionStartsAt time.Time              `json:"subscription_starts_at" db:"subscription_starts_at"`
	SubscriptionExpiresAt *time.Time            `json:"subscription_expires_at" db:"subscription_expires_at"`
	Settings             map[string]interface{} `json:"settings" db:"settings"`
	LogoURL              *string                `json:"logo_url" db:"logo_url"`
	TaxID                *string                `json:"tax_id" db:"tax_id"`
	Status               string                 `json:"status" db:"status"`
	CreatedAt            time.Time              `json:"created_at" db:"created_at"`
	UpdatedAt            time.Time              `json:"updated_at" db:"updated_at"`
}

// CreateCompanyRequest for creating a new company
type CreateCompanyRequest struct {
	Name         string  `json:"name" binding:"required"`
	Code         string  `json:"code" binding:"required"`
	BusinessType string  `json:"business_type"`
	Address      *string `json:"address"`
	Phone        *string `json:"phone"`
	Email        *string `json:"email"`
	Website      *string `json:"website"`
}

// UpdateCompanyRequest for updating company info
type UpdateCompanyRequest struct {
	Name               *string `json:"name"`
	Address            *string `json:"address"`
	Phone              *string `json:"phone"`
	Email              *string `json:"email"`
	Website            *string `json:"website"`
	SubscriptionPlan   *string `json:"subscription_plan"`
	SubscriptionStatus *string `json:"subscription_status"`
	LogoURL            *string `json:"logo_url"`
	TaxID              *string `json:"tax_id"`
	Status             *string `json:"status"`
}

// CompanyStats for dashboard
type CompanyStats struct {
	TotalWarehouses int     `json:"total_warehouses"`
	TotalVehicles   int     `json:"total_vehicles"`
	TotalDrivers    int     `json:"total_drivers"`
	TotalUsers      int     `json:"total_users"`
	ActiveTrips     int     `json:"active_trips"`
	TotalRevenue    float64 `json:"total_revenue"`
}
