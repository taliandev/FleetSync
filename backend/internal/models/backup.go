package models

import (
	"time"

	"github.com/google/uuid"
)

type Backup struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	BackupType      string     `json:"backup_type" db:"backup_type"`
	BackupMethod    string     `json:"backup_method" db:"backup_method"`
	FilePath        string     `json:"file_path" db:"file_path"`
	FileSizeBytes   *int64     `json:"file_size_bytes" db:"file_size_bytes"`
	Status          string     `json:"status" db:"status"`
	StartedAt       time.Time  `json:"started_at" db:"started_at"`
	CompletedAt     *time.Time `json:"completed_at" db:"completed_at"`
	DurationSeconds *float64   `json:"duration_seconds" db:"duration_seconds"`
	ErrorMessage    *string    `json:"error_message" db:"error_message"`
	Metadata        *string    `json:"metadata" db:"metadata"`
	CreatedBy       *uuid.UUID `json:"created_by" db:"created_by"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
}

type BackupResult struct {
	ID           uuid.UUID
	FilePath     string
	FileSize     int64
	Duration     time.Duration
	TablesCount  int
	Error        error
}

type BackupListResponse struct {
	Backups []Backup `json:"backups"`
	Total   int      `json:"total"`
}
