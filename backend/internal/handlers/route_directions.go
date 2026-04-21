package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"slog-backend/internal/models"
)

var GOOGLE_MAPS_API_KEY = os.Getenv("GOOGLE_MAPS_API_KEY")

// Google Directions API response structures
type DirectionsResponse struct {
	Routes []struct {
		Legs []struct {
			Distance struct {
				Value int `json:"value"` // meters
			} `json:"distance"`
			Duration struct {
				Value int `json:"value"` // seconds
			} `json:"duration"`
		} `json:"legs"`
		OverviewPolyline struct {
			Points string `json:"points"` // Encoded polyline
		} `json:"overview_polyline"`
	} `json:"routes"`
	Status string `json:"status"`
}

// CalculateAndSaveRoute calculates route using Google Directions API and saves to DB
func CalculateAndSaveRoute(db *sql.DB, tripID int, originLat, originLng, destLat, destLng float64) (*models.RoutePolyline, error) {
	// Check if route already exists
	existing, err := GetRouteByTripID(db, tripID)
	if err == nil && existing != nil {
		return existing, nil
	}

	// Call Google Directions API
	url := fmt.Sprintf(
		"https://maps.googleapis.com/maps/api/directions/json?origin=%f,%f&destination=%f,%f&key=%s",
		originLat, originLng, destLat, destLng, GOOGLE_MAPS_API_KEY,
	)

	resp, err := http.Get(url)
	if err != nil {
		return nil, fmt.Errorf("failed to call Directions API: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response: %w", err)
	}

	var directionsResp DirectionsResponse
	if err := json.Unmarshal(body, &directionsResp); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	if directionsResp.Status != "OK" {
		return nil, fmt.Errorf("directions API error: %s", directionsResp.Status)
	}

	if len(directionsResp.Routes) == 0 {
		return nil, fmt.Errorf("no routes found")
	}

	route := directionsResp.Routes[0]
	leg := route.Legs[0]

	// Decode polyline to points
	points := DecodePolyline(route.OverviewPolyline.Points)
	pointsJSON, _ := json.Marshal(points)

	// Save to database
	routePolyline := &models.RoutePolyline{
		TripID:          tripID,
		OriginLat:       originLat,
		OriginLng:       originLng,
		DestinationLat:  destLat,
		DestinationLng:  destLng,
		Polyline:        route.OverviewPolyline.Points,
		PolylinePoints:  string(pointsJSON),
		DistanceMeters:  leg.Distance.Value,
		DurationSeconds: leg.Duration.Value,
		Provider:        "google",
		CreatedAt:       time.Now(),
		UpdatedAt:       time.Now(),
	}

	query := `
		INSERT INTO route_polylines (
			trip_id, origin_lat, origin_lng, destination_lat, destination_lng,
			polyline, polyline_points, distance_meters, duration_seconds, provider,
			created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id
	`

	err = db.QueryRow(
		query,
		routePolyline.TripID,
		routePolyline.OriginLat,
		routePolyline.OriginLng,
		routePolyline.DestinationLat,
		routePolyline.DestinationLng,
		routePolyline.Polyline,
		routePolyline.PolylinePoints,
		routePolyline.DistanceMeters,
		routePolyline.DurationSeconds,
		routePolyline.Provider,
		routePolyline.CreatedAt,
		routePolyline.UpdatedAt,
	).Scan(&routePolyline.ID)

	if err != nil {
		return nil, fmt.Errorf("failed to save route: %w", err)
	}

	return routePolyline, nil
}

// GetRouteByTripID retrieves route polyline for a trip
func GetRouteByTripID(db *sql.DB, tripID int) (*models.RoutePolyline, error) {
	query := `
		SELECT id, trip_id, origin_lat, origin_lng, destination_lat, destination_lng,
		       polyline, polyline_points, distance_meters, duration_seconds, provider,
		       created_at, updated_at
		FROM route_polylines
		WHERE trip_id = $1
		ORDER BY created_at DESC
		LIMIT 1
	`

	var route models.RoutePolyline
	err := db.QueryRow(query, tripID).Scan(
		&route.ID,
		&route.TripID,
		&route.OriginLat,
		&route.OriginLng,
		&route.DestinationLat,
		&route.DestinationLng,
		&route.Polyline,
		&route.PolylinePoints,
		&route.DistanceMeters,
		&route.DurationSeconds,
		&route.Provider,
		&route.CreatedAt,
		&route.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &route, nil
}

// DecodePolyline decodes Google's encoded polyline format
func DecodePolyline(encoded string) []models.RoutePoint {
	var points []models.RoutePoint
	index := 0
	lat := 0
	lng := 0

	for index < len(encoded) {
		var result int
		var shift uint
		var b int

		// Decode latitude
		for {
			b = int(encoded[index]) - 63
			index++
			result |= (b & 0x1f) << shift
			shift += 5
			if b < 0x20 {
				break
			}
		}

		if result&1 != 0 {
			lat += ^(result >> 1)
		} else {
			lat += result >> 1
		}

		result = 0
		shift = 0

		// Decode longitude
		for {
			b = int(encoded[index]) - 63
			index++
			result |= (b & 0x1f) << shift
			shift += 5
			if b < 0x20 {
				break
			}
		}

		if result&1 != 0 {
			lng += ^(result >> 1)
		} else {
			lng += result >> 1
		}

		points = append(points, models.RoutePoint{
			Latitude:  float64(lat) / 1e5,
			Longitude: float64(lng) / 1e5,
		})
	}

	return points
}

// RecalculateRoute recalculates route from current position to destination
func RecalculateRoute(db *sql.DB, tripID int, currentLat, currentLng, destLat, destLng float64) (*models.RoutePolyline, error) {
	// Calculate new route
	route, err := CalculateAndSaveRoute(db, tripID, currentLat, currentLng, destLat, destLng)
	if err != nil {
		return nil, err
	}

	return route, nil
}

// HTTP Handler: Get route for trip
func HandleGetTripRoute(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tripID := r.URL.Query().Get("trip_id")
		if tripID == "" {
			http.Error(w, "trip_id required", http.StatusBadRequest)
			return
		}

		var id int
		fmt.Sscanf(tripID, "%d", &id)

		route, err := GetRouteByTripID(db, id)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		if route == nil {
			http.Error(w, "route not found", http.StatusNotFound)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(route)
	}
}

// HTTP Handler: Recalculate route
func HandleRecalculateRoute(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			TripID      int     `json:"trip_id"`
			CurrentLat  float64 `json:"current_lat"`
			CurrentLng  float64 `json:"current_lng"`
			DestLat     float64 `json:"dest_lat"`
			DestLng     float64 `json:"dest_lng"`
		}

		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		route, err := RecalculateRoute(db, req.TripID, req.CurrentLat, req.CurrentLng, req.DestLat, req.DestLng)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(route)
	}
}
