package models

import "fmt"

// SubscriptionStatus represents the status of a subscription
type SubscriptionStatus string

const (
	StatusTrial       SubscriptionStatus = "trial"
	StatusActive      SubscriptionStatus = "active"
	StatusGracePeriod SubscriptionStatus = "grace_period"
	StatusPastDue     SubscriptionStatus = "past_due"
	StatusSuspended   SubscriptionStatus = "suspended"
	StatusCancelled   SubscriptionStatus = "cancelled"
)

// SubscriptionStateMachine manages valid status transitions
type SubscriptionStateMachine struct {
	transitions map[SubscriptionStatus][]SubscriptionStatus
}

// NewSubscriptionStateMachine creates a new state machine instance
func NewSubscriptionStateMachine() *SubscriptionStateMachine {
	return &SubscriptionStateMachine{
		transitions: map[SubscriptionStatus][]SubscriptionStatus{
			StatusTrial: {
				StatusActive,      // User upgrades during trial
				StatusGracePeriod, // Trial expires
				StatusCancelled,   // User cancels trial
			},
			StatusActive: {
				StatusPastDue,    // Payment fails
				StatusSuspended,  // Admin suspends account
				StatusCancelled,  // User cancels subscription
			},
			StatusGracePeriod: {
				StatusActive,    // User upgrades during grace period
				StatusSuspended, // Grace period ends without upgrade
				StatusCancelled, // User cancels during grace period
			},
			StatusPastDue: {
				StatusActive,    // Payment received
				StatusSuspended, // Too many payment failures
			},
			StatusSuspended: {
				StatusActive,    // Account reactivated
				StatusCancelled, // Permanent cancellation
			},
			StatusCancelled: {}, // Terminal state - no transitions allowed
		},
	}
}

// CanTransition checks if a status transition is valid
func (sm *SubscriptionStateMachine) CanTransition(from, to SubscriptionStatus) bool {
	allowed, exists := sm.transitions[from]
	if !exists {
		return false
	}

	for _, status := range allowed {
		if status == to {
			return true
		}
	}
	return false
}

// GetAllowedTransitions returns all valid transitions from a given status
func (sm *SubscriptionStateMachine) GetAllowedTransitions(from SubscriptionStatus) []SubscriptionStatus {
	return sm.transitions[from]
}

// ValidateTransition validates a transition and returns an error if invalid
func (sm *SubscriptionStateMachine) ValidateTransition(from, to SubscriptionStatus) error {
	if !sm.CanTransition(from, to) {
		return fmt.Errorf("invalid status transition from '%s' to '%s'", from, to)
	}
	return nil
}

// IsTerminalState checks if a status is a terminal state (no further transitions)
func (sm *SubscriptionStateMachine) IsTerminalState(status SubscriptionStatus) bool {
	transitions, exists := sm.transitions[status]
	return !exists || len(transitions) == 0
}

// GetStatusDescription returns a human-readable description of a status
func GetStatusDescription(status SubscriptionStatus) string {
	descriptions := map[SubscriptionStatus]string{
		StatusTrial:       "Trial period - full access for limited time",
		StatusActive:      "Active subscription - full access",
		StatusGracePeriod: "Grace period - read-only access, upgrade to continue",
		StatusPastDue:     "Payment overdue - limited access",
		StatusSuspended:   "Account suspended - read-only access",
		StatusCancelled:   "Subscription cancelled - no access",
	}

	if desc, ok := descriptions[status]; ok {
		return desc
	}
	return "Unknown status"
}
