'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface Location {
  id: string
  trip_id: string
  latitude: number
  longitude: number
  accuracy?: number
  speed?: number
  heading?: number
  recorded_at: string
}

interface Trip {
  id: string
  vehicle_id: string
  status: string
}

interface TrackingHistoryMapProps {
  locations: Location[]
  trip: Trip
}

export default function TrackingHistoryMap({ locations, trip }: TrackingHistoryMapProps) {
  const mapRef = useRef<L.Map | null>(null)
  const polylineRef = useRef<L.Polyline | null>(null)
  const markersRef = useRef<L.Marker[]>([])

  useEffect(() => {
    if (!mapRef.current) {
      // Initialize map
      const map = L.map('tracking-history-map', {
        center: [16.0544, 108.2022], // Vietnam center
        zoom: 6,
        zoomControl: true,
        attributionControl: true,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      mapRef.current = map
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !locations || locations.length === 0) return

    const map = mapRef.current

    // Clear existing polyline and markers
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current)
    }
    markersRef.current.forEach(marker => map.removeLayer(marker))
    markersRef.current = []

    // Create route line
    const latlngs: [number, number][] = locations.map(loc => [loc.latitude, loc.longitude])
    
    const polyline = L.polyline(latlngs, {
      color: '#3B82F6',
      weight: 4,
      opacity: 0.7,
      smoothFactor: 1,
    }).addTo(map)
    
    polylineRef.current = polyline

    // Add start marker (green)
    const startLocation = locations[0]
    const startIcon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background-color: #10B981;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
        ">
          A
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    })
    
    const startMarker = L.marker([startLocation.latitude, startLocation.longitude], {
      icon: startIcon,
    }).addTo(map)
    
    startMarker.bindPopup(`
      <div style="min-width: 200px;">
        <strong style="color: #10B981;">Điểm bắt đầu</strong><br/>
        <small>${new Date(startLocation.recorded_at).toLocaleString('vi-VN')}</small><br/>
        ${startLocation.speed ? `Tốc độ: ${startLocation.speed.toFixed(1)} km/h<br/>` : ''}
        Tọa độ: ${startLocation.latitude.toFixed(6)}, ${startLocation.longitude.toFixed(6)}
      </div>
    `)
    
    markersRef.current.push(startMarker)

    // Add end marker (red)
    const endLocation = locations[locations.length - 1]
    const endIcon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background-color: #EF4444;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
        ">
          B
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    })
    
    const endMarker = L.marker([endLocation.latitude, endLocation.longitude], {
      icon: endIcon,
    }).addTo(map)
    
    endMarker.bindPopup(`
      <div style="min-width: 200px;">
        <strong style="color: #EF4444;">Điểm kết thúc</strong><br/>
        <small>${new Date(endLocation.recorded_at).toLocaleString('vi-VN')}</small><br/>
        ${endLocation.speed ? `Tốc độ: ${endLocation.speed.toFixed(1)} km/h<br/>` : ''}
        Tọa độ: ${endLocation.latitude.toFixed(6)}, ${endLocation.longitude.toFixed(6)}
      </div>
    `)
    
    markersRef.current.push(endMarker)

    // Add waypoint markers (every 10th point for performance)
    const step = Math.max(1, Math.floor(locations.length / 20))
    for (let i = step; i < locations.length - 1; i += step) {
      const loc = locations[i]
      
      const waypointIcon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            background-color: #6B7280;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 1px 4px rgba(0,0,0,0.3);
          "></div>
        `,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      })
      
      const marker = L.marker([loc.latitude, loc.longitude], {
        icon: waypointIcon,
      }).addTo(map)
      
      marker.bindPopup(`
        <div style="min-width: 180px;">
          <strong>Điểm trung gian</strong><br/>
          <small>${new Date(loc.recorded_at).toLocaleString('vi-VN')}</small><br/>
          ${loc.speed ? `Tốc độ: ${loc.speed.toFixed(1)} km/h<br/>` : ''}
          ${loc.accuracy ? `Độ chính xác: ${loc.accuracy.toFixed(0)}m<br/>` : ''}
        </div>
      `)
      
      markersRef.current.push(marker)
    }

    // Fit map to show entire route
    map.fitBounds(polyline.getBounds(), {
      padding: [50, 50],
      maxZoom: 15,
    })

  }, [locations])

  return (
    <div className="relative w-full h-full">
      <div id="tracking-history-map" className="w-full h-full" />
      
      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg shadow-lg p-3 z-[1000]">
        <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Chú thích</div>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-white"></div>
            <span className="text-gray-600 dark:text-gray-400">Điểm bắt đầu</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-white"></div>
            <span className="text-gray-600 dark:text-gray-400">Điểm kết thúc</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-500 border-2 border-white"></div>
            <span className="text-gray-600 dark:text-gray-400">Điểm trung gian</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-1 bg-blue-500"></div>
            <span className="text-gray-600 dark:text-gray-400">Lộ trình</span>
          </div>
        </div>
      </div>
    </div>
  )
}
