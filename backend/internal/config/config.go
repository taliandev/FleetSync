package config

import (
	"github.com/joho/godotenv"
)

// Load loads environment variables from .env file
func Load() error {
	return godotenv.Load()
}
