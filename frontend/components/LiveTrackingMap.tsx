'use client'

import { useEffect, useRef, useState, useCallback, memo } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

interface Trip {
  id: string
  trip_code: string
  status: string
  driver?: {
    full_name: string
  }
  vehicle?: {
    license_plate: string
  }
  origin_warehouse?: {
    name: string
  }
  destination_warehouse?: {
    name: string
  }
}

interface Location {
  id: string
  trip_id: string
  latitude: number
  longitude: number
  speed?: number | null
  heading?: number | null
  accuracy?: number | null
  recorded_at: string
}

interface LiveTrackingMapProps {
  trips: Trip[]
  locations: Record<string, Location>
  onMarkerClick: (trip: Trip, location: Location) => void
}

const STALE_THRESHOLD_MS = 5 * 60 * 1000 // 5 minutes
const UPDATE_DEBOUNCE_MS = 300 // Reduced for better responsiveness
const MAX_MARKERS = 100 // Prevent performance issues
const ANIMATION_DURATION = 1000
const MIN_DISTANCE_TO_ANIMATE = 1 // meters

const LiveTrackingMap = memo(({ trips, locations, onMarkerClick }: LiveTrackingMapProps) => {
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Record<string, L.Marker>>({})
  const accuracyCirclesRef = useRef<Record<string, L.Circle>>({})
  const animationFramesRef = useRef<Record<string, number>>({})
  const [mapReady, setMapReady] = useState(false)
  const [autoCenter, setAutoCenter] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const isFirstLoadRef = useRef(true)
  const updateTimeoutRef = useRef<NodeJS.Timeout>()
  const isMountedRef = useRef(true)

  // Initialize map
  useEffect(() => {
    console.log('[LiveTrackingMap] Initialize map effect')
    if (typeof window === 'undefined' || mapRef.current) {
      console.log('[LiveTrackingMap] Skip init - window undefined or map exists')
      return
    }

    // Set mounted flag
    isMountedRef.current = true

    try {
      console.log('[LiveTrackingMap] Creating map...')
      const map = L.map('live-tracking-map', {
        zoomControl: true,
        attributionControl: true,
        preferCanvas: true, // Better performance for many markers
      }).setView([16.0544, 108.2022], 6)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
        minZoom: 5,
      }).addTo(map)

      mapRef.current = map
      console.log('[LiveTrackingMap] Map created successfully')
      setMapReady(true)
      setError(null)
    } catch (err) {
      console.error('[LiveTrackingMap] Failed to initialize map:', err)
      setError('Không thể khởi tạo bản đồ')
    }

    return () => {
      console.log('[LiveTrackingMap] Cleanup - unmounting')
      isMountedRef.current = false
      
      // Cancel all animation frames
      Object.values(animationFramesRef.current).forEach(frameId => {
        cancelAnimationFrame(frameId)
      })
      animationFramesRef.current = {}
      
      // Clear all markers and circles
      Object.values(markersRef.current).forEach(marker => marker.remove())
      Object.values(accuracyCirclesRef.current).forEach(circle => circle.remove())
      markersRef.current = {}
      accuracyCirclesRef.current = {}
      
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Check if location is stale
  const isLocationStale = useCallback((recordedAt: string): boolean => {
    try {
      const now = Date.now()
      const recordedTime = new Date(recordedAt).getTime()
      return isNaN(recordedTime) || now - recordedTime > STALE_THRESHOLD_MS
    } catch {
      return true
    }
  }, [])

  // Validate location data
  const isValidLocation = useCallback((location: Location | undefined): boolean => {
    if (!location) return false
    
    const { latitude, longitude } = location
    
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      !isNaN(latitude) &&
      !isNaN(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    )
  }, [])

  // Create truck icon with proper rotation handling
  const createTruckIcon = useCallback((heading: number | null | undefined, isStale: boolean) => {
    const rotation = typeof heading === 'number' && !isNaN(heading) ? heading : 0
    const color = isStale ? 'bg-gray-500' : 'bg-blue-600'
    const pulseColor = isStale ? 'bg-gray-500/20' : 'bg-blue-500/20'
    
    return L.divIcon({
      className: 'custom-truck-marker',
      html: `
        <div class="relative" style="width: 40px; height: 40px;">
          ${!isStale ? `<div class="absolute -inset-2 ${pulseColor} rounded-full animate-ping"></div>` : ''}
          <div class="relative w-10 h-10 ${color} rounded-full shadow-lg flex items-center justify-center border-4 border-white"
               style="transform: rotate(${rotation}deg); transform-origin: center;">
            <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 18.5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m1.5-9l1.96 2.5H17V9.5M6 18.5A1.5 1.5 0 014.5 17 1.5 1.5 0 016 15.5 1.5 1.5 0 017.5 17 1.5 1.5 0 016 18.5M20 8h-3V4H3c-1.11 0-2 .89-2 2v11h2a3 3 0 003 3 3 3 0 003-3h6a3 3 0 003 3 3 3 0 003-3h2v-5l-3-4z"/>
            </svg>
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    })
  }, [])

  // Create popup content
  const createPopupContent = useCallback((trip: Trip, location: Location, isStale: boolean) => {
    const staleWarning = isStale ? `
      <div class="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 text-xs px-2 py-1 rounded mb-2 flex items-center gap-1">
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
        </svg>
        Dữ liệu cũ (>5 phút)
      </div>
    ` : ''

    const accuracyInfo = location.accuracy && location.accuracy > 0 ? `
      <div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
        <span>Độ chính xác: ±${Math.round(location.accuracy)}m</span>
      </div>
    ` : ''

    return `
      <div class="p-2 min-w-[200px]">
        ${staleWarning}
        <div class="font-bold text-lg mb-2">${trip.trip_code}</div>
        <div class="text-sm space-y-1">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>${trip.driver?.full_name || 'Chưa có tài xế'}</span>
          </div>
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>${trip.vehicle?.license_plate || 'Chưa có xe'}</span>
          </div>
          ${location.speed !== null && location.speed !== undefined && !isNaN(location.speed) ? `
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>${Math.round(location.speed)} km/h</span>
            </div>
          ` : ''}
          ${accuracyInfo}
          <div class="text-xs text-gray-500 mt-2">
            ${new Date(location.recorded_at).toLocaleString('vi-VN')}
          </div>
        </div>
      </div>
    `
  }, [])

  // Animate marker movement
  const animateMarker = useCallback((
    tripId: string,
    marker: L.Marker,
    startLatLng: L.LatLng,
    endLatLng: L.LatLng
  ) => {
    // Cancel existing animation for this marker
    if (animationFramesRef.current[tripId]) {
      cancelAnimationFrame(animationFramesRef.current[tripId])
    }

    const startTime = Date.now()
    const deltaLat = endLatLng.lat - startLatLng.lat
    const deltaLng = endLatLng.lng - startLatLng.lng

    const animate = () => {
      if (!isMountedRef.current) return

      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1)
      
      // Easing function (ease-out cubic)
      const eased = 1 - Math.pow(1 - progress, 3)
      
      const lat = startLatLng.lat + deltaLat * eased
      const lng = startLatLng.lng + deltaLng * eased
      
      marker.setLatLng([lat, lng])
      
      if (accuracyCirclesRef.current[tripId]) {
        accuracyCirclesRef.current[tripId].setLatLng([lat, lng])
      }
      
      if (progress < 1) {
        animationFramesRef.current[tripId] = requestAnimationFrame(animate)
      } else {
        delete animationFramesRef.current[tripId]
      }
    }
    
    animationFramesRef.current[tripId] = requestAnimationFrame(animate)
  }, [])

  // Update markers
  const updateMarkers = useCallback(() => {
    console.log('[LiveTrackingMap] updateMarkers called')
    console.log('[LiveTrackingMap] mapRef.current:', !!mapRef.current)
    console.log('[LiveTrackingMap] mapReady:', mapReady)
    console.log('[LiveTrackingMap] isMountedRef.current:', isMountedRef.current)
    
    if (!mapRef.current || !mapReady || !isMountedRef.current) {
      console.warn('[LiveTrackingMap] Early return - conditions not met')
      return
    }

    console.log('[LiveTrackingMap] Proceeding with marker update')
    console.log('[LiveTrackingMap] trips:', trips.length)
    console.log('[LiveTrackingMap] locations:', Object.keys(locations).length, locations)

    try {
      const map = mapRef.current
      const currentTripIds = new Set(trips.slice(0, MAX_MARKERS).map(t => t.id))

      // Remove markers for trips that are no longer active OR have no valid location
      Object.keys(markersRef.current).forEach(tripId => {
        const hasValidLocation = isValidLocation(locations[tripId])
        
        console.log(`[LiveTrackingMap] Trip ${tripId}: hasValidLocation=${hasValidLocation}`)
        
        if (!currentTripIds.has(tripId) || !hasValidLocation) {
          // Cancel animation
          if (animationFramesRef.current[tripId]) {
            cancelAnimationFrame(animationFramesRef.current[tripId])
            delete animationFramesRef.current[tripId]
          }
          
          // Remove marker
          markersRef.current[tripId].remove()
          delete markersRef.current[tripId]
          
          // Remove accuracy circle
          if (accuracyCirclesRef.current[tripId]) {
            accuracyCirclesRef.current[tripId].remove()
            delete accuracyCirclesRef.current[tripId]
          }
        }
      })

      // Add/update markers for active trips with valid locations
      trips.slice(0, MAX_MARKERS).forEach(trip => {
        const location = locations[trip.id]
        
        console.log(`[LiveTrackingMap] Processing trip ${trip.id}:`, location)
        
        if (!isValidLocation(location)) {
          console.warn(`[LiveTrackingMap] Invalid location for trip ${trip.id}:`, location)
          return
        }

        console.log(`[LiveTrackingMap] Valid location for trip ${trip.id}: lat=${location.latitude}, lng=${location.longitude}`)

        const position: L.LatLngExpression = [location.latitude, location.longitude]
        const isStale = isLocationStale(location.recorded_at)

        if (markersRef.current[trip.id]) {
          // Update existing marker
          const marker = markersRef.current[trip.id]
          const currentLatLng = marker.getLatLng()
          const newLatLng = L.latLng(position)
          
          // Only update if position changed significantly
          const distance = currentLatLng.distanceTo(newLatLng)
          if (distance > MIN_DISTANCE_TO_ANIMATE) {
            animateMarker(trip.id, marker, currentLatLng, newLatLng)
          }
          
          // Update icon if heading or stale status changed
          const newIcon = createTruckIcon(location.heading, isStale)
          marker.setIcon(newIcon)
          
          // Update popup content
          const popupContent = createPopupContent(trip, location, isStale)
          marker.getPopup()?.setContent(popupContent)
          
          // Update accuracy circle
          if (location.accuracy && location.accuracy > 0) {
            if (accuracyCirclesRef.current[trip.id]) {
              accuracyCirclesRef.current[trip.id].setRadius(location.accuracy)
              accuracyCirclesRef.current[trip.id].setStyle({
                color: isStale ? '#6b7280' : '#3b82f6',
                fillColor: isStale ? '#6b7280' : '#3b82f6',
              })
            } else {
              const circle = L.circle(position, {
                radius: location.accuracy,
                color: isStale ? '#6b7280' : '#3b82f6',
                fillColor: isStale ? '#6b7280' : '#3b82f6',
                fillOpacity: 0.1,
                weight: 1,
              }).addTo(map)
              accuracyCirclesRef.current[trip.id] = circle
            }
          } else if (accuracyCirclesRef.current[trip.id]) {
            // Remove accuracy circle if no longer available
            accuracyCirclesRef.current[trip.id].remove()
            delete accuracyCirclesRef.current[trip.id]
          }
        } else {
          // Create new marker
          const truckIcon = createTruckIcon(location.heading, isStale)
          const marker = L.marker(position, { icon: truckIcon }).addTo(map)

          // Add popup
          const popupContent = createPopupContent(trip, location, isStale)
          marker.bindPopup(popupContent, {
            maxWidth: 300,
            className: 'custom-popup'
          })

          // Handle marker click
          marker.on('click', () => {
            onMarkerClick(trip, location)
          })

          markersRef.current[trip.id] = marker
          
          // Add accuracy circle if available
          if (location.accuracy && location.accuracy > 0) {
            const circle = L.circle(position, {
              radius: location.accuracy,
              color: isStale ? '#6b7280' : '#3b82f6',
              fillColor: isStale ? '#6b7280' : '#3b82f6',
              fillOpacity: 0.1,
              weight: 1,
            }).addTo(map)
            accuracyCirclesRef.current[trip.id] = circle
          }
        }
      })

      // Auto-fit bounds only on first load or when auto-center is enabled
      const markerPositions = Object.values(markersRef.current).map(m => m.getLatLng())
      if (markerPositions.length > 0 && (isFirstLoadRef.current || autoCenter)) {
        const bounds = L.latLngBounds(markerPositions)
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
        isFirstLoadRef.current = false
      }
    } catch (err) {
      console.error('Error updating markers:', err)
      setError('Lỗi cập nhật bản đồ')
    }
  }, [trips, locations, mapReady, onMarkerClick, autoCenter, isLocationStale, isValidLocation, createTruckIcon, createPopupContent, animateMarker])

  // Debounced effect for marker updates
  useEffect(() => {
    console.log('[LiveTrackingMap] useEffect triggered - mapReady:', mapReady, 'trips:', trips.length, 'locations:', Object.keys(locations).length)
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current)
    }

    updateTimeoutRef.current = setTimeout(() => {
      console.log('[LiveTrackingMap] Calling updateMarkers after debounce')
      updateMarkers()
    }, UPDATE_DEBOUNCE_MS)

    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current)
      }
    }
  }, [updateMarkers])

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <svg className="w-12 h-12 mx-auto text-red-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-700 dark:text-gray-300">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="relative w-full h-full">
        <div id="live-tracking-map" className="w-full h-full" />
        
        {/* Auto-center toggle button */}
        <div className="absolute top-4 right-4 z-[1000]">
          <button
            onClick={() => setAutoCenter(!autoCenter)}
            className={`px-4 py-2 rounded-lg shadow-lg font-medium text-sm transition-all flex items-center gap-2 ${
              autoCenter
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600'
            }`}
            title={autoCenter ? 'Tắt tự động căn giữa' : 'Bật tự động căn giữa'}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {autoCenter ? 'Tự động căn giữa' : 'Căn giữa thủ công'}
          </button>
        </div>

        {/* Marker count indicator */}
        {trips.length > MAX_MARKERS && (
          <div className="absolute bottom-4 left-4 z-[1000] bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 px-3 py-2 rounded-lg shadow-lg text-sm">
            Hiển thị {MAX_MARKERS}/{trips.length} chuyến
          </div>
        )}
      </div>
      <style jsx global>{`
        .custom-truck-marker {
          background: transparent;
          border: none;
        }
        .custom-popup .leaflet-popup-content-wrapper {
          border-radius: 12px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        }
        .custom-popup .leaflet-popup-content {
          margin: 0;
        }
        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
    </>
  )
})

LiveTrackingMap.displayName = 'LiveTrackingMap'

export default LiveTrackingMap;
