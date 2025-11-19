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
	routeHandler := &handlers.RouteHandler{DB: db}
	userHandler := &handlers.UserHandler{DB: db}
	vehicleHandler := &handlers.VehicleHandler{DB: db}
	driverHandler := &handlers.DriverHandler{DB: db}
	fuelHandler := &handlers.FuelHandler{DB: db}
	warehouseHandler := &handlers.WarehouseHandler{DB: db}
	notificationHandler := &handlers.NotificationHandler{DB: db}
	settingHandler := &handlers.SettingHandler{DB: db}
	productHandler := &handlers.ProductHandler{DB: db}
	inventoryHandler := &handlers.InventoryHandler{DB: db}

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
		protected.POST("/trips", auth.RoleMiddleware("admin", "manager"), tripHandler.CreateTrip)
		protected.PUT("/trips/:id", auth.RoleMiddleware("admin", "manager"), tripHandler.UpdateTrip)
		protected.DELETE("/trips/:id", auth.RoleMiddleware("admin", "manager"), tripHandler.DeleteTrip)
		protected.PATCH("/trips/:id/status", tripHandler.UpdateTripStatus)
		
		// Trip Cargo (WMS + TMS Integration)
		protected.GET("/trips/:id/cargo", handlers.GetTripCargo(db))
		protected.POST("/trips/:id/cargo", auth.RoleMiddleware("admin", "manager"), handlers.AddTripCargo(db))
		protected.DELETE("/trips/:id/cargo/:cargoId", auth.RoleMiddleware("admin", "manager"), handlers.RemoveTripCargo(db))
		protected.PATCH("/trips/:id/cargo/:cargoId/status", handlers.UpdateTripCargoStatus(db))
		protected.GET("/trips/:id/load-summary", handlers.GetTripLoadSummary(db))

		// GPS
		protected.POST("/gps/locations", gpsHandler.CreateGPSLocation)
		protected.GET("/gps/trips/:trip_id/locations", gpsHandler.GetTripLocations)
		protected.GET("/trips/:id/last-location", trackingHandler.GetLastLocation)

		// Tracking WebSockets
		protected.GET("/ws/tracking/driver", trackingHandler.DriverStream)
		protected.GET("/ws/trips/:id/stream", trackingHandler.TripStream)

		// Routes
		protected.GET("/routes", routeHandler.GetRoutes)
		protected.GET("/routes/:id", routeHandler.GetRoute)
		protected.POST("/routes", auth.RoleMiddleware("admin", "manager"), routeHandler.CreateRoute)
		protected.PUT("/routes/:id", auth.RoleMiddleware("admin", "manager"), routeHandler.UpdateRoute)
		protected.DELETE("/routes/:id", auth.RoleMiddleware("admin", "manager"), routeHandler.DeleteRoute)

		// Incidents
		protected.POST("/incidents", incidentHandler.CreateIncident)
		protected.GET("/incidents", incidentHandler.GetIncidents)
		protected.GET("/incidents/:id", incidentHandler.GetIncident)
		protected.PUT("/incidents/:id", auth.RoleMiddleware("admin", "manager"), incidentHandler.UpdateIncident)
		protected.POST("/incidents/:id/resolve", auth.RoleMiddleware("admin", "manager"), incidentHandler.ResolveIncident)

		// Notifications
		protected.GET("/notifications", notificationHandler.GetNotifications)
		protected.PATCH("/notifications/:id/read", notificationHandler.MarkAsRead)
		protected.POST("/notifications/read-all", notificationHandler.MarkAllAsRead)

		// Settings (Admin only)
		protected.GET("/settings", auth.RoleMiddleware("admin"), settingHandler.GetSettings)
		protected.GET("/settings/:key", auth.RoleMiddleware("admin"), settingHandler.GetSettingByKey)
		protected.PUT("/settings/:key", auth.RoleMiddleware("admin"), settingHandler.UpdateSetting)
		protected.PUT("/settings", auth.RoleMiddleware("admin"), settingHandler.UpdateSettings)
		protected.POST("/settings/reset", auth.RoleMiddleware("admin"), settingHandler.ResetSettings)

		// Users (Admin only)
		protected.GET("/users", userHandler.GetUsers)
		protected.GET("/users/:id", userHandler.GetUser)
		protected.POST("/users", auth.RoleMiddleware("admin"), userHandler.CreateUser)
		protected.PUT("/users/:id", auth.RoleMiddleware("admin"), userHandler.UpdateUser)
		protected.DELETE("/users/:id", auth.RoleMiddleware("admin"), userHandler.DeleteUser)

		// Vehicles (Admin and Manager)
		protected.GET("/vehicles", vehicleHandler.GetVehicles)
		protected.GET("/vehicles/:id", vehicleHandler.GetVehicle)
		protected.POST("/vehicles", auth.RoleMiddleware("admin", "manager"), vehicleHandler.CreateVehicle)
		protected.PUT("/vehicles/:id", auth.RoleMiddleware("admin", "manager"), vehicleHandler.UpdateVehicle)
		protected.DELETE("/vehicles/:id", auth.RoleMiddleware("admin", "manager"), vehicleHandler.DeleteVehicle)
		protected.GET("/vehicles/:id/drivers", driverHandler.GetVehicleDrivers)
		protected.POST("/vehicles/:id/drivers", auth.RoleMiddleware("admin", "manager"), driverHandler.AssignDriverToVehicle)
		protected.DELETE("/vehicles/:id/drivers/:driver_id", auth.RoleMiddleware("admin", "manager"), driverHandler.UnassignDriverFromVehicle)

		// Drivers (Admin and Manager)
		protected.GET("/drivers", driverHandler.GetDrivers)
		protected.GET("/drivers/:id", driverHandler.GetDriver)
		protected.POST("/drivers", auth.RoleMiddleware("admin", "manager"), driverHandler.CreateDriver)
		protected.PUT("/drivers/:id", auth.RoleMiddleware("admin", "manager"), driverHandler.UpdateDriver)
		protected.DELETE("/drivers/:id", auth.RoleMiddleware("admin", "manager"), driverHandler.DeleteDriver)

		// Fuel Management (Admin and Manager)
		protected.GET("/fuel/records", fuelHandler.GetFuelRecords)
		protected.POST("/fuel/refuel", auth.RoleMiddleware("admin", "manager"), fuelHandler.CreateRefuel)
		protected.DELETE("/fuel/records/:id", auth.RoleMiddleware("admin", "manager"), fuelHandler.DeleteFuelRecord)
		protected.GET("/fuel/statistics", fuelHandler.GetFuelStatistics)
		protected.GET("/vehicles/:id/fuel-status", fuelHandler.GetVehicleFuelStatus)

		// Warehouses (Admin and Manager)
		protected.GET("/warehouses", warehouseHandler.GetWarehouses)
		protected.GET("/warehouses/:id", warehouseHandler.GetWarehouse)
		protected.POST("/warehouses", auth.RoleMiddleware("admin", "manager"), warehouseHandler.CreateWarehouse)
		protected.PUT("/warehouses/:id", auth.RoleMiddleware("admin", "manager"), warehouseHandler.UpdateWarehouse)
		protected.DELETE("/warehouses/:id", auth.RoleMiddleware("admin", "manager"), warehouseHandler.DeleteWarehouse)

		// Products (Admin and Manager)
		protected.GET("/products", productHandler.GetProducts)
		protected.GET("/products/categories", productHandler.GetProductCategories)
		protected.GET("/products/:id", productHandler.GetProduct)
		protected.POST("/products", auth.RoleMiddleware("admin", "manager"), productHandler.CreateProduct)
		protected.PUT("/products/:id", auth.RoleMiddleware("admin", "manager"), productHandler.UpdateProduct)
		protected.DELETE("/products/:id", auth.RoleMiddleware("admin"), productHandler.DeleteProduct)

		// Inventory (Admin and Manager)
		protected.GET("/warehouses/:id/inventory", inventoryHandler.GetInventoryByWarehouse)
		protected.POST("/warehouses/:id/inventory", auth.RoleMiddleware("admin", "manager"), inventoryHandler.AddInventoryItem)
		protected.POST("/warehouses/:id/inventory/adjust", auth.RoleMiddleware("admin", "manager"), inventoryHandler.AdjustStock)
		protected.POST("/warehouses/:id/inventory/count", auth.RoleMiddleware("admin", "manager"), inventoryHandler.CycleCount)
		protected.GET("/inventory/movements", inventoryHandler.GetStockMovements)
		protected.GET("/inventory/low-stock", inventoryHandler.GetLowStockItems)
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	return r
}
