package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"slog-backend/internal/reports"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type ReportsHandler struct {
	db        *sql.DB
	generator *reports.TripReportGenerator
}

func NewReportsHandler(db *sql.DB) *ReportsHandler {
	return &ReportsHandler{
		db:        db,
		generator: reports.NewTripReportGenerator(db),
	}
}

// GenerateTripReport generates a PDF report for a trip
func (h *ReportsHandler) GenerateTripReport(c *gin.Context) {
	tripID := c.Param("trip_id")
	
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}
	
	// Check if trip exists
	var exists bool
	err = h.db.QueryRow("SELECT EXISTS(SELECT 1 FROM trips WHERE id = $1)", tripUUID).Scan(&exists)
	if err != nil || !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Trip not found"})
		return
	}
	
	// Create reports directory if not exists
	reportsDir := "./reports"
	if err := os.MkdirAll(reportsDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create reports directory"})
		return
	}
	
	// Generate filename
	timestamp := time.Now().Format("20060102_150405")
	filename := fmt.Sprintf("trip_report_%s_%s.pdf", tripID, timestamp)
	outputPath := filepath.Join(reportsDir, filename)
	
	// Generate PDF
	err = h.generator.GeneratePDF(tripUUID, outputPath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate report: " + err.Error()})
		return
	}
	
	// Return file
	c.Header("Content-Description", "File Transfer")
	c.Header("Content-Transfer-Encoding", "binary")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%s", filename))
	c.Header("Content-Type", "application/pdf")
	c.File(outputPath)
	
	// Optional: Delete file after sending
	// defer os.Remove(outputPath)
}

// GetTripReportData returns trip report data as JSON
func (h *ReportsHandler) GetTripReportData(c *gin.Context) {
	tripID := c.Param("trip_id")
	
	tripUUID, err := uuid.Parse(tripID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid trip ID"})
		return
	}
	
	data, err := h.generator.GetTripReportData(tripUUID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get report data: " + err.Error()})
		return
	}
	
	c.JSON(http.StatusOK, data)
}

// ListTripReports lists all generated reports
func (h *ReportsHandler) ListTripReports(c *gin.Context) {
	reportsDir := "./reports"
	
	files, err := os.ReadDir(reportsDir)
	if err != nil {
		c.JSON(http.StatusOK, gin.H{"reports": []string{}})
		return
	}
	
	var reports []map[string]interface{}
	for _, file := range files {
		if !file.IsDir() && filepath.Ext(file.Name()) == ".pdf" {
			info, _ := file.Info()
			reports = append(reports, map[string]interface{}{
				"filename":    file.Name(),
				"size":        info.Size(),
				"modified_at": info.ModTime(),
			})
		}
	}
	
	c.JSON(http.StatusOK, gin.H{"reports": reports})
}

// DownloadReport downloads a previously generated report
func (h *ReportsHandler) DownloadReport(c *gin.Context) {
	filename := c.Param("filename")
	
	// Security: prevent directory traversal
	if filepath.Base(filename) != filename {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid filename"})
		return
	}
	
	filePath := filepath.Join("./reports", filename)
	
	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Report not found"})
		return
	}
	
	c.Header("Content-Description", "File Transfer")
	c.Header("Content-Transfer-Encoding", "binary")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%s", filename))
	c.Header("Content-Type", "application/pdf")
	c.File(filePath)
}

// DeleteReport deletes a report file
func (h *ReportsHandler) DeleteReport(c *gin.Context) {
	filename := c.Param("filename")
	
	// Security: prevent directory traversal
	if filepath.Base(filename) != filename {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid filename"})
		return
	}
	
	filePath := filepath.Join("./reports", filename)
	
	if err := os.Remove(filePath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete report"})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{"message": "Report deleted successfully"})
}

// GenerateBatchReports generates reports for multiple trips
func (h *ReportsHandler) GenerateBatchReports(c *gin.Context) {
	var req struct {
		TripIDs []string `json:"trip_ids" binding:"required"`
	}
	
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	
	results := make([]map[string]interface{}, 0)
	
	for _, tripID := range req.TripIDs {
		tripUUID, err := uuid.Parse(tripID)
		if err != nil {
			results = append(results, map[string]interface{}{
				"trip_id": tripID,
				"success": false,
				"error":   "Invalid trip ID",
			})
			continue
		}
		
		timestamp := time.Now().Format("20060102_150405")
		filename := fmt.Sprintf("trip_report_%s_%s.pdf", tripID, timestamp)
		outputPath := filepath.Join("./reports", filename)
		
		err = h.generator.GeneratePDF(tripUUID, outputPath)
		if err != nil {
			results = append(results, map[string]interface{}{
				"trip_id": tripID,
				"success": false,
				"error":   err.Error(),
			})
		} else {
			results = append(results, map[string]interface{}{
				"trip_id":  tripID,
				"success":  true,
				"filename": filename,
			})
		}
	}
	
	c.JSON(http.StatusOK, gin.H{"results": results})
}
