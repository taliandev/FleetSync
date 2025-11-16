package router

import (
	"database/sql"

	"slog-backend/internal/auth"
	"slog-backend/internal/handlers"
	"slog-backend/internal/tracking"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func Setup(db *sql.DB, trackingSvc *tracking.Service) *gin.Engine {
	r := gin.Default()

	// CORS configuration
	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000", "http://localhost:19006"}
	config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Authorization"}
	config.AllowCredentials = true
	r.Use(cors.New(config))

	// Initialize handlers
	authHandler := &handlers.AuthHandler{DB: db}
	tripHandler := &handlers.TripHandler{DB: db}
	gpsHandler := &handlers.GPSHandler{DB: db}
	trackingHandler := handlers.NewTrackingHandler(trackingSvc)
	incidentHandler := &handlers.IncidentHandler{DB: db}
	userHandler := &handlers.UserHandler{DB: db}
	vehicleHandler := &handlers.VehicleHandler{DB: db}
	warehouseHandler := &handlers.WarehouseHandler{DB: db}
	notificationHandler := &handlers.NotificationHandler{DB: db}

	// Public routes
	api := r.Group("/api")
	{
		api.POST("/auth/login", authHandler.Login)
	}

	// Protected routes
	protected := api.Group("")
	protected.Use(auth.AuthMiddleware())
	{
		// Auth
		protected.GET("/auth/profile", authHandler.GetProfile)

		// Trips
		protected.GET("/trips", tripHandler.GetTrips)
		protected.GET("/trips/:id", tripHandler.GetTrip)
		protected.POST("/trips", tripHandler.CreateTrip) // Manager/Admin only
		protected.PATCH("/trips/:id/status", tripHandler.UpdateTripStatus)

		// GPS
		protected.POST("/gps/locations", gpsHandler.CreateGPSLocation)
		protected.GET("/gps/trips/:trip_id/locations", gpsHandler.GetTripLocations)
		protected.GET("/trips/:id/last-location", trackingHandler.GetLastLocation)

		// Tracking WebSockets
		protected.GET("/ws/tracking/driver", trackingHandler.DriverStream)
		protected.GET("/ws/trips/:id/stream", trackingHandler.TripStream)

		// Incidents
		protected.POST("/incidents", incidentHandler.CreateIncident)
		protected.GET("/incidents", incidentHandler.GetIncidents)

		// Notifications
		protected.GET("/notifications", notificationHandler.GetNotifications)
		protected.PATCH("/notifications/:id/read", notificationHandler.MarkAsRead)
		protected.POST("/notifications/read-all", notificationHandler.MarkAllAsRead)

		// Users (Admin only)
		protected.GET("/users", userHandler.GetUsers)
		protected.GET("/users/:id", userHandler.GetUser)
		protected.POST("/users", auth.RoleMiddleware("admin"), userHandler.CreateUser)
		protected.PUT("/users/:id", auth.RoleMiddleware("admin"), userHandler.UpdateUser)
		protected.DELETE("/users/:id", auth.RoleMiddleware("admin"), userHandler.DeleteUser)

		// Vehicles (Admin only)
		protected.GET("/vehicles", vehicleHandler.GetVehicles)
		protected.GET("/vehicles/:id", vehicleHandler.GetVehicle)
		protected.POST("/vehicles", auth.RoleMiddleware("admin"), vehicleHandler.CreateVehicle)
		protected.PUT("/vehicles/:id", auth.RoleMiddleware("admin"), vehicleHandler.UpdateVehicle)
		protected.DELETE("/vehicles/:id", auth.RoleMiddleware("admin"), vehicleHandler.DeleteVehicle)

		// Warehouses (Admin only)
		protected.GET("/warehouses", warehouseHandler.GetWarehouses)
		protected.GET("/warehouses/:id", warehouseHandler.GetWarehouse)
		protected.POST("/warehouses", auth.RoleMiddleware("admin"), warehouseHandler.CreateWarehouse)
		protected.PUT("/warehouses/:id", auth.RoleMiddleware("admin"), warehouseHandler.UpdateWarehouse)
		protected.DELETE("/warehouses/:id", auth.RoleMiddleware("admin"), warehouseHandler.DeleteWarehouse)
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	return r
}
