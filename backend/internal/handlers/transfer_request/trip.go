package transfer_request

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/handlers"
	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CreateTripFromRequest creates a smart trip from transfer request
// Auto-fills origin, destination, and cargo from TR
// Uses TripHandler for unified validation and creation
// @Summary Create trip from transfer request
// @Description Creates a trip with cargo from an approved transfer request (auto-fill from TR)
// @Tags Transfer Requests
// @Accept json
// @Produce json
// @Param id path string true "Transfer Request ID"
// @Param request body models.CreateTripFromRequestData true "Trip Data"
// @Success 200 {object} map[string]interface{}
// @Router /api/transfer-requests/{id}/create-trip [post]
func (h *Handler) CreateTripFromRequest(c *gin.Context) {
	requestID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request ID"})
		return
	}

	var req models.CreateTripFromRequestData
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body", "details": err.Error()})
		return
	}

	userID := c.MustGet("user_id").(uuid.UUID)
	companyID := c.MustGet("userCompanyID").(uuid.UUID)

	fmt.Printf("📦 [CREATE TRIP FROM TR] RequestID: %s, UserID: %s\n", requestID, userID)

	// Get TR details
	tr, err := h.getTransferRequestByID(requestID)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Transfer request not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch transfer request"})
		return
	}

	// Verify TR belongs to company
	if tr.CompanyID != companyID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Transfer request does not belong to your company"})
		return
	}

	// Check TR status - must be approved or allocated
	if tr.Status != models.TransferStatusApproved && 
	   tr.Status != models.TransferStatusAllocated && 
	   tr.Status != models.TransferStatusPartialAllocated {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Cannot create trip for request with status: %s", tr.Status),
			"hint":  "Request must be approved or allocated first",
		})
		return
	}

	// Check if from_warehouse is assigned
	if tr.FromWarehouseID == nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Source warehouse not assigned yet",
			"hint":  "Admin/Dispatcher must assign source warehouse first",
		})
		return
	}

	fmt.Printf("✅ [CREATE TRIP FROM TR] TR validated: %s, from=%s, to=%s\n", 
		tr.RequestNumber, *tr.FromWarehouseID, tr.ToWarehouseID)

	// Auto-fill cargo from TR items (use approved_quantity)
	cargoItems := []models.CargoItem{}
	for _, item := range tr.Items {
		quantity := item.RequestedQuantity
		if item.ApprovedQuantity != nil {
			quantity = *item.ApprovedQuantity
		}

		cargoItems = append(cargoItems, models.CargoItem{
			ProductID: item.ProductID,
			Quantity:  quantity,
		})

		fmt.Printf("  📦 Cargo: product=%s, qty=%.2f\n", item.ProductID, quantity)
	}

	// Parse scheduled times (Vietnam timezone)
	var scheduledStart, scheduledEnd time.Time
	if req.ScheduledPickup != nil {
		scheduledStart = *req.ScheduledPickup
	} else {
		scheduledStart = time.Now().Add(1 * time.Hour)
	}

	if req.ScheduledDelivery != nil {
		scheduledEnd = *req.ScheduledDelivery
	} else {
		scheduledEnd = scheduledStart.Add(24 * time.Hour)
	}

	// Build trip request (auto-fill from TR)
	tripReq := models.CreateTripRequest{
		OriginWarehouseID:      *tr.FromWarehouseID,  // ← Auto-fill from TR
		DestinationWarehouseID: tr.ToWarehouseID,     // ← Auto-fill from TR
		VehicleID:              req.VehicleID,        // ← User input
		DriverID:               req.DriverID,         // ← User input
		ScheduledStartTime:     scheduledStart.Format("2006-01-02T15:04"), // ← User input
		ScheduledEndTime:       scheduledEnd.Format("2006-01-02T15:04"),   // ← User input
		CargoItems:             cargoItems,           // ← Auto-fill from TR items
		Notes:                  req.Notes,
		// TransferRequestID will be set after trip creation
	}

	fmt.Printf("🚚 [CREATE TRIP FROM TR] Calling TripHandler with auto-filled data\n")

	// Call TripHandler for unified validation and creation
	tripHandler := &handlers.TripHandler{DB: h.db}
	trip, err := tripHandler.CreateTripInternal(tripReq, companyID, scheduledStart, scheduledEnd)
	if err != nil {
		fmt.Printf("❌ [CREATE TRIP FROM TR] Trip creation failed: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("✅ [CREATE TRIP FROM TR] Trip created: %s (ID: %s)\n", trip.TripCode, trip.ID)

	// Link trip to TR and update TR status
	_, err = h.db.Exec(`
		UPDATE transfer_requests
		SET trip_id = $1,
		    status = $2,
		    updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`, trip.ID, models.TransferStatusFulfilling, requestID)

	if err != nil {
		fmt.Printf("⚠️ [CREATE TRIP FROM TR] Failed to link trip to TR: %v\n", err)
		// Don't fail - trip is already created
	}

	// Update trip with TR link
	_, err = h.db.Exec(`
		UPDATE trips
		SET transfer_request_id = $1
		WHERE id = $2
	`, requestID, trip.ID)

	if err != nil {
		fmt.Printf("⚠️ [CREATE TRIP FROM TR] Failed to link TR to trip: %v\n", err)
	}

	// Emit event
	eventsHandler := handlers.NewEventsHandler(h.db)
	eventsHandler.EmitEvent(requestID, models.EventTypeTripCreated, handlers.CreateEventData(map[string]interface{}{
		"trip_id":    trip.ID.String(),
		"trip_code":  trip.TripCode,
		"driver_id":  req.DriverID.String(),
		"vehicle_id": req.VehicleID.String(),
	}), &userID)

	fmt.Printf("🎉 [CREATE TRIP FROM TR] SUCCESS! Trip %s created for TR %s\n", trip.TripCode, tr.RequestNumber)

	c.JSON(http.StatusCreated, gin.H{
		"message":  "Trip created successfully from transfer request",
		"trip_id":  trip.ID,
		"trip_code": trip.TripCode,
		"request":  tr,
	})
}
