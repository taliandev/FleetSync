package main

import (
	"database/sql"
	"fmt"
	"log"

	"slog-backend/internal/config"
	"slog-backend/internal/database"
	"slog-backend/internal/utils"

	_ "github.com/lib/pq"
)

func main() {
	// Load environment variables
	if err := config.Load(); err != nil {
		log.Printf("Warning: Error loading .env file: %v", err)
	}

	// Connect to database
	db, err := database.Connect()
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer db.Close()

	// Hash passwords
	adminHash, _ := utils.HashPassword("admin123")
	managerHash, _ := utils.HashPassword("manager123")
	driverHash, _ := utils.HashPassword("driver123")

	// Seed users
	fmt.Println("Seeding users...")
	seedUsers(db, adminHash, managerHash, driverHash)

	// Seed warehouses
	fmt.Println("Seeding warehouses...")
	seedWarehouses(db)

	// Seed vehicles
	fmt.Println("Seeding vehicles...")
	seedVehicles(db)

	fmt.Println("✅ Seed data completed successfully!")
}

func seedUsers(db *sql.DB, adminHash, managerHash, driverHash string) {
	users := []struct {
		email    string
		password string
		name     string
		phone    string
		role     string
	}{
		{"admin@slog.com", adminHash, "Admin User", "", "admin"},
		{"manager@slog.com", managerHash, "Manager User", "", "manager"},
		{"driver@slog.com", driverHash, "Driver User", "0901234567", "driver"},
	}

	for _, u := range users {
		query := `
			INSERT INTO users (email, password_hash, full_name, phone, role, status)
			VALUES ($1, $2, $3, $4, $5, 'active')
			ON CONFLICT (email) DO UPDATE
			SET password_hash = EXCLUDED.password_hash,
			    full_name = EXCLUDED.full_name,
			    phone = EXCLUDED.phone,
			    role = EXCLUDED.role
		`
		_, err := db.Exec(query, u.email, u.password, u.name, u.phone, u.role)
		if err != nil {
			log.Printf("Error seeding user %s: %v", u.email, err)
		} else {
			fmt.Printf("  ✓ User created: %s (%s)\n", u.email, u.role)
		}
	}
}

func seedWarehouses(db *sql.DB) {
	warehouses := []struct {
		name          string
		code          string
		address       string
		latitude      float64
		longitude     float64
		contactPerson string
		contactPhone  string
	}{
		{"Kho Hà Nội", "HN-01", "123 Đường ABC, Quận XYZ, Hà Nội", 21.0285, 105.8542, "Nguyễn Văn A", "0912345678"},
		{"Kho TP.HCM", "HCM-01", "456 Đường DEF, Quận 1, TP.HCM", 10.8231, 106.6297, "Trần Thị B", "0987654321"},
		{"Kho Đà Nẵng", "DN-01", "789 Đường GHI, Quận Hải Châu, Đà Nẵng", 16.0544, 108.2022, "Lê Văn C", "0909876543"},
	}

	query := `
		INSERT INTO warehouses (name, code, address, latitude, longitude, contact_person, contact_phone, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
		ON CONFLICT (code) DO UPDATE
		SET name = EXCLUDED.name,
		    address = EXCLUDED.address,
		    latitude = EXCLUDED.latitude,
		    longitude = EXCLUDED.longitude,
		    contact_person = EXCLUDED.contact_person,
		    contact_phone = EXCLUDED.contact_phone
	`

	for _, w := range warehouses {
		_, err := db.Exec(query, w.name, w.code, w.address, w.latitude, w.longitude, w.contactPerson, w.contactPhone)
		if err != nil {
			log.Printf("Error seeding warehouse %s: %v", w.code, err)
		} else {
			fmt.Printf("  ✓ Warehouse created: %s (%s)\n", w.name, w.code)
		}
	}
}

func seedVehicles(db *sql.DB) {
	vehicles := []struct {
		licensePlate string
		vehicleType  string
		payload      float64
	}{
		{"29A-12345", "Container 20 feet", 20.00},
		{"30B-67890", "Container 40 feet", 30.00},
		{"51C-11111", "Xe tải lớn", 15.00},
	}

	query := `
		INSERT INTO vehicles (license_plate, vehicle_type, payload_capacity, status)
		VALUES ($1, $2, $3, 'available')
		ON CONFLICT (license_plate) DO UPDATE
		SET vehicle_type = EXCLUDED.vehicle_type,
		    payload_capacity = EXCLUDED.payload_capacity
	`

	for _, v := range vehicles {
		_, err := db.Exec(query, v.licensePlate, v.vehicleType, v.payload)
		if err != nil {
			log.Printf("Error seeding vehicle %s: %v", v.licensePlate, err)
		} else {
			fmt.Printf("  ✓ Vehicle created: %s (%s)\n", v.licensePlate, v.vehicleType)
		}
	}
}
