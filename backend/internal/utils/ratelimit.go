package utils

import (
	"sync"
	"time"
)

// RateLimiter implements a simple in-memory rate limiter using token bucket algorithm
// For production, consider using Redis-based rate limiter for distributed systems
type RateLimiter struct {
	mu       sync.RWMutex
	buckets  map[string]*bucket
	rate     int           // Max requests
	interval time.Duration // Time window
	cleanup  time.Duration // Cleanup interval for old buckets
}

type bucket struct {
	tokens    int
	lastReset time.Time
	mu        sync.Mutex
}

// NewRateLimiter creates a new rate limiter
// rate: maximum number of requests allowed
// interval: time window for the rate limit
//
// Example: NewRateLimiter(5, time.Minute) = 5 requests per minute
func NewRateLimiter(rate int, interval time.Duration) *RateLimiter {
	rl := &RateLimiter{
		buckets:  make(map[string]*bucket),
		rate:     rate,
		interval: interval,
		cleanup:  interval * 10, // Cleanup old buckets every 10 intervals
	}

	// Start cleanup goroutine
	go rl.cleanupLoop()

	return rl
}

// Allow checks if a request from the given key is allowed
// key: typically email, IP address, or user ID
// Returns true if request is allowed, false if rate limit exceeded
func (rl *RateLimiter) Allow(key string) bool {
	rl.mu.RLock()
	b, exists := rl.buckets[key]
	rl.mu.RUnlock()

	if !exists {
		// Create new bucket for this key
		b = &bucket{
			tokens:    rl.rate,
			lastReset: time.Now(),
		}
		rl.mu.Lock()
		rl.buckets[key] = b
		rl.mu.Unlock()
	}

	b.mu.Lock()
	defer b.mu.Unlock()

	// Reset bucket if interval has passed
	if time.Since(b.lastReset) > rl.interval {
		b.tokens = rl.rate
		b.lastReset = time.Now()
	}

	// Check if tokens available
	if b.tokens > 0 {
		b.tokens--
		return true
	}

	return false
}

// Remaining returns the number of remaining requests for the given key
func (rl *RateLimiter) Remaining(key string) int {
	rl.mu.RLock()
	b, exists := rl.buckets[key]
	rl.mu.RUnlock()

	if !exists {
		return rl.rate
	}

	b.mu.Lock()
	defer b.mu.Unlock()

	// Reset if interval passed
	if time.Since(b.lastReset) > rl.interval {
		return rl.rate
	}

	return b.tokens
}

// Reset clears the rate limit for a specific key
// Useful for clearing limits after successful authentication
func (rl *RateLimiter) Reset(key string) {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	delete(rl.buckets, key)
}

// cleanupLoop periodically removes old buckets to prevent memory leaks
func (rl *RateLimiter) cleanupLoop() {
	ticker := time.NewTicker(rl.cleanup)
	defer ticker.Stop()

	for range ticker.C {
		rl.mu.Lock()
		now := time.Now()
		for key, b := range rl.buckets {
			b.mu.Lock()
			if now.Sub(b.lastReset) > rl.cleanup {
				delete(rl.buckets, key)
			}
			b.mu.Unlock()
		}
		rl.mu.Unlock()
	}
}
