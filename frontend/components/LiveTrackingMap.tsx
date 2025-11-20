'use client'

import { useEffect, useRef, useState } from 'react'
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

export default function LiveTrackingMap({ trips, locations, onMarkerClick }: LiveTrackingMapProps) {
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Record<string, L.Marker>>({})
  const [mapReady, setMapReady] = useState(false)

  // Initialize map
  useEffect(() => {
    if (typeof window === 'undefined' || mapRef.current) return

    const map = L.map('live-tracking-map').setView([16.0544, 108.2022], 6) // Vietnam center

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map
    setMapReady(true)

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  // Update markers when locations change
  useEffect(() => {
    if (!mapRef.current || !mapReady) return

    const map = mapRef.current
    const currentTripIds = new Set(trips.map(t => t.id))

    // Remove markers for trips that are no longer active
    Object.keys(markersRef.current).forEach(tripId => {
      if (!currentTripIds.has(tripId)) {
        markersRef.current[tripId].remove()
        delete markersRef.current[tripId]
      }
    })

    // Add/update markers for active trips with locations
    trips.forEach(trip => {
      const location = locations[trip.id]
      if (!location || !location.latitude || !location.longitude) return

      const position: L.LatLngExpression = [location.latitude, location.longitude]

      if (markersRef.current[trip.id]) {
        // Update existing marker
        const marker = markersRef.current[trip.id]
        marker.setLatLng(position)
        
        // Update rotation if heading is available
        if (location.heading !== null && location.heading !== undefined) {
          const icon = marker.getElement()
          if (icon) {
            icon.style.transform = `rotate(${location.heading}deg)`
          }
        }
      } else {
        // Create new marker with custom icon
        const truckIcon = L.divIcon({
          className: 'custom-truck-marker',
          html: `
            <div class="relative">
              <div class="absolute -inset-2 bg-blue-500/20 rounded-full animate-ping"></div>
              <div class="relative w-10 h-10 bg-blue-600 rounded-full shadow-lg flex items-center justify-center border-4 border-white"
                   style="transform: rotate(${location.heading || 0}deg)">
                <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18 18.5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m1.5-9l1.96 2.5H17V9.5M6 18.5A1.5 1.5 0 014.5 17 1.5 1.5 0 016 15.5 1.5 1.5 0 017.5 17 1.5 1.5 0 016 18.5M20 8h-3V4H3c-1.11 0-2 .89-2 2v11h2a3 3 0 003 3 3 3 0 003-3h6a3 3 0 003 3 3 3 0 003-3h2v-5l-3-4z"/>
                </svg>
              </div>
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        })

        const marker = L.marker(position, { icon: truckIcon }).addTo(map)

        // Add popup
        const popupContent = `
          <div class="p-2 min-w-[200px]">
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
              ${location.speed ? `
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>${Math.round(location.speed)} km/h</span>
                </div>
              ` : ''}
              <div class="text-xs text-gray-500 mt-2">
                ${new Date(location.recorded_at).toLocaleString('vi-VN')}
              </div>
            </div>
            <button 
              onclick="window.dispatchEvent(new CustomEvent('trip-marker-click', { detail: { tripId: '${trip.id}' } }))"
              class="mt-3 w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Xem chi tiết
            </button>
          </div>
        `

        marker.bindPopup(popupContent, {
          maxWidth: 300,
          className: 'custom-popup'
        })

        // Handle marker click
        marker.on('click', () => {
          onMarkerClick(trip, location)
        })

        markersRef.current[trip.id] = marker
      }
    })

    // Auto-fit bounds if there are markers
    const markerPositions = Object.values(markersRef.current).map(m => m.getLatLng())
    if (markerPositions.length > 0) {
      const bounds = L.latLngBounds(markerPositions)
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
    }
  }, [trips, locations, mapReady, onMarkerClick])

  return (
    <>
      <div id="live-tracking-map" className="w-full h-full" />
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
      `}</style>
    </>
  )
}
