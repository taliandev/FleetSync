package config

import (
	"fmt"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	// Server
	Port        string
	ServiceName string
	Environment string

	// Database
	DBHost     string
	DBPort     string
	DBUser     string
	DBPassword string
	DBName     string
	DBSSLMode  string

	// Redis
	RedisURL string

	// VNPay
	VNPayTmnCode    string
	VNPayHashSecret string
	VNPayURL        string
	VNPayReturnURL  string
	VNPayAPIURL     string

	// SePay
	SePayAPIKey       string
	SePayWebhookSecret string
	SePayURL          string

	// E-Invoice
	EInvoiceEnabled  bool
	EInvoiceProvider string
	EInvoiceAPIKey   string
	EInvoiceAPIURL   string

	// Main Service
	MainServiceURL string

	// CORS
	CORSOrigins string
}

func Load() (*Config, error) {
	// Load .env file if exists
	godotenv.Load()

	cfg := &Config{
		Port:        getEnv("PORT", "8081"),
		ServiceName: getEnv("SERVICE_NAME", "payment-service"),
		Environment: getEnv("ENV", "development"),

		DBHost:     getEnv("DB_HOST", "localhost"),
		DBPort:     getEnv("DB_PORT", "5432"),
		DBUser:     getEnv("DB_USER", "postgres"),
		DBPassword: getEnv("DB_PASSWORD", ""),
		DBName:     getEnv("DB_NAME", "slog_db"),
		DBSSLMode:  getEnv("DB_SSLMODE", "disable"),

		RedisURL: getEnv("REDIS_URL", "redis://localhost:6379"),

		VNPayTmnCode:    getEnv("VNP_TMN_CODE", ""),
		VNPayHashSecret: getEnv("VNP_HASH_SECRET", ""),
		VNPayURL:        getEnv("VNP_URL", "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"),
		VNPayReturnURL:  getEnv("VNP_RETURN_URL", "http://localhost:3000/company/subscription/payment/callback"),
		VNPayAPIURL:     getEnv("VNP_API_URL", "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction"),

		SePayAPIKey:       getEnv("SEPAY_API_KEY", ""),
		SePayWebhookSecret: getEnv("SEPAY_WEBHOOK_SECRET", ""),
		SePayURL:          getEnv("SEPAY_URL", "https://sandbox.sepay.vn/api/v1"),

		EInvoiceEnabled:  getEnv("EINVOICE_ENABLED", "false") == "true",
		EInvoiceProvider: getEnv("EINVOICE_PROVIDER", "vnpt"),
		EInvoiceAPIKey:   getEnv("EINVOICE_API_KEY", ""),
		EInvoiceAPIURL:   getEnv("EINVOICE_API_URL", ""),

		MainServiceURL: getEnv("MAIN_SERVICE_URL", "http://localhost:8080"),
		CORSOrigins:    getEnv("CORS_ORIGINS", "http://localhost:3000"),
	}

	// Validate required fields
	if cfg.VNPayTmnCode == "" || cfg.VNPayHashSecret == "" {
		return nil, fmt.Errorf("VNPay credentials are required")
	}

	return cfg, nil
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func (c *Config) GetDSN() string {
	return fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		c.DBHost, c.DBPort, c.DBUser, c.DBPassword, c.DBName, c.DBSSLMode,
	)
}
