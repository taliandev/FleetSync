package models

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestSubscriptionStateMachine_ValidTransitions(t *testing.T) {
	sm := NewSubscriptionStateMachine()

	tests := []struct {
		name     string
		from     SubscriptionStatus
		to       SubscriptionStatus
		expected bool
	}{
		// Valid transitions
		{"Trial to Active", StatusTrial, StatusActive, true},
		{"Trial to Grace Period", StatusTrial, StatusGracePeriod, true},
		{"Trial to Cancelled", StatusTrial, StatusCancelled, true},
		{"Active to Past Due", StatusActive, StatusPastDue, true},
		{"Active to Suspended", StatusActive, StatusSuspended, true},
		{"Active to Cancelled", StatusActive, StatusCancelled, true},
		{"Grace Period to Active", StatusGracePeriod, StatusActive, true},
		{"Grace Period to Suspended", StatusGracePeriod, StatusSuspended, true},
		{"Past Due to Active", StatusPastDue, StatusActive, true},
		{"Past Due to Suspended", StatusPastDue, StatusSuspended, true},
		{"Suspended to Active", StatusSuspended, StatusActive, true},
		{"Suspended to Cancelled", StatusSuspended, StatusCancelled, true},

		// Invalid transitions
		{"Trial to Suspended", StatusTrial, StatusSuspended, false},
		{"Trial to Past Due", StatusTrial, StatusPastDue, false},
		{"Active to Grace Period", StatusActive, StatusGracePeriod, false},
		{"Grace Period to Past Due", StatusGracePeriod, StatusPastDue, false},
		{"Cancelled to Active", StatusCancelled, StatusActive, false},
		{"Cancelled to anything", StatusCancelled, StatusTrial, false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := sm.CanTransition(tt.from, tt.to)
			assert.Equal(t, tt.expected, result)
		})
	}
}

func TestSubscriptionStateMachine_GetAllowedTransitions(t *testing.T) {
	sm := NewSubscriptionStateMachine()

	tests := []struct {
		name     string
		from     SubscriptionStatus
		expected []SubscriptionStatus
	}{
		{
			"Trial transitions",
			StatusTrial,
			[]SubscriptionStatus{StatusActive, StatusGracePeriod, StatusCancelled},
		},
		{
			"Active transitions",
			StatusActive,
			[]SubscriptionStatus{StatusPastDue, StatusSuspended, StatusCancelled},
		},
		{
			"Cancelled transitions",
			StatusCancelled,
			[]SubscriptionStatus{},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := sm.GetAllowedTransitions(tt.from)
			assert.ElementsMatch(t, tt.expected, result)
		})
	}
}

func TestSubscriptionStateMachine_ValidateTransition(t *testing.T) {
	sm := NewSubscriptionStateMachine()

	// Valid transition
	err := sm.ValidateTransition(StatusTrial, StatusActive)
	assert.NoError(t, err)

	// Invalid transition
	err = sm.ValidateTransition(StatusTrial, StatusSuspended)
	assert.Error(t, err)
	assert.Contains(t, err.Error(), "invalid status transition")
}

func TestSubscriptionStateMachine_IsTerminalState(t *testing.T) {
	sm := NewSubscriptionStateMachine()

	assert.False(t, sm.IsTerminalState(StatusTrial))
	assert.False(t, sm.IsTerminalState(StatusActive))
	assert.True(t, sm.IsTerminalState(StatusCancelled))
}

func TestGetStatusDescription(t *testing.T) {
	tests := []struct {
		status      SubscriptionStatus
		shouldExist bool
	}{
		{StatusTrial, true},
		{StatusActive, true},
		{StatusGracePeriod, true},
		{StatusPastDue, true},
		{StatusSuspended, true},
		{StatusCancelled, true},
	}

	for _, tt := range tests {
		t.Run(string(tt.status), func(t *testing.T) {
			desc := GetStatusDescription(tt.status)
			if tt.shouldExist {
				assert.NotEqual(t, "Unknown status", desc)
				assert.NotEmpty(t, desc)
			}
		})
	}
}
