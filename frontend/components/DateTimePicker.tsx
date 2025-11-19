'use client'

import { useState, useRef, useEffect } from 'react'
import { toLocalDateTimeString, formatVietnameseDateTime } from '@/lib/datetime'

interface DateTimePickerProps {
  value: string
  onChange: (value: string) => void
  label: string
  required?: boolean
  disabled?: boolean
  minDate?: string
  className?: string
}

export default function DateTimePicker({
  value,
  onChange,
  label,
  required = false,
  disabled = false,
  minDate,
  className = '',
}: DateTimePickerProps) {
  const [showCalendar, setShowCalendar] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | null>(
    value ? new Date(value) : null
  )
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [timeValue, setTimeValue] = useState({
    hours: value ? new Date(value).getHours() : 8,
    minutes: value ? new Date(value).getMinutes() : 0,
  })
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (value) {
      const date = new Date(value)
      setSelectedDate(date)
      setTimeValue({
        hours: date.getHours(),
        minutes: date.getMinutes(),
      })
    }
  }, [value])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowCalendar(false)
      }
    }

    if (showCalendar) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showCalendar])

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    return { daysInMonth, startingDayOfWeek }
  }

  const formatDisplayValue = () => {
    if (!selectedDate) return ''
    
    const date = new Date(selectedDate)
    date.setHours(timeValue.hours, timeValue.minutes)
    
    return formatVietnameseDateTime(date)
  }

  const handleDateSelect = (day: number) => {
    const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
    newDate.setHours(timeValue.hours, timeValue.minutes, 0, 0)
    
    // Check min date
    if (minDate) {
      const min = new Date(minDate)
      if (newDate < min) {
        return
      }
    }
    
    setSelectedDate(newDate)
    onChange(toLocalDateTimeString(newDate))
  }

  const handleTimeChange = (type: 'hours' | 'minutes', value: number) => {
    const newTimeValue = { ...timeValue, [type]: value }
    setTimeValue(newTimeValue)
    
    if (selectedDate) {
      const newDate = new Date(selectedDate)
      newDate.setHours(newTimeValue.hours, newTimeValue.minutes, 0, 0)
      onChange(toLocalDateTimeString(newDate))
    }
  }

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))
  }

  const isDateDisabled = (day: number) => {
    if (!minDate) return false
    
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
    const min = new Date(minDate)
    min.setHours(0, 0, 0, 0)
    date.setHours(0, 0, 0, 0)
    
    return date < min
  }

  const isToday = (day: number) => {
    const today = new Date()
    return (
      day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
    )
  }

  const isSelected = (day: number) => {
    if (!selectedDate) return false
    return (
      day === selectedDate.getDate() &&
      currentMonth.getMonth() === selectedDate.getMonth() &&
      currentMonth.getFullYear() === selectedDate.getFullYear()
    )
  }

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const emptyDays = Array.from({ length: startingDayOfWeek }, (_, i) => i)

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <label className="block text-sm font-semibold text-black dark:text-white mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      
      <div
        onClick={() => !disabled && setShowCalendar(!showCalendar)}
        className={`w-full px-4 py-3 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white cursor-pointer flex items-center justify-between ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <span className={!selectedDate ? 'text-gray-400' : ''}>
          {formatDisplayValue() || 'Chọn ngày và giờ'}
        </span>
        <svg className="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>

      {showCalendar && !disabled && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCalendar(false)}>
          <div 
            className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
              <h3 className="text-lg font-semibold text-black dark:text-white">Chọn ngày và giờ</h3>
              <button
                type="button"
                onClick={() => setShowCalendar(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content - Horizontal Layout */}
            <div className="flex flex-col md:flex-row">
              {/* Calendar Section */}
              <div className="flex-1 p-4 border-b md:border-b-0 md:border-r border-gray-200 dark:border-white/10">
                {/* Month Navigation */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={previousMonth}
                    className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors text-black dark:text-white"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div className="text-center flex-1">
                    <div className="font-semibold text-black dark:text-white">
                      Tháng {currentMonth.getMonth() + 1}, {currentMonth.getFullYear()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors text-black dark:text-white"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day) => (
                    <div key={day} className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-1">
                  {emptyDays.map((_, index) => (
                    <div key={`empty-${index}`} />
                  ))}
                  {days.map((day) => {
                    const disabled = isDateDisabled(day)
                    const today = isToday(day)
                    const selected = isSelected(day)

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => !disabled && handleDateSelect(day)}
                        disabled={disabled}
                        className={`
                          w-full aspect-square flex items-center justify-center text-sm rounded-lg transition-colors
                          ${disabled ? 'text-gray-300 dark:text-gray-700 cursor-not-allowed' : 'hover:bg-gray-100 dark:hover:bg-white/5'}
                          ${today && !selected ? 'border border-blue-500 text-blue-500' : ''}
                          ${selected ? 'bg-white dark:bg-white text-black dark:text-black font-semibold' : 'text-black dark:text-white'}
                        `}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Time & Actions Section */}
              <div className="w-full md:w-64 p-4 flex flex-col">
                {/* Time Picker */}
                <div className="flex-1">
                  <div className="text-sm font-semibold text-black dark:text-white mb-3">Chọn giờ</div>
                  <div className="flex items-end gap-2 mb-4">
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Giờ</label>
                      <select
                        value={timeValue.hours}
                        onChange={(e) => handleTimeChange('hours', parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
                      >
                        {Array.from({ length: 24 }, (_, i) => i).map((hour) => (
                          <option key={hour} value={hour}>
                            {hour.toString().padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-2xl font-bold text-gray-400 pb-2">:</div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Phút</label>
                      <select
                        value={timeValue.minutes}
                        onChange={(e) => handleTimeChange('minutes', parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
                      >
                        {Array.from({ length: 60 }, (_, i) => i).map((minute) => (
                          <option key={minute} value={minute}>
                            {minute.toString().padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Selected DateTime Display */}
                  {selectedDate && (
                    <div className="mb-4 p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Đã chọn:</div>
                      <div className="text-sm font-semibold text-black dark:text-white">
                        {formatDisplayValue()}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="space-y-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date()
                      setSelectedDate(now)
                      setCurrentMonth(now)
                      setTimeValue({
                        hours: now.getHours(),
                        minutes: now.getMinutes(),
                      })
                      onChange(toLocalDateTimeString(now))
                    }}
                    className="w-full px-4 py-2 text-sm bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg text-black dark:text-white transition-colors font-medium"
                  >
                    Bây giờ
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCalendar(false)}
                    className="w-full px-4 py-2 text-sm bg-white dark:bg-white text-black dark:text-black hover:bg-gray-100 dark:hover:bg-gray-200 rounded-lg font-semibold transition-colors"
                  >
                    Xong
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
