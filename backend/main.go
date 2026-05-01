package main

import (
	"context"
	"log"
	"os"
	"strconv"
	"time"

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

	// Initialize Redis client (optional - app continues without it)
	redisClient := newRedisClient()
	
	// Initialize tracking service
	trackingSvc := tracking.NewService(db, redisClient)
	
	// Initialize Redis Vehicle Service
	var redisVehicleService *services.RedisVehicleService
	var syncWorker *services.VehicleSyncWorker
	
	if redisClient != nil {
		redisVehicleService = services.NewRedisVehicleService(redisClient)
		
		// Run Cold Start Recovery
		log.Println("🔄 Starting Cold Start Recovery...")
		if err := redisVehicleService.ColdStartRecovery(db); err != nil {
			log.Printf("⚠️  Warning: Cold Start Recovery failed: %v", err)
		}
		
		// Start Sync Worker (syncs Redis → PostgreSQL every 2 minutes)
		syncWorker = services.NewVehicleSyncWorker(redisVehicleService, db, 2*time.Minute)
		go syncWorker.Start()
		log.Println("✅ Vehicle Sync Worker started (interval: 2 minutes)")
		
		// Start Cleanup Worker (runs every 5 minutes)
		go func() {
			ticker := time.NewTicker(5 * time.Minute)
			defer ticker.Stop()
			
			for range ticker.C {
				if err := syncWorker.CleanupStaleVehicles(); err != nil {
					log.Printf("⚠️  Cleanup worker error: %v", err)
				}
			}
		}()
		log.Println("✅ Cleanup Worker started (interval: 5 minutes)")
	} else {
		log.Println("⚠️  Redis not available - vehicle state management will use PostgreSQL only")
	}
	
	// Setup graceful shutdown
	defer func() {
		log.Println("Shutting down services...")
		
		// Stop sync worker first
		if syncWorker != nil {
			syncWorker.Stop()
			log.Println("Sync worker stopped")
		}
		
		// Close tracking service
		if err := trackingSvc.Close(); err != nil {
			log.Printf("Warning: tracking service shutdown error: %v", err)
		}
		
		// Close Redis connection last (after all services)
		if redisClient != nil {
			if err := redisClient.Close(); err != nil {
				log.Printf("Warning: Redis close error: %v", err)
			} else {
				log.Println("Redis connection closed")
			}
		}
	}()

	// Start Incident Monitor Service (auto-escalation & SLA monitoring)
	incidentMonitor := &services.IncidentMonitorService{DB: db}
	go incidentMonitor.Start()
	log.Println("Incident Monitor Service started")

	// Initialize Backup Service
	backupDir := os.Getenv("BACKUP_DIR")
	if backupDir == "" {
		backupDir = "./backups" // Default backup directory
	}
	backupService := services.NewBackupService(
		db,
		backupDir,
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
	)
	log.Printf("Backup Service initialized (backup dir: %s)", backupDir)

	// Get AI Service URL from environment
	aiServiceURL := os.Getenv("AI_SERVICE_URL")
	if aiServiceURL == "" {
		aiServiceURL = "http://localhost:8000" // Default to local AI service
	}
	log.Printf("AI Service URL: %s", aiServiceURL)

	// Initialize router with AI service URL, Redis client, and Backup service
	r := router.Setup(db, trackingSvc, redisClient, aiServiceURL, backupService)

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

// newRedisClient creates a Redis client with graceful error handling.
// Returns nil if connection fails, allowing the application to continue
// without Redis caching (degraded mode).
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

	// Test connection with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		log.Printf("⚠️  Warning: Failed to connect to Redis at %s: %v", addr, err)
		log.Println("⚠️  Application will continue without Redis caching (degraded mode)")
		log.Println("⚠️  Features affected: GPS location cache, subscription cache")
		
		// Close the failed client
		_ = client.Close()
		return nil
	}

	log.Printf("✅ Redis connected successfully at %s (DB: %d)", addr, dbIndex)
	return client
}
