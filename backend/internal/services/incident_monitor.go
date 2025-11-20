package services

import (
	"database/sql"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"
)

type IncidentMonitorService struct {
	DB *sql.DB
}

// Start monitoring incidents for SLA violations and auto-escalation
func (s *IncidentMonitorService) Start() {
	log.Println("Starting Incident Monitor Service...")
	
	// Check every 1 minute
	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()

	for range ticker.C {
		s.checkSLAViolations()
		s.autoEscalateIncidents()
	}
}

// Check for SLA violations and send alerts
func (s *IncidentMonitorService) checkSLAViolations() {
	// Find incidents that are past acknowledge deadline and not yet acknowledged
	rows, err := s.DB.Query(`
		SELECT i.id, i.incident_code, i.severity, i.driver_id, i.acknowledge_deadline,
		       EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - i.created_at))/60 as minutes_elapsed
		FROM incidents i
		WHERE i.status = 'reported'
		  AND i.acknowledge_deadline < CURRENT_TIMESTAMP
		  AND i.escalated = FALSE
		ORDER BY i.severity DESC, i.created_at ASC
		LIMIT 10
	`)
	
	if err != nil {
		log.Printf("Error checking SLA violations: %v", err)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var incidentID uuid.UUID
		var incidentCode, severity string
		var driverID uuid.UUID
		var deadline time.Time
		var minutesElapsed float64

		if err := rows.Scan(&incidentID, &incidentCode, &severity, &driverID, &deadline, &minutesElapsed); err != nil {
			continue
		}

		log.Printf("SLA VIOLATION: Incident %s (%s) not acknowledged after %.0f minutes (deadline: %v)",
			incidentCode, severity, minutesElapsed, deadline)

		// Send urgent notification to all managers
		s.notifyManagers(incidentID, incidentCode, severity, minutesElapsed)
	}
}

// Auto-escalate incidents based on SLA config
func (s *IncidentMonitorService) autoEscalateIncidents() {
	// Find incidents that should be auto-escalated
	rows, err := s.DB.Query(`
		SELECT i.id, i.incident_code, i.severity, i.driver_id,
		       sc.escalate_after_minutes,
		       EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - i.created_at))/60 as minutes_elapsed
		FROM incidents i
		INNER JOIN incident_sla_config sc ON i.severity = sc.severity
		WHERE i.status = 'reported'
		  AND i.escalated = FALSE
		  AND sc.escalate_after_minutes IS NOT NULL
		  AND CURRENT_TIMESTAMP > (i.created_at + (sc.escalate_after_minutes || ' minutes')::INTERVAL)
		ORDER BY i.severity DESC, i.created_at ASC
		LIMIT 5
	`)

	if err != nil {
		log.Printf("Error checking auto-escalation: %v", err)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var incidentID uuid.UUID
		var incidentCode, severity string
		var driverID uuid.UUID
		var escalateAfter int
		var minutesElapsed float64

		if err := rows.Scan(&incidentID, &incidentCode, &severity, &driverID, &escalateAfter, &minutesElapsed); err != nil {
			continue
		}

		log.Printf("AUTO-ESCALATING: Incident %s (%s) after %.0f minutes (threshold: %d)",
			incidentCode, severity, minutesElapsed, escalateAfter)

		// Find senior manager or admin to escalate to
		var escalateToID uuid.UUID
		err := s.DB.QueryRow(`
			SELECT id FROM users 
			WHERE role IN ('admin', 'manager') 
			AND id NOT IN (
				SELECT assigned_to FROM incidents WHERE id = $1 AND assigned_to IS NOT NULL
			)
			ORDER BY 
				CASE role 
					WHEN 'admin' THEN 1 
					WHEN 'manager' THEN 2 
					ELSE 3 
				END
			LIMIT 1
		`, incidentID).Scan(&escalateToID)

		if err != nil {
			log.Printf("No user found to escalate to for incident %s", incidentCode)
			continue
		}

		// Create escalation record
		escalationID := uuid.New()
		_, err = s.DB.Exec(`
			INSERT INTO incident_escalations (
				id, incident_id, escalation_level, escalated_to, reason, auto_escalated
			) VALUES ($1, $2, 1, $3, $4, TRUE)
		`, escalationID, incidentID, escalateToID, 
			fmt.Sprintf("Auto-escalated after %.0f minutes (SLA: %d minutes)", minutesElapsed, escalateAfter))

		if err != nil {
			log.Printf("Failed to create escalation record: %v", err)
			continue
		}

		// Update incident
		_, err = s.DB.Exec(`
			UPDATE incidents 
			SET escalated = TRUE, 
			    escalated_at = CURRENT_TIMESTAMP, 
			    escalated_to = $1,
			    assigned_to = $1
			WHERE id = $2
		`, escalateToID, incidentID)

		if err != nil {
			log.Printf("Failed to update incident: %v", err)
			continue
		}

		// Log action
		actionID := uuid.New()
		s.DB.Exec(`
			INSERT INTO incident_actions (id, incident_id, action_type, action_by, description)
			VALUES ($1, $2, 'escalation', $3, $4)
		`, actionID, incidentID, escalateToID, 
			fmt.Sprintf("Auto-escalated due to SLA violation (%.0f minutes elapsed)", minutesElapsed))

		// Send notification
		s.sendEscalationNotification(escalateToID, incidentID, incidentCode, severity, minutesElapsed)

		log.Printf("Successfully auto-escalated incident %s to user %s", incidentCode, escalateToID)
	}
}

func (s *IncidentMonitorService) notifyManagers(incidentID uuid.UUID, incidentCode, severity string, minutesElapsed float64) {
	// Get all managers
	rows, err := s.DB.Query(`
		SELECT id FROM users WHERE role IN ('manager', 'admin')
	`)
	if err != nil {
		return
	}
	defer rows.Close()

	for rows.Next() {
		var managerID uuid.UUID
		if err := rows.Scan(&managerID); err != nil {
			continue
		}

		// Create notification
		notifID := uuid.New()
		s.DB.Exec(`
			INSERT INTO notifications (id, user_id, type, title, message, metadata, created_at)
			VALUES ($1, $2, 'incident', $3, $4, $5, CURRENT_TIMESTAMP)
		`, notifID, managerID,
			fmt.Sprintf("⚠️ SLA VIOLATION: %s", incidentCode),
			fmt.Sprintf("Sự cố %s (mức độ: %s) chưa được xác nhận sau %.0f phút. Vui lòng xử lý ngay!",
				incidentCode, severity, minutesElapsed),
			fmt.Sprintf(`{"incident_id":"%s","severity":"%s","action_required":true}`, incidentID, severity))
	}
}

func (s *IncidentMonitorService) sendEscalationNotification(userID, incidentID uuid.UUID, incidentCode, severity string, minutesElapsed float64) {
	notifID := uuid.New()
	s.DB.Exec(`
		INSERT INTO notifications (id, user_id, type, title, message, metadata, created_at)
		VALUES ($1, $2, 'incident', $3, $4, $5, CURRENT_TIMESTAMP)
	`, notifID, userID,
		fmt.Sprintf("🚨 ESCALATED: %s", incidentCode),
		fmt.Sprintf("Sự cố %s (mức độ: %s) đã được leo thang đến bạn sau %.0f phút chưa được xử lý. Vui lòng xử lý khẩn cấp!",
			incidentCode, severity, minutesElapsed),
		fmt.Sprintf(`{"incident_id":"%s","severity":"%s","escalated":true,"action_required":true}`, incidentID, severity))
}
