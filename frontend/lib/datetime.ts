/**
 * DateTime utilities for Vietnam timezone (GMT+7)
 */

export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh'

/**
 * Convert Date to local datetime string (YYYY-MM-DDTHH:mm)
 * Used for datetime-local input format
 */
export function toLocalDateTimeString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

/**
 * Format date to Vietnamese display format
 */
export function formatVietnameseDateTime(date: Date): string {
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: VIETNAM_TIMEZONE,
  })
}

/**
 * Get current date/time in Vietnam timezone
 */
export function getVietnamNow(): Date {
  return new Date()
}

/**
 * Parse datetime-local string to Date
 */
export function parseLocalDateTime(dateTimeString: string): Date | null {
  if (!dateTimeString) return null
  
  try {
    // datetime-local format: YYYY-MM-DDTHH:mm
    const date = new Date(dateTimeString)
    return isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}

/**
 * Convert ISO string to Vietnam local datetime string
 */
export function isoToLocalDateTime(isoString: string): string {
  const date = new Date(isoString)
  return toLocalDateTimeString(date)
}

/**
 * Check if a date is today in Vietnam timezone
 */
export function isToday(date: Date): boolean {
  const today = new Date()
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  )
}

/**
 * Add hours to a date
 */
export function addHours(date: Date, hours: number): Date {
  const newDate = new Date(date)
  newDate.setHours(newDate.getHours() + hours)
  return newDate
}

/**
 * Add days to a date
 */
export function addDays(date: Date, days: number): Date {
  const newDate = new Date(date)
  newDate.setDate(newDate.getDate() + days)
  return newDate
}

/**
 * Format duration in minutes to readable string
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  
  if (hours === 0) return `${mins} phút`
  if (mins === 0) return `${hours} giờ`
  return `${hours} giờ ${mins} phút`
}

/**
 * Calculate duration between two dates in minutes
 */
export function getDurationInMinutes(start: Date, end: Date): number {
  return Math.floor((end.getTime() - start.getTime()) / (1000 * 60))
}

/**
 * Format date for API (ISO string)
 */
export function toAPIDateTime(date: Date): string {
  return date.toISOString()
}

/**
 * Parse API datetime (ISO string) to local Date
 */
export function fromAPIDateTime(isoString: string): Date {
  return new Date(isoString)
}
