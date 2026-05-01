package router

import (
	"database/sql"
	"log"

	"slog-backend/internal/audit"
	"slog-backend/internal/auth"
	"slog-backend/internal/cache"
	"slog-backend/internal/handlers"
	transferrequest "slog-backend/internal/handlers/transfer_request"
	"slog-backend/internal/middleware"
	"slog-backend/internal/services"
	"slog-backend/internal/tracking"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

func Setup(db *sql.DB, trackingSvc *tracking.Service, redisClient *redis.Client, aiServiceURL string, backupService *services.BackupService) *gin.Engine {
	r := gin.Default()

	// Error handler middleware (must be first)
	r.Use(middleware.ErrorHandler())
	
	// Serve static files (uploads)
	r.Static("/uploads", "./uploads")

	// CORS configuration - Allow credentials for httpOnly cookies
	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000"} // Frontend URL
	config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Authorization"}
	config.AllowCredentials = true // IMPORTANT: Allow cookies
	r.Use(cors.New(config))

	// Initialize services first
	usageService := services.NewUsageService(db)
	
	// Initialize QuotaService with Redis cache
	var quotaService *services.QuotaService
	if redisClient != nil {
		quotaService = services.NewQuotaService(db, redisClient)
	} else {
		quotaService = services.NewQuotaService(db, nil)
	}
	
	// Initialize subscription cache and middleware
	// Reuse existing Redis client from main.go (also used for GPS tracking)
	var subscriptionMiddleware *middleware.SubscriptionMiddleware
	if redisClient != nil {
		subCache := cache.NewSubscriptionCache(redisClient)
		subscriptionMiddleware = middleware.NewSubscriptionMiddleware(db, subCache)
	} else {
		// Fallback to DB-only mode if Redis not available
		subscriptionMiddleware = middleware.NewSubscriptionMiddleware(db, nil)
	}
	
	// Initialize handlers
	authHandler := handlers.NewAuthHandler(db)  // Use constructor with rate limiter
	companyHandler := &handlers.CompanyHandler{DB: db}  // NEW
	uploadHandler := &handlers.UploadHandler{UploadDir: "./uploads"}
	tripHandler := &handlers.TripHandler{DB: db, UsageService: usageService}
	gpsHandler := &handlers.GPSHandler{DB: db}
	trackingHandler := handlers.NewTrackingHandler(trackingSvc)
	incidentHandler := &handlers.IncidentHandler{DB: db}
	routeHandler := &handlers.RouteHandler{DB: db}
	
	// Initialize handlers with services
	userHandler := &handlers.UserHandler{DB: db, UsageService: usageService}
	vehicleHandler := &handlers.VehicleHandler{DB: db, UsageService: usageService}
	driverHandler := &handlers.DriverHandler{DB: db, UsageService: usageService}
	fuelHandler := &handlers.FuelHandler{DB: db}
	warehouseHandler := &handlers.WarehouseHandler{DB: db, UsageService: usageService}
	warehouseZoneHandler := &handlers.WarehouseZoneHandler{DB: db}
	notificationHandler := &handlers.NotificationHandler{DB: db}
	settingHandler := &handlers.SettingHandler{DB: db}
	backupHandler := &handlers.BackupHandler{BackupService: backupService}
	productHandler := &handlers.ProductHandler{DB: db}
	inventoryHandler := &handlers.InventoryHandler{DB: db}
	sosHandler := &handlers.SOSHandler{DB: db}
	routeOptimizationHandler := &handlers.RouteOptimizationHandler{DB: db}
	invoiceOCRHandler := handlers.NewInvoiceOCRHandler(db, aiServiceURL, "./uploads")
	auditLogHandler := &handlers.AuditLogHandler{DB: db}
	
	// Vehicle state handlers (for dispatcher)
	var vehicleStateHandler *handlers.VehicleStateHandler
	var vehicleGPSHandler *handlers.VehicleGPSHandler
	if redisClient != nil {
		redisVehicleService := services.NewRedisVehicleService(redisClient)
		geofenceService := services.NewGeofenceService(nil)
		stateMachine := services.NewVehicleStateMachine(geofenceService)
		
		vehicleStateHandler = handlers.NewVehicleStateHandler(db, redisVehicleService)
		vehicleGPSHandler = handlers.NewVehicleGPSHandler(db, redisVehicleService, geofenceService, stateMachine)
	}
	
	// Billing handlers
	subscriptionPlanHandler := &handlers.SubscriptionPlanHandler{DB: db}
	companySubscriptionHandler := &handlers.CompanySubscriptionHandler{DB: db}
	companyUsageHandler := &handlers.CompanyUsageHandler{DB: db}
	invoiceHandler := &handlers.InvoiceHandler{DB: db}
	subscriptionExtendedHandler := handlers.NewSubscriptionExtendedHandler(db)
	signupHandler := handlers.NewSignupHandler(db)
	
	// Audit service (for automatic logging)
	auditSvc := audit.NewService(db)

	// Public routes
	api := r.Group("/api")
	{
		api.POST("/auth/login", authHandler.Login)
		api.POST("/auth/signup-trial", signupHandler.SignupTrial)
		api.GET("/subscription-plans/public", signupHandler.GetPublicPlans)
	}

	// Protected routes
	protected := api.Group("")
	protected.Use(auth.AuthMiddleware())
	protected.Use(subscriptionMiddleware.SoftLockMiddleware()) // Apply soft lock
	protected.Use(middleware.AuditMiddleware(auditSvc)) // Auto-log important actions
	{
		// Auth
		protected.GET("/auth/profile", authHandler.GetProfile)
		protected.PUT("/auth/profile", authHandler.UpdateProfile)
		protected.POST("/auth/change-password", authHandler.ChangePassword)
		protected.POST("/auth/logout", authHandler.Logout)
		
		// ========================================
		// COMPANY MANAGEMENT (Admin only)
		// ========================================
		protected.GET("/companies", auth.RoleMiddleware("admin"), companyHandler.GetCompanies)
		protected.GET("/companies/:id", auth.RoleMiddleware("admin"), companyHandler.GetCompany)
		protected.POST("/companies", auth.RoleMiddleware("admin"), companyHandler.CreateCompany)
		protected.PUT("/companies/:id", auth.RoleMiddleware("admin"), companyHandler.UpdateCompany)
		protected.DELETE("/companies/:id", auth.RoleMiddleware("admin"), companyHandler.DeleteCompany)
		protected.GET("/companies/:id/stats", auth.RoleMiddleware("admin"), companyHandler.GetCompanyStats)
		
		// Company Admin can get their own company stats
		protected.GET("/company/stats", auth.RoleMiddleware("company_admin"), companyHandler.GetMyCompanyStats)
		
		// Upload
		protected.POST("/upload/image", uploadHandler.UploadImage)

		// ========================================
		// TRIPS (Company Admin + Dispatcher can manage, Driver can execute)
		// ========================================
		protected.GET("/trips", tripHandler.GetTrips)
		protected.GET("/trips/:id", tripHandler.GetTrip)
		// Create/Update/Delete: admin, company_admin, dispatcher
		protected.POST("/trips", 
			auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), 
			middleware.QuotaMiddleware(quotaService, "trips"),
			tripHandler.CreateTripWithQuota(quotaService),
		)
		protected.PUT("/trips/:id", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), tripHandler.UpdateTrip)
		protected.DELETE("/trips/:id", 
			auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), 
			tripHandler.DeleteTripWithQuota(quotaService),
		)
		// Status updates: all roles
		protected.PATCH("/trips/:id/status", tripHandler.UpdateTripStatus)
		// Driver actions
		protected.POST("/trips/:id/accept", auth.RoleMiddleware("driver"), tripHandler.AcceptTrip)
		protected.POST("/trips/:id/request-rejection", auth.RoleMiddleware("driver"), tripHandler.RequestRejection)
		protected.POST("/trips/:id/approve-rejection", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), tripHandler.ApproveRejection)
		
		// Fuel Tracking (Trip-based)
		protected.POST("/trips/:id/fuel-start", auth.RoleMiddleware("driver"), fuelHandler.StartTripFuel)
		protected.POST("/trips/:id/refuel", auth.RoleMiddleware("driver"), fuelHandler.RefuelDuringTrip)
		protected.POST("/trips/:id/fuel-end", auth.RoleMiddleware("driver"), fuelHandler.EndTripFuel)
		protected.GET("/trips/:id/fuel-summary", fuelHandler.GetTripFuelSummary)
		protected.GET("/trips/:id/fuel-records", fuelHandler.GetTripFuelRecords)
		
		// ========================================
		// TRIP CARGO (WMS + TMS Integration)
		// Dispatcher assigns cargo, Warehouse Manager prepares
		// ========================================
		protected.GET("/trips/:id/cargo", handlers.GetTripCargo(db))
		protected.POST("/trips/:id/cargo", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher", "warehouse_manager"), handlers.AddTripCargo(db))
		protected.DELETE("/trips/:id/cargo/:cargoId", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), handlers.RemoveTripCargo(db))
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

		// ========================================
		// ROUTES (Dispatcher manages)
		// ========================================
		protected.GET("/routes", routeHandler.GetRoutes)
		protected.GET("/routes/:id", routeHandler.GetRoute)
		protected.POST("/routes", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), routeHandler.CreateRoute)
		protected.PUT("/routes/:id", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), routeHandler.UpdateRoute)
		protected.DELETE("/routes/:id", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), routeHandler.DeleteRoute)
		
		// Route Optimization (Dispatcher only)
		protected.POST("/routes/optimize", auth.RoleMiddleware("admin", "manager", "dispatcher"), routeOptimizationHandler.OptimizeRoute)
		protected.POST("/routes/compare", auth.RoleMiddleware("admin", "manager", "dispatcher"), routeOptimizationHandler.CompareRoutes)
		protected.GET("/routes/:id/alternatives", auth.RoleMiddleware("admin", "manager", "dispatcher"), routeOptimizationHandler.GetAlternativeRoutes)
		protected.POST("/routes/:id/apply-optimization", auth.RoleMiddleware("admin", "manager", "dispatcher"), routeOptimizationHandler.ApplyOptimization)

		// ========================================
		// INCIDENTS (Dispatcher handles)
		// ========================================
		protected.POST("/incidents", incidentHandler.CreateIncident)
		protected.GET("/incidents", incidentHandler.GetIncidents)
		protected.GET("/incidents/:id", incidentHandler.GetIncident)
		protected.PUT("/incidents/:id", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.UpdateIncident)
		protected.POST("/incidents/:id/resolve", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.ResolveIncident)
		
		// Incident Enhanced Features
		protected.POST("/incidents/:id/acknowledge", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.AcknowledgeIncident)
		protected.POST("/incidents/:id/escalate", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.EscalateIncident)
		
		// Incident Actions (Activity Log)
		protected.GET("/incidents/:id/actions", incidentHandler.GetIncidentActions)
		protected.POST("/incidents/:id/actions", incidentHandler.CreateIncidentAction)
		
		// Incident Resources (Dispatch)
		protected.GET("/incidents/:id/resources", incidentHandler.GetIncidentResources)
		protected.POST("/incidents/:id/resources", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.DispatchResource)
		protected.PUT("/incidents/:id/resources/:resourceId", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), incidentHandler.UpdateResource)
		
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

		// Backups (Admin only)
		protected.POST("/backups", auth.RoleMiddleware("admin"), backupHandler.CreateBackup)
		protected.GET("/backups", auth.RoleMiddleware("admin"), backupHandler.ListBackups)
		protected.GET("/backups/last", auth.RoleMiddleware("admin"), backupHandler.GetLastBackup)
		protected.GET("/backups/stats", auth.RoleMiddleware("admin"), backupHandler.GetBackupStats)
		protected.POST("/backups/:id/restore", auth.RoleMiddleware("admin"), backupHandler.RestoreBackup)
		protected.POST("/backups/cleanup", auth.RoleMiddleware("admin"), backupHandler.CleanupOldBackups)

		// ========================================
		// AUDIT LOGS (Admin only - Read only)
		// ========================================
		protected.GET("/audit-logs", auth.RoleMiddleware("admin"), auditLogHandler.GetAuditLogs)
		protected.GET("/audit-logs/:id", auth.RoleMiddleware("admin"), auditLogHandler.GetAuditLog)
		protected.GET("/audit-logs/stats", auth.RoleMiddleware("admin"), auditLogHandler.GetAuditStats)

		// ========================================
		// BILLING & SUBSCRIPTIONS
		// ========================================
		
		// Subscription Plans (Public can view, Admin can manage)
		protected.GET("/subscription-plans", subscriptionPlanHandler.GetSubscriptionPlans)
		protected.GET("/subscription-plans/:id", subscriptionPlanHandler.GetSubscriptionPlan)
		protected.POST("/subscription-plans", auth.RoleMiddleware("admin"), subscriptionPlanHandler.CreateSubscriptionPlan)
		protected.PUT("/subscription-plans/:id", auth.RoleMiddleware("admin"), subscriptionPlanHandler.UpdateSubscriptionPlan)
		protected.DELETE("/subscription-plans/:id", auth.RoleMiddleware("admin"), subscriptionPlanHandler.DeleteSubscriptionPlan)
		
		// Company Subscriptions (Admin sees all, Company Admin sees own)
		protected.GET("/subscriptions", auth.RoleMiddleware("admin", "company_admin"), companySubscriptionHandler.GetCompanySubscriptions)
		protected.GET("/subscriptions/company/:company_id", auth.RoleMiddleware("admin", "company_admin"), companySubscriptionHandler.GetCurrentSubscription)
		protected.POST("/subscriptions", auth.RoleMiddleware("admin"), companySubscriptionHandler.CreateSubscription)
		protected.POST("/subscriptions/:id/cancel", auth.RoleMiddleware("admin", "company_admin"), companySubscriptionHandler.CancelSubscription)
		protected.POST("/subscriptions/:id/suspend", auth.RoleMiddleware("admin"), companySubscriptionHandler.SuspendSubscription)
		protected.POST("/subscriptions/:id/reactivate", auth.RoleMiddleware("admin"), companySubscriptionHandler.ReactivateSubscription)
		
		// Subscription Extended Features (Upgrade/Downgrade/Status)
		protected.POST("/subscriptions/:id/upgrade", auth.RoleMiddleware("admin", "company_admin"), subscriptionExtendedHandler.UpgradeSubscription)
		protected.POST("/subscriptions/:id/downgrade", auth.RoleMiddleware("admin", "company_admin"), subscriptionExtendedHandler.DowngradeSubscription)
		protected.POST("/subscriptions/:id/change-status", auth.RoleMiddleware("admin"), subscriptionExtendedHandler.ChangeSubscriptionStatus)
		protected.POST("/subscriptions/:id/renew", auth.RoleMiddleware("admin"), subscriptionExtendedHandler.RenewSubscription)
		protected.GET("/subscriptions/:id/history", auth.RoleMiddleware("admin", "company_admin"), subscriptionExtendedHandler.GetSubscriptionHistory)
		protected.GET("/subscriptions/:id/changes", auth.RoleMiddleware("admin", "company_admin"), subscriptionExtendedHandler.GetSubscriptionChanges)
		
		// Payment callback from Payment Service
		protected.POST("/payments/callback", auth.RoleMiddleware("admin", "company_admin"), subscriptionExtendedHandler.PaymentCallback)
		
		// Usage & Quota (Admin and Company Admin)
		protected.GET("/usage/company/:company_id", auth.RoleMiddleware("admin", "company_admin"), companyUsageHandler.GetCompanyUsage)
		protected.GET("/usage/company/:company_id/quota", auth.RoleMiddleware("admin", "company_admin"), companyUsageHandler.GetUsageWithQuota)
		protected.GET("/usage/company/:company_id/check", auth.RoleMiddleware("admin", "company_admin"), companyUsageHandler.CheckQuota)
		
		// Invoices (Admin sees all, Company Admin sees own)
		protected.GET("/invoices", auth.RoleMiddleware("admin", "company_admin"), invoiceHandler.GetInvoices)
		protected.GET("/invoices/:id", auth.RoleMiddleware("admin", "company_admin"), invoiceHandler.GetInvoice)
		protected.POST("/invoices", auth.RoleMiddleware("admin"), invoiceHandler.CreateInvoice)
		protected.POST("/invoices/:id/mark-paid", auth.RoleMiddleware("admin"), invoiceHandler.MarkInvoicePaid)
		
		// Payment Features
		protected.POST("/invoices/:id/pay", auth.RoleMiddleware("company_admin"), subscriptionExtendedHandler.InitiatePayment)
		protected.GET("/payment-providers", subscriptionExtendedHandler.GetPaymentProviders)
		protected.GET("/payment-methods", auth.RoleMiddleware("company_admin"), subscriptionExtendedHandler.GetPaymentMethods)
		protected.POST("/payment-methods", auth.RoleMiddleware("company_admin"), subscriptionExtendedHandler.AddPaymentMethod)
		protected.DELETE("/payment-methods/:id", auth.RoleMiddleware("company_admin"), subscriptionExtendedHandler.DeletePaymentMethod)
		
		// Payment Webhooks (No auth - verified by signature)
		api.POST("/webhooks/vnpay", subscriptionExtendedHandler.VNPayCallback)

		// Users (Admin and Company Admin can manage users)
		protected.GET("/users", userHandler.GetUsers)
		protected.GET("/users/:id", userHandler.GetUser)
		protected.POST("/users", 
			auth.RoleMiddleware("admin", "company_admin"), 
			middleware.QuotaMiddleware(quotaService, "users"),
			userHandler.CreateUserWithQuota(quotaService),
		)
		protected.PUT("/users/:id", auth.RoleMiddleware("admin", "company_admin"), userHandler.UpdateUser)
		protected.DELETE("/users/:id", 
			auth.RoleMiddleware("admin", "company_admin"), 
			userHandler.DeleteUserWithQuota(quotaService),
		)

		// Vehicles (Admin, Company Admin, and Manager)
		protected.GET("/vehicles", vehicleHandler.GetVehicles)
		protected.GET("/vehicles/:id", vehicleHandler.GetVehicle)
		protected.POST("/vehicles", 
			auth.RoleMiddleware("admin", "company_admin", "manager"), 
			middleware.QuotaMiddleware(quotaService, "vehicles"),
			vehicleHandler.CreateVehicleWithQuota(quotaService),
		)
		protected.PUT("/vehicles/:id", auth.RoleMiddleware("admin", "company_admin", "manager"), vehicleHandler.UpdateVehicle)
		protected.DELETE("/vehicles/:id", 
			auth.RoleMiddleware("admin", "company_admin", "manager"), 
			vehicleHandler.DeleteVehicleWithQuota(quotaService),
		)
		protected.GET("/vehicles/:id/drivers", driverHandler.GetVehicleDrivers)
		protected.POST("/vehicles/:id/drivers", auth.RoleMiddleware("admin", "company_admin", "manager"), driverHandler.AssignDriverToVehicle)
		protected.DELETE("/vehicles/:id/drivers/:driver_id", auth.RoleMiddleware("admin", "company_admin", "manager"), driverHandler.UnassignDriverFromVehicle)

		// Vehicle State & GPS (Dispatcher)
		if vehicleStateHandler != nil && vehicleGPSHandler != nil {
			protected.GET("/vehicles/states", vehicleStateHandler.GetAllVehicleStates)
			protected.GET("/vehicles/:id/state", vehicleStateHandler.GetVehicleState)
			protected.GET("/vehicles/statistics", vehicleStateHandler.GetVehicleStatistics)
			protected.GET("/vehicles/nearest", vehicleGPSHandler.GetNearestVehicles)
			protected.POST("/vehicles/gps", vehicleGPSHandler.UpdateGPS)
		} else {
			// Debug: Log if handlers are nil
			log.Println("⚠️  Vehicle state handlers are nil - routes not registered")
			log.Printf("   vehicleStateHandler: %v", vehicleStateHandler)
			log.Printf("   vehicleGPSHandler: %v", vehicleGPSHandler)
		}

		// Drivers (Admin, Company Admin, and Manager)
		protected.GET("/drivers", driverHandler.GetDrivers)
		protected.GET("/drivers/:id", driverHandler.GetDriver)
		protected.POST("/drivers", 
			auth.RoleMiddleware("admin", "company_admin", "manager"), 
			middleware.QuotaMiddleware(quotaService, "drivers"),
			driverHandler.CreateDriverWithQuota(quotaService),
		)
		protected.PUT("/drivers/:id", auth.RoleMiddleware("admin", "company_admin", "manager"), driverHandler.UpdateDriver)
		protected.DELETE("/drivers/:id", 
			auth.RoleMiddleware("admin", "company_admin", "manager"), 
			driverHandler.DeleteDriverWithQuota(quotaService),
		)
		
		// Driver Statistics (Driver can view their own)
		protected.GET("/drivers/me/statistics", auth.RoleMiddleware("driver"), driverHandler.GetDriverStatistics)

		// Fuel Management (Admin, Company Admin, and Manager)
		protected.GET("/fuel/records", fuelHandler.GetFuelRecords)
		protected.POST("/fuel/refuel", auth.RoleMiddleware("admin", "company_admin", "manager", "driver"), fuelHandler.CreateRefuel)
		protected.DELETE("/fuel/records/:id", auth.RoleMiddleware("admin", "company_admin", "manager"), fuelHandler.DeleteFuelRecord)
		protected.GET("/fuel/statistics", fuelHandler.GetFuelStatistics)
		protected.GET("/vehicles/:id/fuel-status", fuelHandler.GetVehicleFuelStatus)

		// Fuel Invoice OCR (AI-powered invoice extraction)
		protected.POST("/fuel-invoices/upload", auth.RoleMiddleware("driver"), invoiceOCRHandler.UploadInvoice)
		protected.GET("/fuel-invoices/:id", invoiceOCRHandler.GetInvoice)
		protected.PUT("/fuel-invoices/:id/verify", auth.RoleMiddleware("admin", "company_admin", "manager"), invoiceOCRHandler.VerifyInvoice)
		protected.GET("/fuel-invoices", invoiceOCRHandler.ListInvoices)

		// ========================================
		// WAREHOUSES (Company Admin creates, Warehouse Manager manages)
		// ========================================
		protected.GET("/warehouses", warehouseHandler.GetWarehouses)
		protected.GET("/warehouses/:id", warehouseHandler.GetWarehouse)
		protected.GET("/warehouses/:id/stats", warehouseHandler.GetWarehouseStats)
		// Only company_admin can create/update/delete warehouses
		// Quota middleware provides soft check, atomic update in handler prevents race condition
		protected.POST("/warehouses", 
			auth.RoleMiddleware("admin", "company_admin"), 
			middleware.QuotaMiddleware(quotaService, "warehouses"), // Soft check
			warehouseHandler.CreateWarehouseWithQuota(quotaService), // Atomic update
		)
		protected.PUT("/warehouses/:id", auth.RoleMiddleware("admin", "company_admin"), warehouseHandler.UpdateWarehouse)
		protected.DELETE("/warehouses/:id", 
			auth.RoleMiddleware("admin", "company_admin"), 
			warehouseHandler.DeleteWarehouseWithQuota(quotaService), // Atomic decrement
		)

		// ========================================
		// WAREHOUSE ZONES (Warehouse Manager manages)
		// ========================================
		protected.GET("/warehouses/:id/zones", warehouseZoneHandler.GetWarehouseZones)
		protected.GET("/warehouses/:id/zones/available-capacity", warehouseZoneHandler.GetWarehouseAvailableCapacity)
		protected.POST("/warehouses/:id/zones", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), warehouseZoneHandler.CreateWarehouseZone)
		protected.GET("/warehouse-zones/:id", warehouseZoneHandler.GetWarehouseZone)
		protected.GET("/warehouse-zones/:id/stats", warehouseZoneHandler.GetWarehouseZoneStats)
		protected.PUT("/warehouse-zones/:id", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), warehouseZoneHandler.UpdateWarehouseZone)
		protected.DELETE("/warehouse-zones/:id", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), warehouseZoneHandler.DeleteWarehouseZone)

		// Products (Admin and Manager)
		protected.GET("/products", productHandler.GetProducts)
		protected.GET("/products/categories", productHandler.GetProductCategories)
		protected.GET("/products/:id", productHandler.GetProduct)
		protected.POST("/products", auth.RoleMiddleware("admin", "company_admin", "warehouse_manager"), productHandler.CreateProduct)
		protected.PUT("/products/:id", auth.RoleMiddleware("admin", "company_admin", "warehouse_manager"), productHandler.UpdateProduct)
		protected.DELETE("/products/:id", auth.RoleMiddleware("admin"), productHandler.DeleteProduct)

		// ========================================
		// INVENTORY (Warehouse Manager manages)
		// ========================================
		protected.GET("/warehouses/:id/inventory", inventoryHandler.GetInventoryByWarehouse)
		protected.POST("/warehouses/:id/inventory", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), inventoryHandler.AddInventoryItem)
		protected.POST("/warehouses/:id/inventory/adjust", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), inventoryHandler.AdjustStock)
		protected.POST("/warehouses/:id/inventory/count", auth.RoleMiddleware("admin", "manager", "warehouse_manager"), inventoryHandler.CycleCount)
		protected.GET("/inventory/movements", inventoryHandler.GetStockMovements)
		protected.GET("/inventory/low-stock", inventoryHandler.GetLowStockItems)
		
		// Alias route for backward compatibility (inventory-items -> warehouses/:id/inventory)
		protected.GET("/inventory-items", inventoryHandler.GetInventoryByWarehouse)

		// ========================================
		// TRANSFER REQUESTS (W2W Logistics - Pull Model)
		// Warehouse Manager creates, Admin/Dispatcher approves
		// ========================================
		// TRANSFER REQUEST MANAGEMENT
		// ========================================
		transferRequestHandler := transferrequest.NewHandler(db)
		
		// Transfer Request CRUD
		protected.GET("/transfer-requests", transferRequestHandler.GetTransferRequests)
		protected.GET("/transfer-requests/:id", transferRequestHandler.GetTransferRequest)
		protected.POST("/transfer-requests", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher", "warehouse_manager"), 
			transferRequestHandler.CreateTransferRequest,
		)
		
		// ========================================
		// PRODUCTION-READY WORKFLOW
		// ========================================
		
		// Step 1: Business Approval (Admin only)
		protected.POST("/transfer-requests/:id/approve-business", 
			auth.RoleMiddleware("company_admin"), 
			transferRequestHandler.ApproveBusinessOnly,
		)
		
		// ⭐ Step 1.5: Allocate Inventory (Admin only) - NEW
		protected.POST("/transfer-requests/:id/allocate", 
			auth.RoleMiddleware("company_admin", "dispatcher"), 
			transferRequestHandler.AllocateInventoryV2,
		)
		protected.GET("/transfer-requests/:id/allocations", 
			auth.RoleMiddleware("company_admin", "dispatcher", "warehouse_manager"), 
			transferRequestHandler.GetAllocationsV2,
		)
		// TODO: Implement CancelAllocation method
		// protected.POST("/allocations/:id/cancel", 
		// 	auth.RoleMiddleware("company_admin"), 
		// 	transferRequestHandler.CancelAllocation,
		// )
		
		// ⭐ Phase 1.5: Optimized Allocation APIs (UX + Multi-Trip)
		protected.POST("/transfer-requests/:id/allocate-v2", 
			auth.RoleMiddleware("company_admin", "dispatcher"), 
			transferRequestHandler.AllocateInventoryV2,
		)
		protected.GET("/transfer-requests/:id/allocations-v2", 
			auth.RoleMiddleware("company_admin", "dispatcher", "warehouse_manager"), 
			transferRequestHandler.GetAllocationsV2,
		)
		protected.POST("/transfer-requests/allocations/:allocation_id/create-trip", 
			auth.RoleMiddleware("company_admin", "dispatcher"), 
			transferRequestHandler.CreateTripFromAllocation,
		)
		
		// Step 2: Source Assignment (Dispatcher only)
		protected.POST("/transfer-requests/:id/assign-source", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher"), 
			transferRequestHandler.AssignSourceWarehouse,
		)
		
		// Step 3: Picking Workflow (Warehouse Manager at source)
		protected.POST("/transfer-requests/:id/start-pick", 
			auth.RoleMiddleware("warehouse_manager", "warehouse_staff"), 
			transferRequestHandler.StartPick,
		)
		protected.POST("/transfer-requests/:id/confirm-ready", 
			auth.RoleMiddleware("warehouse_manager", "warehouse_staff"), 
			transferRequestHandler.ConfirmReady,
		)
		protected.POST("/transfer-requests/:id/reject-outbound", 
			auth.RoleMiddleware("warehouse_manager", "warehouse_staff"), 
			transferRequestHandler.RejectOutbound,
		)
		
		// Step 4: Trip Creation (Dispatcher only, after ready)
		protected.POST("/transfer-requests/:id/create-trip", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher"), 
			transferRequestHandler.CreateTripFromRequest,
		)
		
		// ========================================
		// LEGACY ENDPOINTS (Deprecated but kept for compatibility)
		// ========================================
		protected.POST("/transfer-requests/:id/approve", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher"), 
			transferRequestHandler.ApproveTransferRequest,
		)
		protected.POST("/transfer-requests/:id/reject", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher"), 
			transferRequestHandler.RejectTransferRequest,
		)
		
		// ========================================
		// OTHER OPERATIONS
		// ========================================
		protected.POST("/transfer-requests/:id/cancel", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher", "warehouse_manager"), 
			transferRequestHandler.CancelTransferRequest,
		)
		protected.GET("/transfer-requests/stats", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher", "warehouse_manager"), 
			transferRequestHandler.GetTransferRequestStats,
		)
		
		// ========================================
		// TRIP OUTBOUND MANAGEMENT
		// Warehouse Manager confirms outbound, Admin can rollback
		// ========================================
		protected.POST("/trips/:id/outbound-confirm", 
			auth.RoleMiddleware("admin", "company_admin", "warehouse_manager"), 
			tripHandler.OutboundConfirmation,
		)
		protected.POST("/trips/:id/rollback-outbound", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher"), 
			tripHandler.RollbackOutbound,
		)
		protected.GET("/trips/pending-outbound", 
			auth.RoleMiddleware("admin", "company_admin", "dispatcher", "warehouse_manager"), 
			tripHandler.GetPendingOutboundTrips,
		)
		
		// ========================================
		// QUARANTINE MANAGEMENT
		// Track damaged/lost items for investigation
		// ========================================
		quarantineHandler := handlers.NewQuarantineHandler(db)
		
		protected.GET("/quarantine-items", quarantineHandler.GetQuarantineItems)
		protected.GET("/quarantine-items/stats", quarantineHandler.GetQuarantineStats)
		protected.GET("/quarantine-items/:id", quarantineHandler.GetQuarantineItem)
		protected.POST("/quarantine-items", 
			auth.RoleMiddleware("admin", "company_admin", "warehouse_manager"), 
			quarantineHandler.CreateQuarantineItem,
		)
		protected.PUT("/quarantine-items/:id", 
			auth.RoleMiddleware("admin", "company_admin", "warehouse_manager"), 
			quarantineHandler.UpdateQuarantineItem,
		)
		protected.POST("/quarantine-items/:id/approve", 
			auth.RoleMiddleware("admin", "company_admin"), 
			quarantineHandler.ApproveQuarantine,
		)

		// ========================================
		// EMERGENCY SOS (Dispatcher handles)
		// ========================================
		protected.POST("/sos", auth.RoleMiddleware("driver"), sosHandler.CreateSOS)
		protected.GET("/sos/active", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), sosHandler.GetActiveSOS)
		protected.GET("/sos/history", sosHandler.GetSOSHistory)
		protected.GET("/sos/:id", sosHandler.GetSOSDetail)
		protected.POST("/sos/:id/acknowledge", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), sosHandler.AcknowledgeSOS)
		protected.PUT("/sos/:id/status", auth.RoleMiddleware("admin", "manager", "company_admin", "dispatcher"), sosHandler.UpdateSOSStatus)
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
		protected.POST("/chat/templates", auth.RoleMiddleware("admin", "company_admin", "manager"), chatTemplateHandler.CreateTemplate)
		protected.PUT("/chat/templates/:id", auth.RoleMiddleware("admin", "company_admin", "manager"), chatTemplateHandler.UpdateTemplate)
		protected.DELETE("/chat/templates/:id", auth.RoleMiddleware("admin", "company_admin", "manager"), chatTemplateHandler.DeleteTemplate)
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
		protected.DELETE("/reports/:filename", auth.RoleMiddleware("admin", "company_admin", "manager"), reportsHandler.DeleteReport)
		protected.POST("/reports/batch", auth.RoleMiddleware("admin", "company_admin", "manager"), reportsHandler.GenerateBatchReports)
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	return r
}
