package main

import (
	"log"
	"strings"

	"payment-service/internal/config"
	"payment-service/internal/database"
	"payment-service/internal/gateways"
	"payment-service/internal/handlers"
	"payment-service/internal/services"

	"github.com/gin-gonic/gin"
)

func main() {
	// Load config
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	log.Printf("🚀 Starting %s on port %s", cfg.ServiceName, cfg.Port)

	// Connect to database
	db, err := database.Connect(cfg.GetDSN())
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Initialize gateways
	vnpayGateway := gateways.NewVNPayGateway(
		cfg.VNPayTmnCode,
		cfg.VNPayHashSecret,
		cfg.VNPayURL,
		cfg.VNPayReturnURL,
		cfg.VNPayAPIURL,
	)

	// Initialize services
	paymentService := services.NewPaymentService(db.DB, vnpayGateway)
	balanceService := services.NewBalanceService(db.DB)

	// Initialize handlers
	paymentHandler := handlers.NewPaymentHandler(paymentService, balanceService)

	// Setup router
	router := setupRouter(cfg, paymentHandler)

	// Start server
	log.Printf("✅ Server running on http://localhost:%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

func setupRouter(cfg *config.Config, paymentHandler *handlers.PaymentHandler) *gin.Engine {
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.Default()

	// CORS middleware
	router.Use(func(c *gin.Context) {
		origins := strings.Split(cfg.CORSOrigins, ",")
		origin := c.Request.Header.Get("Origin")
		
		for _, allowedOrigin := range origins {
			if origin == strings.TrimSpace(allowedOrigin) {
				c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
				break
			}
		}

		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// Health check
	router.GET("/health", paymentHandler.Health)

	// API routes
	api := router.Group("/api")
	{
		// Payment routes
		payments := api.Group("/payments")
		{
			payments.POST("/checkout", paymentHandler.Checkout)
			payments.POST("/webhook/vnpay", paymentHandler.VNPayWebhook)
			payments.GET("/:id", paymentHandler.GetPayment)
		}

		// Balance routes
		balances := api.Group("/balances")
		{
			balances.GET("/:company_id", paymentHandler.GetBalance)
			balances.GET("/:company_id/transactions", paymentHandler.GetBalanceTransactions)
		}
	}

	return router
}
