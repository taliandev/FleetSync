package reports

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jung-kurt/gofpdf"
)

type TripReportGenerator struct {
	db *sql.DB
}

func NewTripReportGenerator(db *sql.DB) *TripReportGenerator {
	return &TripReportGenerator{db: db}
}

type TripReportData struct {
	TripID              uuid.UUID
	TripCode            string
	Status              string
	ScheduledStartTime  *time.Time
	ActualStartTime     *time.Time
	ScheduledEndTime    *time.Time
	ActualEndTime       *time.Time
	EstimatedDistance   float64
	ActualDistance      float64
	VehicleLicensePlate string
	VehicleType         string
	DriverName          string
	DriverPhone         string
	OriginWarehouse      string
	OriginAddress        string
	DestinationWarehouse string
	DestinationAddress   string
	FuelStart           float64
	FuelEnd             float64
	TotalRefueled       float64
	FuelConsumed        float64
	FuelEfficiency      float64
	TotalFuelCost       float64
	LoadingTimestamp    *time.Time
	DeliveryTimestamp   *time.Time
	SenderName          string
	SenderPosition      string
	RecipientName       string
	RecipientPosition   string
	LoadingPhotosCount  int
	DeliveryPhotosCount int
	IncidentCount       int
	Incidents           []IncidentSummary
	TotalGPSPoints      int
	AverageSpeed        float64
	MaxSpeed            float64
}

type IncidentSummary struct {
	IncidentCode string
	IncidentType string
	Severity     string
	Status       string
	Description  string
	CreatedAt    time.Time
	ResolvedAt   *time.Time
}

func (g *TripReportGenerator) GetTripReportData(tripID uuid.UUID) (*TripReportData, error) {
	data := &TripReportData{TripID: tripID}
	
	var estimatedDistance, actualDistance sql.NullFloat64
	err := g.db.QueryRow(`
		SELECT 
			t.trip_code, t.status, t.scheduled_start_time, t.actual_start_time,
			t.scheduled_end_time, t.actual_end_time, t.estimated_distance, t.actual_distance,
			v.license_plate, v.vehicle_type,
			u.full_name as driver_name, u.phone as driver_phone,
			wo.name as origin_warehouse, wo.address as origin_address,
			wd.name as destination_warehouse, wd.address as destination_address
		FROM trips t
		JOIN vehicles v ON t.vehicle_id = v.id
		JOIN users u ON t.driver_id = u.id
		JOIN warehouses wo ON t.origin_warehouse_id = wo.id
		JOIN warehouses wd ON t.destination_warehouse_id = wd.id
		WHERE t.id = $1
	`, tripID).Scan(
		&data.TripCode, &data.Status, &data.ScheduledStartTime, &data.ActualStartTime,
		&data.ScheduledEndTime, &data.ActualEndTime, &estimatedDistance, &actualDistance,
		&data.VehicleLicensePlate, &data.VehicleType,
		&data.DriverName, &data.DriverPhone,
		&data.OriginWarehouse, &data.OriginAddress,
		&data.DestinationWarehouse, &data.DestinationAddress,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get trip info: %w", err)
	}
	
	if estimatedDistance.Valid {
		data.EstimatedDistance = estimatedDistance.Float64
	}
	if actualDistance.Valid {
		data.ActualDistance = actualDistance.Float64
	}
	
	g.db.QueryRow(`
		SELECT 
			COALESCE(fuel_start, 0), COALESCE(fuel_end, 0), 
			COALESCE(total_refueled, 0), COALESCE(fuel_consumed, 0),
			COALESCE(fuel_efficiency, 0), COALESCE(total_refuel_cost, 0)
		FROM trip_fuel_summary
		WHERE trip_id = $1
	`, tripID).Scan(
		&data.FuelStart, &data.FuelEnd, &data.TotalRefueled,
		&data.FuelConsumed, &data.FuelEfficiency, &data.TotalFuelCost,
	)
	
	g.db.QueryRow(`
		SELECT 
			loading_timestamp, delivery_timestamp,
			COALESCE(sender_name, ''), COALESCE(sender_position, ''),
			COALESCE(recipient_name, ''), COALESCE(recipient_position, ''),
			COALESCE(array_length(loading_photos, 1), 0),
			COALESCE(array_length(delivery_photos, 1), 0)
		FROM proof_of_delivery
		WHERE trip_id = $1
	`, tripID).Scan(
		&data.LoadingTimestamp, &data.DeliveryTimestamp,
		&data.SenderName, &data.SenderPosition,
		&data.RecipientName, &data.RecipientPosition,
		&data.LoadingPhotosCount, &data.DeliveryPhotosCount,
	)
	
	rows, err := g.db.Query(`
		SELECT incident_code, incident_type, severity, status, 
			COALESCE(description, ''), created_at, resolved_at
		FROM incidents
		WHERE trip_id = $1
		ORDER BY created_at DESC
	`, tripID)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var inc IncidentSummary
			rows.Scan(
				&inc.IncidentCode, &inc.IncidentType, &inc.Severity, &inc.Status,
				&inc.Description, &inc.CreatedAt, &inc.ResolvedAt,
			)
			data.Incidents = append(data.Incidents, inc)
		}
		data.IncidentCount = len(data.Incidents)
	}
	
	g.db.QueryRow(`
		SELECT 
			COUNT(*),
			COALESCE(AVG(speed), 0),
			COALESCE(MAX(speed), 0)
		FROM gps_locations
		WHERE trip_id = $1
	`, tripID).Scan(&data.TotalGPSPoints, &data.AverageSpeed, &data.MaxSpeed)
	
	return data, nil
}

func (g *TripReportGenerator) GeneratePDF(tripID uuid.UUID, outputPath string) error {
	data, err := g.GetTripReportData(tripID)
	if err != nil {
		return err
	}
	
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.SetMargins(15, 15, 15)
	pdf.SetAutoPageBreak(false, 0) // Disable auto page break
	pdf.AddPage()
	
	// Header
	pdf.SetFillColor(30, 58, 138)
	pdf.Rect(0, 0, 210, 40, "F")
	
	pdf.SetTextColor(255, 255, 255)
	pdf.SetFont("Helvetica", "B", 22)
	pdf.SetY(10)
	pdf.CellFormat(0, 8, "FLEET MANAGEMENT", "", 1, "C", false, 0, "")
	
	pdf.SetFont("Helvetica", "", 10)
	pdf.SetY(20)
	pdf.CellFormat(0, 5, "Transportation & Logistics Solutions", "", 1, "C", false, 0, "")
	
	pdf.SetFillColor(59, 130, 246)
	pdf.Rect(0, 40, 210, 10, "F")
	pdf.SetFont("Helvetica", "B", 12)
	pdf.SetY(42)
	pdf.CellFormat(0, 6, "TRIP REPORT", "", 1, "C", false, 0, "")
	
	pdf.SetTextColor(0, 0, 0)
	pdf.SetY(55)
	
	// Trip Summary
	pdf.SetFillColor(248, 250, 252)
	pdf.SetDrawColor(226, 232, 240)
	pdf.Rect(15, 55, 180, 18, "FD")
	
	pdf.SetXY(20, 57)
	pdf.SetFont("Helvetica", "B", 13)
	pdf.SetTextColor(30, 58, 138)
	pdf.Cell(0, 6, fmt.Sprintf("Trip: %s", data.TripCode))
	
	statusColor := map[string][]int{
		"completed": {34, 197, 94}, "in_progress": {59, 130, 246},
		"pending_acceptance": {234, 179, 8}, "cancelled": {239, 68, 68},
	}
	color := statusColor[data.Status]
	if color == nil {
		color = []int{148, 163, 184}
	}
	
	pdf.SetXY(160, 57)
	pdf.SetFillColor(color[0], color[1], color[2])
	pdf.SetTextColor(255, 255, 255)
	pdf.SetFont("Helvetica", "B", 7)
	pdf.CellFormat(25, 5, data.Status, "0", 0, "C", true, 0, "")
	
	pdf.SetXY(20, 65)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(100, 116, 139)
	if data.ActualStartTime != nil && data.ActualEndTime != nil {
		pdf.Cell(0, 4, fmt.Sprintf("%s - %s", 
			data.ActualStartTime.Format("Jan 02, 15:04"), 
			data.ActualEndTime.Format("Jan 02, 15:04")))
	}
	
	pdf.SetTextColor(0, 0, 0)
	pdf.SetY(76)
	
	// Trip Info
	g.addSection(pdf, "TRIP INFORMATION")
	g.addRow(pdf, "Vehicle:", fmt.Sprintf("%s (%s)", data.VehicleLicensePlate, data.VehicleType))
	g.addRow(pdf, "Driver:", fmt.Sprintf("%s (%s)", data.DriverName, data.DriverPhone))
	
	// Route
	g.addSection(pdf, "ROUTE")
	g.addRow(pdf, "Origin:", fmt.Sprintf("%s", data.OriginWarehouse))
	g.addRow(pdf, "Destination:", fmt.Sprintf("%s", data.DestinationWarehouse))
	g.addRow(pdf, "Distance:", fmt.Sprintf("%.1f km (Est: %.1f km)", data.ActualDistance, data.EstimatedDistance))
	
	// Fuel Cards
	g.addSection(pdf, "FUEL CONSUMPTION")
	
	currentY := pdf.GetY()
	
	// 3 cards in a row
	pdf.SetFillColor(254, 243, 199)
	pdf.SetDrawColor(251, 191, 36)
	pdf.Rect(15, currentY, 56, 14, "FD")
	pdf.SetXY(15, currentY+2)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(146, 64, 14)
	pdf.CellFormat(56, 3, "CONSUMED", "", 1, "C", false, 0, "")
	pdf.SetXY(15, currentY+6)
	pdf.SetFont("Helvetica", "B", 12)
	pdf.SetTextColor(217, 119, 6)
	pdf.CellFormat(56, 6, fmt.Sprintf("%.1f L", data.FuelConsumed), "", 1, "C", false, 0, "")
	
	pdf.SetFillColor(220, 252, 231)
	pdf.SetDrawColor(34, 197, 94)
	pdf.Rect(74, currentY, 56, 14, "FD")
	pdf.SetXY(74, currentY+2)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(21, 128, 61)
	pdf.CellFormat(56, 3, "EFFICIENCY", "", 1, "C", false, 0, "")
	pdf.SetXY(74, currentY+6)
	pdf.SetFont("Helvetica", "B", 12)
	pdf.SetTextColor(22, 163, 74)
	pdf.CellFormat(56, 6, fmt.Sprintf("%.1f km/L", data.FuelEfficiency), "", 1, "C", false, 0, "")
	
	pdf.SetFillColor(254, 226, 226)
	pdf.SetDrawColor(239, 68, 68)
	pdf.Rect(133, currentY, 62, 14, "FD")
	pdf.SetXY(133, currentY+2)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(153, 27, 27)
	pdf.CellFormat(62, 3, "TOTAL COST", "", 1, "C", false, 0, "")
	pdf.SetXY(133, currentY+6)
	pdf.SetFont("Helvetica", "B", 10)
	pdf.SetTextColor(220, 38, 38)
	pdf.CellFormat(62, 6, fmt.Sprintf("%.0f VND", data.TotalFuelCost), "", 1, "C", false, 0, "")
	
	pdf.SetTextColor(0, 0, 0)
	pdf.SetY(currentY + 16)
	
	g.addRow(pdf, "Start:", fmt.Sprintf("%.1f L", data.FuelStart))
	g.addRow(pdf, "End:", fmt.Sprintf("%.1f L", data.FuelEnd))
	g.addRow(pdf, "Refueled:", fmt.Sprintf("%.1f L", data.TotalRefueled))
	
	// POD
	g.addSection(pdf, "PROOF OF DELIVERY")
	if data.LoadingTimestamp != nil {
		g.addRow(pdf, "Loading:", data.LoadingTimestamp.Format("Jan 02, 15:04"))
	}
	g.addRow(pdf, "Sender:", fmt.Sprintf("%s (%s)", data.SenderName, data.SenderPosition))
	g.addRow(pdf, "Loading Photos:", fmt.Sprintf("%d", data.LoadingPhotosCount))
	
	if data.DeliveryTimestamp != nil {
		g.addRow(pdf, "Delivery:", data.DeliveryTimestamp.Format("Jan 02, 15:04"))
	}
	g.addRow(pdf, "Recipient:", fmt.Sprintf("%s (%s)", data.RecipientName, data.RecipientPosition))
	g.addRow(pdf, "Delivery Photos:", fmt.Sprintf("%d", data.DeliveryPhotosCount))
	
	// GPS
	g.addSection(pdf, "GPS TRACKING")
	g.addRow(pdf, "GPS Points:", fmt.Sprintf("%d", data.TotalGPSPoints))
	g.addRow(pdf, "Avg Speed:", fmt.Sprintf("%.1f km/h", data.AverageSpeed))
	g.addRow(pdf, "Max Speed:", fmt.Sprintf("%.1f km/h", data.MaxSpeed))
	
	// Incidents - Compact
	if data.IncidentCount > 0 {
		g.addSection(pdf, fmt.Sprintf("INCIDENTS (%d)", data.IncidentCount))
		
		for i, inc := range data.Incidents {
			severityColor := map[string][]int{
				"critical": {231, 76, 60}, "high": {230, 126, 34},
				"medium": {241, 196, 15}, "low": {52, 152, 219},
			}
			color := severityColor[inc.Severity]
			if color == nil {
				color = []int{149, 165, 166}
			}
			
			currentY := pdf.GetY()
			
			pdf.SetFillColor(250, 250, 250)
			pdf.Rect(15, currentY, 180, 9, "F")
			pdf.SetDrawColor(226, 232, 240)
			pdf.Rect(15, currentY, 180, 9, "D")
			
			pdf.SetFillColor(color[0], color[1], color[2])
			pdf.Rect(15, currentY, 3, 9, "F")
			
			pdf.SetXY(20, currentY+1)
			pdf.SetFont("Helvetica", "B", 8)
			pdf.SetTextColor(15, 23, 42)
			pdf.Cell(70, 4, fmt.Sprintf("%d. %s", i+1, inc.IncidentCode))
			
			pdf.SetXY(90, currentY+1)
			pdf.SetFont("Helvetica", "", 7)
			pdf.Cell(50, 4, inc.IncidentType)
			
			pdf.SetXY(165, currentY+1)
			pdf.SetFillColor(color[0], color[1], color[2])
			pdf.SetTextColor(255, 255, 255)
			pdf.SetFont("Helvetica", "B", 6)
			pdf.CellFormat(25, 4, inc.Severity, "0", 0, "C", true, 0, "")
			
			pdf.SetXY(20, currentY+5)
			pdf.SetFont("Helvetica", "", 6)
			pdf.SetTextColor(100, 116, 139)
			pdf.Cell(0, 3, fmt.Sprintf("%s | %s", inc.Status, inc.CreatedAt.Format("Jan 02, 15:04")))
			
			pdf.SetTextColor(0, 0, 0)
			pdf.SetY(currentY + 10)
		}
	}
	
	// Footer
	pdf.SetY(275)
	pdf.SetDrawColor(226, 232, 240)
	pdf.SetLineWidth(0.2)
	pdf.Line(15, 275, 195, 275)
	
	pdf.SetY(277)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(100, 116, 139)
	pdf.Cell(90, 3, fmt.Sprintf("Generated: %s", time.Now().Format("Jan 02, 2006 15:04")))
	
	pdf.SetXY(105, 277)
	pdf.SetFont("Helvetica", "B", 7)
	pdf.SetTextColor(30, 58, 138)
	pdf.Cell(90, 3, "Fleet Management System")
	
	pdf.SetXY(15, 282)
	pdf.SetFont("Helvetica", "", 7)
	pdf.SetTextColor(148, 163, 184)
	pdf.CellFormat(180, 3, fmt.Sprintf("Page %d", pdf.PageNo()), "", 0, "C", false, 0, "")
	
	return pdf.OutputFileAndClose(outputPath)
}

func (g *TripReportGenerator) addSection(pdf *gofpdf.Fpdf, title string) {
	currentY := pdf.GetY()
	
	pdf.SetFillColor(59, 130, 246)
	pdf.Rect(15, currentY, 3, 6, "F")
	
	pdf.SetXY(20, currentY)
	pdf.SetFont("Helvetica", "B", 10)
	pdf.SetTextColor(30, 58, 138)
	pdf.Cell(0, 6, title)
	
	pdf.SetDrawColor(226, 232, 240)
	pdf.SetLineWidth(0.2)
	pdf.Line(15, currentY+7, 195, currentY+7)
	
	pdf.SetTextColor(0, 0, 0)
	pdf.SetY(currentY + 9)
}

func (g *TripReportGenerator) addRow(pdf *gofpdf.Fpdf, label, value string) {
	currentY := pdf.GetY()
	
	pdf.SetFillColor(249, 250, 251)
	pdf.Rect(15, currentY, 180, 5, "F")
	
	pdf.SetXY(18, currentY+0.5)
	pdf.SetFont("Helvetica", "", 8)
	pdf.SetTextColor(100, 116, 139)
	pdf.Cell(55, 4, label)
	
	pdf.SetXY(75, currentY+0.5)
	pdf.SetFont("Helvetica", "", 8)
	pdf.SetTextColor(15, 23, 42)
	pdf.Cell(0, 4, value)
	
	pdf.SetTextColor(0, 0, 0)
	pdf.SetY(currentY + 5)
}
