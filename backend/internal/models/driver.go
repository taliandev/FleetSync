package models

import (
	"time"

	"github.com/google/uuid"
)

type Driver struct {
	ID               uuid.UUID  `json:"id"`
	UserID           *uuid.UUID `json:"user_id,omitempty"`
	FullName         string     `json:"full_name"`
	Phone            string     `json:"phone"`
	LicenseNumber    string     `json:"license_number"`
	LicenseType      string     `json:"license_type"`
	Status           string     `json:"status"` // available, assigned, on_leave, inactive
	DateOfBirth      *time.Time `json:"date_of_birth,omitempty"`
	Address          *string    `json:"address,omitempty"`
	EmergencyContact *string    `json:"emergency_contact,omitempty"`
	HireDate         time.Time  `json:"hire_date"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`
}

type VehicleDriver struct {
	ID         uuid.UUID `json:"id"`
	VehicleID  uuid.UUID `json:"vehicle_id"`
	DriverID   uuid.UUID `json:"driver_id"`
	Role       string    `json:"role"` // primary, secondary
	AssignedAt time.Time `json:"assigned_at"`
}

type DriverWithVehicle struct {
	Driver
	VehicleID       *uuid.UUID `json:"vehicle_id,omitempty"`
	VehicleRole     *string    `json:"vehicle_role,omitempty"`
	LicensePlate    *string    `json:"license_plate,omitempty"`
	VehicleType     *string    `json:"vehicle_type,omitempty"`
	UserEmail       *string    `json:"user_email,omitempty"`
	AvatarURL       *string    `json:"avatar_url,omitempty"`
	HasAccount      bool       `json:"has_account"`
}

type CreateDriverRequest struct {
	FullName         string  `json:"full_name" binding:"required"`
	Phone            string  `json:"phone" binding:"required"`
	LicenseNumber    string  `json:"license_number" binding:"required"`
	LicenseType      string  `json:"license_type" binding:"required"`
	DateOfBirth      *string `json:"date_of_birth"`
	Address          *string `json:"address"`
	EmergencyContact *string `json:"emergency_contact"`
	HireDate         *string `json:"hire_date"`
	Email            *string `json:"email"`
	Password         *string `json:"password"`
}

type UpdateDriverRequest struct {
	FullName         *string `json:"full_name"`
	Phone            *string `json:"phone"`
	LicenseNumber    *string `json:"license_number"`
	LicenseType      *string `json:"license_type"`
	Status           *string `json:"status"`
	DateOfBirth      *string `json:"date_of_birth"`
	Address          *string `json:"address"`
	EmergencyContact *string `json:"emergency_contact"`
}

type AssignDriverRequest struct {
	DriverID uuid.UUID `json:"driver_id" binding:"required"`
	Role     string    `json:"role" binding:"required"` // primary or secondary
}
