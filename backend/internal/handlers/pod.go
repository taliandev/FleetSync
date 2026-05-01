package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"slog-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

type PODHandler struct {
	db *sql.DB
}

func NewPODHandler(db *sql.DB) *PODHandler {
	return &PODHandler{db: db}
}

// Helper function
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// CreateLoadingPOD - Record loading evidence at warehouse
func (h *PODHandler) CreateLoadingPOD(c *gin.Context) {
	var req models.CreateLoadingPODRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid request body: " + err.Error(),
		})
		return
	}

	// Manual validation for required fields
	if req.SenderSignature == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "sender_signature is required"})
		return
	}
	if req.DriverIDPhoto == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "driver_id_photo is required"})
		return
	}
	if req.DriverSignature == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "driver_signature is required"})
		return
	}

	// Parse trip_id from string to UUID
	tripID, err := uuid.Parse(req.TripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip_id format"})
		return
	}

	// Get user_id from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}

	userUUID, ok := userID.(uuid.UUID)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID type"})
		return
	}

	// Get driver record ID from user_id
	var driverID uuid.UUID
	err = h.db.QueryRow(`SELECT id FROM drivers WHERE user_id = $1`, userUUID).Scan(&driverID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Driver record not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get driver record"})
		return
	}

	// Start transaction
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Create or update POD record
	var podID uuid.UUID
	err = tx.QueryRow(`
		INSERT INTO proof_of_delivery (
			trip_id, driver_id, loading_photos, loading_timestamp,
			loading_location_lat, loading_location_lng, loading_notes,
			sender_name, sender_position, sender_id_photo, sender_signature,
			driver_id_photo, driver_signature
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		ON CONFLICT (trip_id) DO UPDATE SET
			loading_photos = EXCLUDED.loading_photos,
			loading_timestamp = EXCLUDED.loading_timestamp,
			loading_location_lat = EXCLUDED.loading_location_lat,
			loading_location_lng = EXCLUDED.loading_location_lng,
			loading_notes = EXCLUDED.loading_notes,
			sender_name = EXCLUDED.sender_name,
			sender_position = EXCLUDED.sender_position,
			sender_id_photo = EXCLUDED.sender_id_photo,
			sender_signature = EXCLUDED.sender_signature,
			driver_id_photo = EXCLUDED.driver_id_photo,
			driver_signature = EXCLUDED.driver_signature,
			updated_at = CURRENT_TIMESTAMP
		RETURNING id
	`, tripID, driverID, pq.Array(req.LoadingPhotos), time.Now(),
		req.LocationLat, req.LocationLng, req.LoadingNotes,
		req.SenderName, req.SenderPosition, req.SenderIDPhoto, req.SenderSignature,
		req.DriverIDPhoto, req.DriverSignature).Scan(&podID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create loading POD"})
		return
	}

	// Save scanned barcodes
	for _, barcode := range req.ScannedBarcodes {
		tx.Exec(`
			INSERT INTO pod_cargo_verification (
				pod_id, barcode, scan_type, scanned_at,
				scanned_location_lat, scanned_location_lng
			) VALUES ($1, $2, 'loading', $3, $4, $5)
		`, podID, barcode, time.Now(), req.LocationLat, req.LocationLng)
	}

	// ===== WMS INTEGRATION: Reduce inventory when loading cargo =====
	fmt.Printf("[CreateLoadingPOD] Starting WMS integration for trip: %s\n", tripID)
	
	// Get trip cargo and origin warehouse
	cargoRows, err := tx.Query(`
		SELECT tc.product_id, tc.quantity, t.origin_warehouse_id
		FROM trip_cargo tc
		INNER JOIN trips t ON tc.trip_id = t.id
		WHERE tc.trip_id = $1 AND tc.status IN ('planned', 'loaded')
	`, tripID)
	if err != nil {
		fmt.Printf("[CreateLoadingPOD] ERROR: Failed to query cargo: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to query cargo"})
		return
	}
	defer cargoRows.Close()

	cargoCount := 0
	for cargoRows.Next() {
		var productID, originWarehouseID uuid.UUID
		var quantity float64

		if err := cargoRows.Scan(&productID, &quantity, &originWarehouseID); err != nil {
			fmt.Printf("[CreateLoadingPOD] ERROR: Failed to scan cargo: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan cargo"})
			return
		}

		cargoCount++
		fmt.Printf("[CreateLoadingPOD] Processing cargo %d: product=%s, qty=%.0f\n", cargoCount, productID, quantity)

		// 1. Reduce actual stock from origin warehouse (trừ quantity thực sự)
		result, err := tx.Exec(`
			UPDATE inventory_items
			SET quantity = quantity - $1,
			    reserved_quantity = GREATEST(0, reserved_quantity - $1),
			    updated_at = CURRENT_TIMESTAMP
			WHERE warehouse_id = $2 AND product_id = $3
		`, int(quantity), originWarehouseID, productID)
		if err != nil {
			fmt.Printf("[CreateLoadingPOD] ERROR: Failed to reduce inventory: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reduce inventory"})
			return
		}

		rowsAffected, _ := result.RowsAffected()
		if rowsAffected == 0 {
			fmt.Printf("[CreateLoadingPOD] ERROR: No inventory found for product %s\n", productID)
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("No inventory found for product %s", productID)})
			return
		}
		fmt.Printf("[CreateLoadingPOD] ✓ Reduced %d from origin warehouse\n", int(quantity))

		// 2. Create stock movement OUT record
		_, err = tx.Exec(`
			INSERT INTO stock_movements (
				id, warehouse_id, product_id, movement_type, quantity,
				trip_id, reference_number, reason, created_by
			) VALUES ($1, $2, $3, 'out', $4, $5, $6, $7, $8)
		`, uuid.New(), originWarehouseID, productID, int(quantity),
			tripID, fmt.Sprintf("POD-LOAD-%s", tripID.String()[:8]),
			"Cargo loaded - POD created", userUUID)
		if err != nil {
			fmt.Printf("[CreateLoadingPOD] ERROR: Failed to create movement: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create stock movement"})
			return
		}
		fmt.Printf("[CreateLoadingPOD] ✓ Created OUT movement record\n")

		// 3. Update cargo status to 'loaded'
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET status = 'loaded', loaded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
			WHERE trip_id = $1 AND product_id = $2
		`, tripID, productID)
		if err != nil {
			fmt.Printf("[CreateLoadingPOD] ERROR: Failed to update cargo status: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update cargo status"})
			return
		}
		fmt.Printf("[CreateLoadingPOD] ✓ Updated cargo status to 'loaded'\n")
	}

	fmt.Printf("[CreateLoadingPOD] ✅ WMS integration completed: %d cargo items processed\n", cargoCount)

	// Commit transaction
	if err := tx.Commit(); err != nil {
		fmt.Printf("[CreateLoadingPOD] ERROR: Failed to commit: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Send notification to warehouse manager about cargo loading
	var tripCode, originWarehouseName, destWarehouseName string
	if h.db.QueryRow(`
		SELECT t.trip_code, ow.name, dw.name
		FROM trips t
		JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		WHERE t.id = $1
	`, tripID).Scan(&tripCode, &originWarehouseName, &destWarehouseName) == nil {
		// Notify managers about loading
		rows, _ := h.db.Query(`SELECT DISTINCT u.id FROM users u WHERE u.role IN ('admin', 'manager') AND u.status = 'active'`)
		if rows != nil {
			defer rows.Close()
			for rows.Next() {
				var managerID uuid.UUID
				if rows.Scan(&managerID) == nil {
					_ = CreateNotification(h.db, managerID, "warehouse",
						"Hàng hóa đã được xuất kho",
						fmt.Sprintf("Chuyến %s: Đã xuất hàng từ %s đến %s. Tài xế: %s", 
							tripCode, originWarehouseName, destWarehouseName, req.SenderName),
						map[string]interface{}{
							"trip_id": tripID.String(),
							"pod_id": podID.String(),
							"warehouse": originWarehouseName,
							"type": "loading",
						},
					)
				}
			}
		}
	}
	
	c.JSON(http.StatusCreated, gin.H{
		"message": "Loading POD created successfully",
		"pod_id":  podID,
	})
}

// CreateDeliveryPOD - Record delivery evidence and complete POD
// SUPPORTS PARTIAL DELIVERY: handles delivered, damaged, and lost quantities
func (h *PODHandler) CreateDeliveryPOD(c *gin.Context) {
	var req models.CreateDeliveryPODRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	tripID, err := uuid.Parse(req.TripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip_id format"})
		return
	}

	// Get user_id from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}
	userUUID := userID.(uuid.UUID)

	// Start transaction for atomic operations
	tx, err := h.db.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to start transaction"})
		return
	}
	defer tx.Rollback()

	// Update POD with delivery info
	var podID uuid.UUID
	err = tx.QueryRow(`
		UPDATE proof_of_delivery SET
			delivery_photos = $1,
			delivery_timestamp = $2,
			delivery_location_lat = $3,
			delivery_location_lng = $4,
			recipient_name = $5,
			recipient_position = $6,
			recipient_id_photo = $7,
			recipient_signature = $8,
			delivery_notes = $9,
			updated_at = CURRENT_TIMESTAMP
		WHERE trip_id = $10
		RETURNING id
	`, pq.Array(req.DeliveryPhotos), time.Now(),
		req.LocationLat, req.LocationLng,
		req.RecipientName, req.RecipientPosition,
		req.RecipientIDPhoto, req.RecipientSignature,
		req.DeliveryNotes, tripID).Scan(&podID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "POD not found. Please create loading POD first."})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create delivery POD"})
		return
	}

	// Save delivery scanned barcodes
	for _, barcode := range req.ScannedBarcodes {
		tx.Exec(`
			INSERT INTO pod_cargo_verification (
				pod_id, barcode, scan_type, scanned_at,
				scanned_location_lat, scanned_location_lng
			) VALUES ($1, $2, 'delivery', $3, $4, $5)
		`, podID, barcode, time.Now(), req.LocationLat, req.LocationLng)
	}

	// PARTIAL DELIVERY SUPPORT
	if len(req.CargoItems) > 0 {
		fmt.Printf("[CreateDeliveryPOD] Processing partial delivery for %d items\n", len(req.CargoItems))
		
		// Process each cargo item with partial delivery data
		for _, item := range req.CargoItems {
			productID, err := uuid.Parse(item.ProductID)
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid product_id: %s", item.ProductID)})
				return
			}

			// Validate: delivered + damaged + lost must equal loaded
			var loadedQty int
			err = tx.QueryRow(`
				SELECT loaded_quantity FROM trip_cargo
				WHERE trip_id = $1 AND product_id = $2
			`, tripID, productID).Scan(&loadedQty)
			
			if err == sql.ErrNoRows {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Product %s not found in trip cargo", item.ProductID)})
				return
			}
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify cargo"})
				return
			}

			totalAccounted := item.DeliveredQty + item.DamagedQty + item.LostQty
			if totalAccounted != loadedQty {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{
					"error": fmt.Sprintf("Quantity mismatch for product %s: loaded=%d but delivered+damaged+lost=%d",
						item.ProductID, loadedQty, totalAccounted),
				})
				return
			}

			// Validate damage/lost reasons
			if item.DamagedQty > 0 && item.DamageReason == "" {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{"error": "Damage reason required when damaged_qty > 0"})
				return
			}
			if item.LostQty > 0 && item.LostReason == "" {
				tx.Rollback()
				c.JSON(http.StatusBadRequest, gin.H{"error": "Lost reason required when lost_qty > 0"})
				return
			}

			// Update trip_cargo with partial delivery data
			_, err = tx.Exec(`
				UPDATE trip_cargo
				SET delivered_quantity = $1,
				    damaged_quantity = $2,
				    lost_quantity = $3,
				    updated_at = CURRENT_TIMESTAMP
				WHERE trip_id = $4 AND product_id = $5
			`, item.DeliveredQty, item.DamagedQty, item.LostQty, tripID, productID)
			
			if err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update cargo delivery data"})
				return
			}

			// Create quarantine items for damaged/lost goods
			if item.DamagedQty > 0 {
				_, err = tx.Exec(`
					INSERT INTO quarantine_items (
						id, trip_id, product_id, quantity, reason, status,
						photos, created_by, created_at, updated_at
					) VALUES ($1, $2, $3, $4, $5, 'pending_investigation', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
				`, uuid.New(), tripID, productID, item.DamagedQty, item.DamageReason,
					pq.Array(item.DamagePhotos), userUUID)
				
				if err != nil {
					tx.Rollback()
					c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create quarantine record for damaged items"})
					return
				}
			}

			if item.LostQty > 0 {
				_, err = tx.Exec(`
					INSERT INTO quarantine_items (
						id, trip_id, product_id, quantity, reason, status,
						created_by, created_at, updated_at
					) VALUES ($1, $2, $3, $4, $5, 'pending_investigation', $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
				`, uuid.New(), tripID, productID, item.LostQty, item.LostReason, userUUID)
				
				if err != nil {
					tx.Rollback()
					c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create quarantine record for lost items"})
					return
				}
			}

			fmt.Printf("[CreateDeliveryPOD] ✓ Processed: product=%s, delivered=%d, damaged=%d, lost=%d\n",
				item.ProductID, item.DeliveredQty, item.DamagedQty, item.LostQty)
		}
	} else {
		// FULL DELIVERY (backward compatibility)
		// Set delivered_quantity = loaded_quantity for all cargo items
		fmt.Printf("[CreateDeliveryPOD] Full delivery mode (no partial data provided)\n")
		_, err = tx.Exec(`
			UPDATE trip_cargo
			SET delivered_quantity = loaded_quantity,
			    damaged_quantity = 0,
			    lost_quantity = 0,
			    updated_at = CURRENT_TIMESTAMP
			WHERE trip_id = $1 AND status = 'loaded'
		`, tripID)
		
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update cargo delivery data"})
			return
		}
	}

	// Process inventory movements (IN-TRANSIT -> Destination/Quarantine)
	if err := UpdateInventoryOnDelivery(h.db, tripID, userUUID); err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to update inventory: %v", err)})
		return
	}

	// Update trip status to completed
	_, err = tx.Exec(`
		UPDATE trips SET 
			status = 'completed', 
			actual_end_time = CURRENT_TIMESTAMP,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
	`, tripID)

	if err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update trip status"})
		return
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	// Send notification to warehouse manager about cargo delivery
	var tripCode string
	var originWarehouseName, destWarehouseName string
	err = h.db.QueryRow(`
		SELECT t.trip_code, ow.name, dw.name
		FROM trips t
		JOIN warehouses ow ON t.origin_warehouse_id = ow.id
		JOIN warehouses dw ON t.destination_warehouse_id = dw.id
		WHERE t.id = $1
	`, tripID).Scan(&tripCode, &originWarehouseName, &destWarehouseName)
	
	if err == nil {
		// Notify managers about delivery
		var managerIDs []uuid.UUID
		rows, err := h.db.Query(`
			SELECT DISTINCT u.id 
			FROM users u 
			WHERE u.role IN ('admin', 'manager') AND u.status = 'active'
		`)
		if err == nil {
			defer rows.Close()
			for rows.Next() {
				var managerID uuid.UUID
				if rows.Scan(&managerID) == nil {
					managerIDs = append(managerIDs, managerID)
				}
			}
		}

		for _, managerID := range managerIDs {
			_ = CreateNotification(h.db, managerID, "warehouse",
				"Hàng hóa đã được nhập kho",
				fmt.Sprintf("Chuyến %s: Đã giao hàng từ %s đến %s. Người nhận: %s", 
					tripCode, originWarehouseName, destWarehouseName, req.RecipientName),
				map[string]interface{}{
					"trip_id": tripID.String(),
					"pod_id": podID.String(),
					"warehouse": destWarehouseName,
					"type": "delivery",
				},
			)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Delivery POD created successfully",
		"pod_id":  podID,
	})
}

// GetPODByTrip - Get POD by trip ID
func (h *PODHandler) GetPODByTrip(c *gin.Context) {
	tripID := c.Param("trip_id")

	var pod models.ProofOfDelivery
	err := h.db.QueryRow(`
		SELECT id, trip_id, loading_photos, loading_timestamp, loading_location_lat,
			loading_location_lng, loading_notes,
			sender_name, sender_position, sender_id_photo, sender_signature,
			driver_id_photo, driver_signature,
			delivery_photos, delivery_timestamp,
			delivery_location_lat, delivery_location_lng, recipient_name, recipient_position,
			recipient_id_photo, recipient_signature, delivery_notes, driver_id,
			created_at, updated_at, pod_pdf_url, pdf_generated_at
		FROM proof_of_delivery 
		WHERE trip_id = $1
	`, tripID).Scan(
		&pod.ID, &pod.TripID, &pod.LoadingPhotos, &pod.LoadingTimestamp,
		&pod.LoadingLocationLat, &pod.LoadingLocationLng, &pod.LoadingNotes,
		&pod.SenderName, &pod.SenderPosition, &pod.SenderIDPhoto, &pod.SenderSignature,
		&pod.DriverIDPhoto, &pod.DriverSignature,
		&pod.DeliveryPhotos, &pod.DeliveryTimestamp, &pod.DeliveryLocationLat,
		&pod.DeliveryLocationLng, &pod.RecipientName, &pod.RecipientPosition,
		&pod.RecipientIDPhoto, &pod.RecipientSignature, &pod.DeliveryNotes,
		&pod.DriverID, &pod.CreatedAt, &pod.UpdatedAt, &pod.PODPdfURL, &pod.PDFGeneratedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "POD not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get POD"})
		return
	}

	// Get cargo verifications
	rows, err := h.db.Query(`
		SELECT id, pod_id, cargo_id, scan_type, barcode, scanned_at,
			scanned_location_lat, scanned_location_lng, is_verified, verification_notes
		FROM pod_cargo_verification 
		WHERE pod_id = $1
		ORDER BY scanned_at DESC
	`, pod.ID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get verifications"})
		return
	}
	defer rows.Close()

	var verifications []models.PODCargoVerification
	for rows.Next() {
		var v models.PODCargoVerification
		err := rows.Scan(
			&v.ID, &v.PODID, &v.CargoID, &v.ScanType, &v.Barcode,
			&v.ScannedAt, &v.ScannedLocationLat, &v.ScannedLocationLng,
			&v.IsVerified, &v.VerificationNotes,
		)
		if err != nil {
			continue
		}
		verifications = append(verifications, v)
	}

	c.JSON(http.StatusOK, gin.H{
		"pod":                  pod,
		"cargo_verifications": verifications,
	})
}

// GetPODByID - Get POD by ID
func (h *PODHandler) GetPODByID(c *gin.Context) {
	podID := c.Param("id")

	var pod models.ProofOfDelivery
	err := h.db.QueryRow(`
		SELECT id, trip_id, loading_photos, loading_timestamp, loading_location_lat,
			loading_location_lng, loading_notes,
			sender_name, sender_position, sender_id_photo, sender_signature,
			driver_id_photo, driver_signature,
			delivery_photos, delivery_timestamp,
			delivery_location_lat, delivery_location_lng, recipient_name, recipient_position,
			recipient_id_photo, recipient_signature, delivery_notes, driver_id,
			created_at, updated_at, pod_pdf_url, pdf_generated_at
		FROM proof_of_delivery 
		WHERE id = $1
	`, podID).Scan(
		&pod.ID, &pod.TripID, &pod.LoadingPhotos, &pod.LoadingTimestamp,
		&pod.LoadingLocationLat, &pod.LoadingLocationLng, &pod.LoadingNotes,
		&pod.SenderName, &pod.SenderPosition, &pod.SenderIDPhoto, &pod.SenderSignature,
		&pod.DriverIDPhoto, &pod.DriverSignature,
		&pod.DeliveryPhotos, &pod.DeliveryTimestamp, &pod.DeliveryLocationLat,
		&pod.DeliveryLocationLng, &pod.RecipientName, &pod.RecipientPosition,
		&pod.RecipientIDPhoto, &pod.RecipientSignature, &pod.DeliveryNotes,
		&pod.DriverID, &pod.CreatedAt, &pod.UpdatedAt, &pod.PODPdfURL, &pod.PDFGeneratedAt,
	)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "POD not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get POD"})
		return
	}

	c.JSON(http.StatusOK, pod)
}

// DownloadPODPDF - Download POD PDF
func (h *PODHandler) DownloadPODPDF(c *gin.Context) {
	podID := c.Param("id")

	var pdfURL sql.NullString
	err := h.db.QueryRow(`
		SELECT pod_pdf_url FROM proof_of_delivery WHERE id = $1
	`, podID).Scan(&pdfURL)

	if err == sql.ErrNoRows || !pdfURL.Valid || pdfURL.String == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "PDF not found or not generated yet"})
		return
	}

	c.Redirect(http.StatusFound, pdfURL.String)
}

// ListPODs - List all PODs with pagination
func (h *PODHandler) ListPODs(c *gin.Context) {
	page := c.DefaultQuery("page", "1")
	limit := c.DefaultQuery("limit", "20")

	var pods []models.ProofOfDelivery
	rows, err := h.db.Query(`
		SELECT id, trip_id, loading_timestamp, delivery_timestamp,
			recipient_name, driver_id, created_at, pod_pdf_url
		FROM proof_of_delivery
		ORDER BY created_at DESC
		LIMIT $1 OFFSET ($2 - 1) * $1
	`, limit, page)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to list PODs"})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var pod models.ProofOfDelivery
		err := rows.Scan(
			&pod.ID, &pod.TripID, &pod.LoadingTimestamp, &pod.DeliveryTimestamp,
			&pod.RecipientName, &pod.DriverID, &pod.CreatedAt, &pod.PODPdfURL,
		)
		if err != nil {
			continue
		}
		pods = append(pods, pod)
	}

	c.JSON(http.StatusOK, pods)
}
