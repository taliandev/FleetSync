package main

import (
	"context"
	"log"
	"os"
	"strconv"

	"slog-backend/internal/config"
	"slog-backend/internal/database"
	"slog-backend/internal/router"
	"slog-backend/internal/services"
	"slog-backend/internal/tracking"

	"github.com/redis/go-redis/v9"
)

func main() {
	// Load environment variables
	if err := config.Load(); err != nil {
		log.Printf("Warning: Error loading .env file: %v", err)
	}

	// Initialize database
	db, err := database.Connect()
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer db.Close()

	// Run migrations
	if err := database.RunMigrations(db); err != nil {
		log.Fatal("Failed to run migrations:", err)
	}

	redisClient := newRedisClient()
	trackingSvc := tracking.NewService(db, redisClient)
	defer func() {
		if err := trackingSvc.Close(); err != nil {
			log.Printf("Warning: tracking service shutdown error: %v", err)
		}
	}()

	// Start Incident Monitor Service (auto-escalation & SLA monitoring)
	incidentMonitor := &services.IncidentMonitorService{DB: db}
	go incidentMonitor.Start()
	log.Println("Incident Monitor Service started")

	// Get AI Service URL from environment
	aiServiceURL := os.Getenv("AI_SERVICE_URL")
	if aiServiceURL == "" {
		aiServiceURL = "http://localhost:8000" // Default to local AI service
	}
	log.Printf("AI Service URL: %s", aiServiceURL)

	// Initialize router with AI service URL
	r := router.Setup(db, trackingSvc, aiServiceURL)

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}

func newRedisClient() *redis.Client {
	addr := os.Getenv("REDIS_ADDR")
	if addr == "" {
		addr = "localhost:6379"
	}
	password := os.Getenv("REDIS_PASSWORD")
	dbIndex := 0
	if dbStr := os.Getenv("REDIS_DB"); dbStr != "" {
		if parsed, err := strconv.Atoi(dbStr); err == nil {
			dbIndex = parsed
		}
	}

	client := redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: password,
		DB:       dbIndex,
	})

	if err := client.Ping(context.Background()).Err(); err != nil {
		log.Fatalf("Failed to connect to redis at %s: %v", addr, err)
	}

	return client
}
