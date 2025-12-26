package router

import (
	"database/sql"

	"slog-backend/internal/auth"
	"slog-backend/internal/handlers"
	"slog-backend/internal/middleware"
	"slog-backend/internal/tracking"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func Setup(db *sql.DB, trackingSvc *tracking.Service, aiServiceURL string) *gin.Engine {
	r := gin.Default()

	// Error handler middleware (must be first)
	r.Use(middleware.ErrorHandler())
	
	// Serve static files (uploads)
	r.Static("/uploads", "./uploads")

	// CORS configuration - Allow all origins for development
	config := cors.DefaultConfig()
	config.AllowAllOrigins = true
	config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Authorization"}
	config.AllowCredentials = false // Must be false when AllowAllOrigins is true
	r.Use(cors.New(config))

	// Initialize handlers
	authHandler := &handlers.AuthHandler{DB: db}
	uploadHandler := &handlers.UploadHandler{UploadDir: "./uploads"}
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
	warehouseZoneHandler := &handlers.WarehouseZoneHandler{DB: db}
	notificationHandler := &handlers.NotificationHandler{DB: db}
	settingHandler := &handlers.SettingHandler{DB: db}
	productHandler := &handlers.ProductHandler{DB: db}
	inventoryHandler := &handlers.InventoryHandler{DB: db}
	sosHandler := &handlers.SOSHandler{DB: db}
	routeOptimizationHandler := &handlers.RouteOptimizationHandler{DB: db}
	invoiceOCRHandler := handlers.NewInvoiceOCRHandler(db, aiServiceURL, "./uploads")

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
		protected.PUT("/auth/profile", authHandler.UpdateProfile)
		protected.POST("/auth/change-password", authHandler.ChangePassword)
		
		// Upload
		protected.POST("/upload/image", uploadHandler.UploadImage)

		// Trips
		protected.GET("/trips", tripHandler.GetTrips)
		protected.GET("/trips/:id", tripHandler.GetTrip)
		protected.POST("/trips", auth.RoleMiddleware("admin", "manager"), tripHandler.CreateTrip)
		protected.PUT("/trips/:id", auth.RoleMiddleware("admin", "manager"), tripHandler.UpdateTrip)
		protected.DELETE("/trips/:id", auth.RoleMiddleware("admin", "manager"), tripHandler.DeleteTrip)
		protected.PATCH("/trips/:id/status", tripHandler.UpdateTripStatus)
		protected.POST("/trips/:id/accept", auth.RoleMiddleware("driver"), tripHandler.AcceptTrip)
		protected.POST("/trips/:id/request-rejection", auth.RoleMiddleware("driver"), tripHandler.RequestRejection)
		protected.POST("/trips/:id/approve-rejection", auth.RoleMiddleware("admin", "manager"), tripHandler.ApproveRejection)
		
		// Fuel Tracking (Trip-based)
		protected.POST("/trips/:id/fuel-start", auth.RoleMiddleware("driver"), fuelHandler.StartTripFuel)
		protected.POST("/trips/:id/refuel", auth.RoleMiddleware("driver"), fuelHandler.RefuelDuringTrip)
		protected.POST("/trips/:id/fuel-end", auth.RoleMiddleware("driver"), fuelHandler.EndTripFuel)
		protected.GET("/trips/:id/fuel-summary", fuelHandler.GetTripFuelSummary)
		protected.GET("/trips/:id/fuel-records", fuelHandler.GetTripFuelRecords)
		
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
		
		// GPS Aliases (for GPS Simulator compatibility)
		protected.POST("/trips/:id/locations", gpsHandler.CreateGPSLocation)
		protected.GET("/trips/:id/locations", gpsHandler.GetTripLocations)

		// Tracking WebSockets
		protected.GET("/ws/tracking/driver", trackingHandler.DriverStream)
		protected.GET("/ws/trips/:id/stream", trackingHandler.TripStream)

		// Routes
		protected.GET("/routes", routeHandler.GetRoutes)
		protected.GET("/routes/:id", routeHandler.GetRoute)
		protected.POST("/routes", auth.RoleMiddleware("admin", "manager"), routeHandler.CreateRoute)
		protected.PUT("/routes/:id", auth.RoleMiddleware("admin", "manager"), routeHandler.UpdateRoute)
		protected.DELETE("/routes/:id", auth.RoleMiddleware("admin", "manager"), routeHandler.DeleteRoute)
		
		// Route Optimization (Manager only)
		protected.POST("/routes/optimize", auth.RoleMiddleware("admin", "manager"), routeOptimizationHandler.OptimizeRoute)
		protected.POST("/routes/compare", auth.RoleMiddleware("admin", "manager"), routeOptimizationHandler.CompareRoutes)
		protected.GET("/routes/:id/alternatives", auth.RoleMiddleware("admin", "manager"), routeOptimizationHandler.GetAlternativeRoutes)
		protected.POST("/routes/:id/apply-optimization", auth.RoleMiddleware("admin", "manager"), routeOptimizationHandler.ApplyOptimization)

		// Incidents
		protected.POST("/incidents", incidentHandler.CreateIncident)
		protected.GET("/incidents", incidentHandler.GetIncidents)
		protected.GET("/incidents/:id", incidentHandler.GetIncident)
		protected.PUT("/incidents/:id", auth.RoleMiddleware("admin", "manager"), incidentHandler.UpdateIncident)
		protected.POST("/incidents/:id/resolve", auth.RoleMiddleware("admin", "manager"), incidentHandler.ResolveIncident)
		
		// Incident Enhanced Features
		protected.POST("/incidents/:id/acknowledge", auth.RoleMiddleware("admin", "manager"), incidentHandler.AcknowledgeIncident)
		protected.POST("/incidents/:id/escalate", auth.RoleMiddleware("admin", "manager"), incidentHandler.EscalateIncident)
		
		// Incident Actions (Activity Log)
		protected.GET("/incidents/:id/actions", incidentHandler.GetIncidentActions)
		protected.POST("/incidents/:id/actions", incidentHandler.CreateIncidentAction)
		
		// Incident Resources (Dispatch)
		protected.GET("/incidents/:id/resources", incidentHandler.GetIncidentResources)
		protected.POST("/incidents/:id/resources", auth.RoleMiddleware("admin", "manager"), incidentHandler.DispatchResource)
		protected.PUT("/incidents/:id/resources/:resourceId", auth.RoleMiddleware("admin", "manager"), incidentHandler.UpdateResource)
		
		// Incident Communications
		protected.GET("/incidents/:id/communications", incidentHandler.GetIncidentCommunications)
		protected.POST("/incidents/:id/communications", incidentHandler.LogCommunication)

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
		
		// Driver Statistics (Driver can view their own)
		protected.GET("/drivers/me/statistics", auth.RoleMiddleware("driver"), driverHandler.GetDriverStatistics)

		// Fuel Management (Admin and Manager)
		protected.GET("/fuel/records", fuelHandler.GetFuelRecords)
		protected.POST("/fuel/refuel", auth.RoleMiddleware("admin", "manager"), fuelHandler.CreateRefuel)
		protected.DELETE("/fuel/records/:id", auth.RoleMiddleware("admin", "manager"), fuelHandler.DeleteFuelRecord)
		protected.GET("/fuel/statistics", fuelHandler.GetFuelStatistics)
		protected.GET("/vehicles/:id/fuel-status", fuelHandler.GetVehicleFuelStatus)

		// Invoice OCR (AI-powered invoice extraction)
		protected.POST("/invoices/upload", auth.RoleMiddleware("driver"), invoiceOCRHandler.UploadInvoice)
		protected.GET("/invoices/:id", invoiceOCRHandler.GetInvoice)
		protected.PUT("/invoices/:id/verify", auth.RoleMiddleware("admin", "manager"), invoiceOCRHandler.VerifyInvoice)
		protected.GET("/invoices", invoiceOCRHandler.ListInvoices)

		// Warehouses (Admin and Manager)
		protected.GET("/warehouses", warehouseHandler.GetWarehouses)
		protected.GET("/warehouses/:id", warehouseHandler.GetWarehouse)
		protected.GET("/warehouses/:id/stats", warehouseHandler.GetWarehouseStats)
		protected.POST("/warehouses", auth.RoleMiddleware("admin", "manager"), warehouseHandler.CreateWarehouse)
		protected.PUT("/warehouses/:id", auth.RoleMiddleware("admin", "manager"), warehouseHandler.UpdateWarehouse)
		protected.DELETE("/warehouses/:id", auth.RoleMiddleware("admin", "manager"), warehouseHandler.DeleteWarehouse)

		// Warehouse Zones (Admin and Manager)
		protected.GET("/warehouses/:id/zones", warehouseZoneHandler.GetWarehouseZones)
		protected.GET("/warehouses/:id/zones/available-capacity", warehouseZoneHandler.GetWarehouseAvailableCapacity)
		protected.POST("/warehouses/:id/zones", auth.RoleMiddleware("admin", "manager"), warehouseZoneHandler.CreateWarehouseZone)
		protected.GET("/warehouse-zones/:id", warehouseZoneHandler.GetWarehouseZone)
		protected.GET("/warehouse-zones/:id/stats", warehouseZoneHandler.GetWarehouseZoneStats)
		protected.PUT("/warehouse-zones/:id", auth.RoleMiddleware("admin", "manager"), warehouseZoneHandler.UpdateWarehouseZone)
		protected.DELETE("/warehouse-zones/:id", auth.RoleMiddleware("admin", "manager"), warehouseZoneHandler.DeleteWarehouseZone)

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

		// Emergency SOS
		protected.POST("/sos", auth.RoleMiddleware("driver"), sosHandler.CreateSOS)
		protected.GET("/sos/active", auth.RoleMiddleware("admin", "manager"), sosHandler.GetActiveSOS)
		protected.GET("/sos/history", sosHandler.GetSOSHistory)
		protected.GET("/sos/:id", sosHandler.GetSOSDetail)
		protected.POST("/sos/:id/acknowledge", auth.RoleMiddleware("admin", "manager"), sosHandler.AcknowledgeSOS)
		protected.PUT("/sos/:id/status", auth.RoleMiddleware("admin", "manager"), sosHandler.UpdateSOSStatus)
		protected.GET("/sos/:id/actions", sosHandler.GetSOSActions)
		protected.POST("/sos/:id/actions", sosHandler.AddSOSAction)
		
		// Emergency Contacts (Driver only)
		protected.GET("/emergency-contacts", auth.RoleMiddleware("driver"), sosHandler.GetEmergencyContacts)
		protected.POST("/emergency-contacts", auth.RoleMiddleware("driver"), sosHandler.CreateEmergencyContact)
		protected.DELETE("/emergency-contacts/:id", auth.RoleMiddleware("driver"), sosHandler.DeleteEmergencyContact)

		// Chat System
		chatHandler := &handlers.ChatHandler{DB: db}
		protected.GET("/chat/rooms", chatHandler.GetRooms)
		protected.GET("/chat/rooms/trip/:trip_id", chatHandler.GetOrCreateRoom)
		protected.GET("/chat/rooms/:room_id/messages", chatHandler.GetMessages)
		protected.POST("/chat/rooms/:room_id/messages", chatHandler.SendMessage)
		protected.POST("/chat/messages/read", chatHandler.MarkAsRead)
		protected.DELETE("/chat/messages/:message_id", chatHandler.DeleteMessage)
		
		// Chat Templates
		chatTemplateHandler := &handlers.ChatTemplateHandler{DB: db}
		protected.GET("/chat/templates", chatTemplateHandler.GetTemplates)
		protected.GET("/chat/templates/categories", chatTemplateHandler.GetCategories)
		protected.GET("/chat/templates/:id", chatTemplateHandler.GetTemplate)
		protected.POST("/chat/templates", auth.RoleMiddleware("admin", "manager"), chatTemplateHandler.CreateTemplate)
		protected.PUT("/chat/templates/:id", auth.RoleMiddleware("admin", "manager"), chatTemplateHandler.UpdateTemplate)
		protected.DELETE("/chat/templates/:id", auth.RoleMiddleware("admin", "manager"), chatTemplateHandler.DeleteTemplate)
		protected.POST("/chat/templates/use", chatTemplateHandler.UseTemplate)

		// POD (Proof of Delivery) System
		podHandler := handlers.NewPODHandler(db)
		protected.POST("/pod/loading", podHandler.CreateLoadingPOD)
		protected.POST("/pod/delivery", podHandler.CreateDeliveryPOD)
		protected.GET("/pod/trip/:trip_id", podHandler.GetPODByTrip)
		protected.GET("/pod/:id", podHandler.GetPODByID)
		protected.GET("/pod/:id/pdf", podHandler.DownloadPODPDF)
		protected.GET("/pod", podHandler.ListPODs)

		// Reports System
		reportsHandler := handlers.NewReportsHandler(db)
		protected.GET("/reports/trip/:trip_id", reportsHandler.GenerateTripReport)
		protected.GET("/reports/trip/:trip_id/data", reportsHandler.GetTripReportData)
		protected.GET("/reports", reportsHandler.ListTripReports)
		protected.GET("/reports/download/:filename", reportsHandler.DownloadReport)
		protected.DELETE("/reports/:filename", auth.RoleMiddleware("admin", "manager"), reportsHandler.DeleteReport)
		protected.POST("/reports/batch", auth.RoleMiddleware("admin", "manager"), reportsHandler.GenerateBatchReports)
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	return r
}
