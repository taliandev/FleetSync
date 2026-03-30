package services

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"slog-backend/internal/models"

	"github.com/google/uuid"
)

type BackupService struct {
	DB         *sql.DB
	BackupDir  string
	DBHost     string
	DBPort     string
	DBName     string
	DBUser     string
	DBPassword string
}

// NewBackupService creates a new backup service
func NewBackupService(db *sql.DB, backupDir, dbHost, dbPort, dbName, dbUser, dbPassword string) *BackupService {
	// Create backup directory if not exists
	dbBackupDir := filepath.Join(backupDir, "database")
	os.MkdirAll(dbBackupDir, 0755)

	return &BackupService{
		DB:         db,
		BackupDir:  backupDir,
		DBHost:     dbHost,
		DBPort:     dbPort,
		DBName:     dbName,
		DBUser:     dbUser,
		DBPassword: dbPassword,
	}
}

// CreateDatabaseBackup creates a PostgreSQL backup using pg_dump
func (s *BackupService) CreateDatabaseBackup(userID *uuid.UUID, method string) (*models.BackupResult, error) {
	// 1. Generate filename
	timestamp := time.Now().Format("2006-01-02_150405")
	filename := fmt.Sprintf("%s_%s.backup", timestamp, method)
	backupPath := filepath.Join(s.BackupDir, "database", filename)

	// 2. Create backup record
	backupID := uuid.New()
	_, err := s.DB.Exec(`
		INSERT INTO backups (id, backup_type, backup_method, file_path, status, started_at, created_by)
		VALUES ($1, 'database', $2, $3, 'in_progress', CURRENT_TIMESTAMP, $4)
	`, backupID, method, backupPath, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to create backup record: %v", err)
	}

	startTime := time.Now()

	// 3. Execute pg_dump with custom format (compressed)
	cmd := exec.Command("pg_dump",
		"-h", s.DBHost,
		"-p", s.DBPort,
		"-U", s.DBUser,
		"-d", s.DBName,
		"-F", "c", // Custom format (compressed)
		"-f", backupPath,
	)
	cmd.Env = append(os.Environ(), fmt.Sprintf("PGPASSWORD=%s", s.DBPassword))

	output, err := cmd.CombinedOutput()
	duration := time.Since(startTime)

	if err != nil {
		// Update backup record as failed
		errorMsg := fmt.Sprintf("pg_dump failed: %v - %s", err, string(output))
		s.DB.Exec(`
			UPDATE backups 
			SET status = 'failed', completed_at = CURRENT_TIMESTAMP, 
			    duration_seconds = $1, error_message = $2
			WHERE id = $3
		`, duration.Seconds(), errorMsg, backupID)
		return nil, fmt.Errorf(errorMsg)
	}

	// 4. Get file size
	fileInfo, err := os.Stat(backupPath)
	if err != nil {
		return nil, fmt.Errorf("failed to get file info: %v", err)
	}
	fileSize := fileInfo.Size()

	// 5. Update backup record as completed
	_, err = s.DB.Exec(`
		UPDATE backups 
		SET status = 'completed', completed_at = CURRENT_TIMESTAMP, 
		    file_size_bytes = $1, duration_seconds = $2
		WHERE id = $3
	`, fileSize, duration.Seconds(), backupID)
	if err != nil {
		return nil, fmt.Errorf("failed to update backup record: %v", err)
	}

	log.Printf("Backup completed: %s (%.2f MB in %.2f seconds)",
		backupPath, float64(fileSize)/1024/1024, duration.Seconds())

	return &models.BackupResult{
		ID:       backupID,
		FilePath: backupPath,
		FileSize: fileSize,
		Duration: duration,
	}, nil
}

// RestoreDatabaseBackup restores from a backup file
func (s *BackupService) RestoreDatabaseBackup(backupID uuid.UUID) error {
	// Get backup file path
	var filePath string
	var status string
	err := s.DB.QueryRow("SELECT file_path, status FROM backups WHERE id = $1", backupID).Scan(&filePath, &status)
	if err == sql.ErrNoRows {
		return fmt.Errorf("backup not found")
	}
	if err != nil {
		return fmt.Errorf("failed to get backup info: %v", err)
	}

	if status != "completed" {
		return fmt.Errorf("cannot restore from backup with status: %s", status)
	}

	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		return fmt.Errorf("backup file not found: %s", filePath)
	}

	log.Printf("Starting restore from backup: %s", filePath)

	// Execute pg_restore
	cmd := exec.Command("pg_restore",
		"-h", s.DBHost,
		"-p", s.DBPort,
		"-U", s.DBUser,
		"-d", s.DBName,
		"-c", // Clean (drop) database objects before recreating
		"--if-exists",
		filePath,
	)
	cmd.Env = append(os.Environ(), fmt.Sprintf("PGPASSWORD=%s", s.DBPassword))

	output, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("pg_restore failed: %v - %s", err, string(output))
	}

	log.Printf("Restore completed successfully from: %s", filePath)
	return nil
}

// CleanupOldBackups deletes backups older than retention days
func (s *BackupService) CleanupOldBackups(retentionDays int) (int, error) {
	// Get old backups
	rows, err := s.DB.Query(`
		SELECT id, file_path FROM backups 
		WHERE created_at < NOW() - INTERVAL '1 day' * $1
		AND status = 'completed'
	`, retentionDays)
	if err != nil {
		return 0, fmt.Errorf("failed to query old backups: %v", err)
	}
	defer rows.Close()

	deletedCount := 0
	for rows.Next() {
		var id uuid.UUID
		var filePath string
		if err := rows.Scan(&id, &filePath); err != nil {
			continue
		}

		// Delete file
		if err := os.Remove(filePath); err != nil {
			log.Printf("Failed to delete backup file %s: %v", filePath, err)
			continue
		}

		// Delete record
		_, err := s.DB.Exec("DELETE FROM backups WHERE id = $1", id)
		if err != nil {
			log.Printf("Failed to delete backup record %s: %v", id, err)
			continue
		}

		deletedCount++
		log.Printf("Deleted old backup: %s", filePath)
	}

	return deletedCount, nil
}

// ListBackups returns all backups with pagination
func (s *BackupService) ListBackups(limit, offset int) ([]models.Backup, int, error) {
	// Get total count
	var total int
	err := s.DB.QueryRow("SELECT COUNT(*) FROM backups").Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to count backups: %v", err)
	}

	// Get backups
	rows, err := s.DB.Query(`
		SELECT id, backup_type, backup_method, file_path, file_size_bytes, 
		       status, started_at, completed_at, duration_seconds, error_message,
		       metadata, created_by, created_at
		FROM backups
		ORDER BY created_at DESC
		LIMIT $1 OFFSET $2
	`, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to query backups: %v", err)
	}
	defer rows.Close()

	var backups []models.Backup
	for rows.Next() {
		var b models.Backup
		err := rows.Scan(
			&b.ID, &b.BackupType, &b.BackupMethod, &b.FilePath, &b.FileSizeBytes,
			&b.Status, &b.StartedAt, &b.CompletedAt, &b.DurationSeconds, &b.ErrorMessage,
			&b.Metadata, &b.CreatedBy, &b.CreatedAt,
		)
		if err != nil {
			log.Printf("Failed to scan backup row: %v", err)
			continue
		}
		backups = append(backups, b)
	}

	return backups, total, nil
}

// GetLastBackup returns the most recent completed backup
func (s *BackupService) GetLastBackup() (*models.Backup, error) {
	var b models.Backup
	err := s.DB.QueryRow(`
		SELECT id, backup_type, backup_method, file_path, file_size_bytes, 
		       status, started_at, completed_at, duration_seconds, error_message,
		       metadata, created_by, created_at
		FROM backups
		WHERE status = 'completed'
		ORDER BY completed_at DESC
		LIMIT 1
	`).Scan(
		&b.ID, &b.BackupType, &b.BackupMethod, &b.FilePath, &b.FileSizeBytes,
		&b.Status, &b.StartedAt, &b.CompletedAt, &b.DurationSeconds, &b.ErrorMessage,
		&b.Metadata, &b.CreatedBy, &b.CreatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get last backup: %v", err)
	}

	return &b, nil
}

// GetBackupStats returns backup statistics
func (s *BackupService) GetBackupStats() (map[string]interface{}, error) {
	stats := make(map[string]interface{})

	// Total backups
	var totalBackups int
	s.DB.QueryRow("SELECT COUNT(*) FROM backups").Scan(&totalBackups)
	stats["total_backups"] = totalBackups

	// Completed backups
	var completedBackups int
	s.DB.QueryRow("SELECT COUNT(*) FROM backups WHERE status = 'completed'").Scan(&completedBackups)
	stats["completed_backups"] = completedBackups

	// Failed backups
	var failedBackups int
	s.DB.QueryRow("SELECT COUNT(*) FROM backups WHERE status = 'failed'").Scan(&failedBackups)
	stats["failed_backups"] = failedBackups

	// Total size
	var totalSize sql.NullInt64
	s.DB.QueryRow("SELECT SUM(file_size_bytes) FROM backups WHERE status = 'completed'").Scan(&totalSize)
	if totalSize.Valid {
		stats["total_size_bytes"] = totalSize.Int64
		stats["total_size_mb"] = float64(totalSize.Int64) / 1024 / 1024
	} else {
		stats["total_size_bytes"] = 0
		stats["total_size_mb"] = 0
	}

	// Last backup
	lastBackup, _ := s.GetLastBackup()
	stats["last_backup"] = lastBackup

	return stats, nil
}
