'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { VIETNAM_BOUNDS, VIETNAM_CENTER, ZOOM_LEVELS } from '@/lib/vietnam-map-config'

// Fix for default marker icons in Next.js
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

const DefaultIcon = L.icon({
  iconUrl: icon.src,
  shadowUrl: iconShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

L.Marker.prototype.options.icon = DefaultIcon

interface MapViewProps {
  trips: any[]
  gpsLocations?: Array<{
    id: string
    trip_id: string
    latitude: number
    longitude: number
    recorded_at: string
  }>
}

// Component to update map center when trips change
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom())
  }, [center, map])
  return null
}

export default function MapView({ trips, gpsLocations = [] }: MapViewProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Default center to Vietnam center
  const defaultCenter: [number, number] = [VIETNAM_CENTER.lat, VIETNAM_CENTER.lng]
  
  // Get active trips with GPS locations
  const activeTrips = trips.filter((trip) => trip.status === 'in_progress')
  
  // Get latest GPS location for each active trip
  const tripMarkers = activeTrips.map((trip) => {
    const locations = gpsLocations.filter((loc) => loc.trip_id === trip.id)
    const latestLocation = locations.length > 0 
      ? locations.sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0]
      : null

    return {
      trip,
      location: latestLocation,
    }
  }).filter((item) => item.location !== null)

  // Calculate center based on active trips or use default
  const mapCenter: [number, number] = tripMarkers.length > 0
    ? [
        tripMarkers.reduce((sum, item) => sum + item.location!.latitude, 0) / tripMarkers.length,
        tripMarkers.reduce((sum, item) => sum + item.location!.longitude, 0) / tripMarkers.length,
      ]
    : defaultCenter

  if (!mounted) {
    return (
      <div className="w-full h-full rounded-lg bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Đang tải bản đồ...</p>
      </div>
    )
  }

  return (
    <div className="w-full h-full rounded-lg overflow-hidden">
      <MapContainer
        center={mapCenter}
        zoom={ZOOM_LEVELS.country}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        minZoom={ZOOM_LEVELS.min}
        maxZoom={ZOOM_LEVELS.max}
        maxBounds={VIETNAM_BOUNDS.leaflet}
        maxBoundsViscosity={1.0}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapUpdater center={mapCenter} />

        {tripMarkers.map(({ trip, location }) => {
          if (!location) return null

          // Different colors based on trip status
          const getMarkerColor = (status: string) => {
            switch (status) {
              case 'in_progress':
                return '#10b981' // green
              case 'assigned':
                return '#f59e0b' // amber
              default:
                return '#6b7280' // gray
            }
          }

          const customIcon = L.divIcon({
            className: 'custom-marker',
            html: `
              <div style="
                background-color: ${getMarkerColor(trip.status)};
                width: 20px;
                height: 20px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
              "></div>
            `,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          })

          return (
            <Marker
              key={trip.id}
              position={[location.latitude, location.longitude]}
              icon={customIcon}
            >
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold text-sm">{trip.trip_code}</h3>
                  <p className="text-xs text-gray-600 mt-1">
                    Trạng thái: {trip.status === 'in_progress' ? 'Đang thực hiện' : trip.status}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Cập nhật: {new Date(location.recorded_at).toLocaleString('vi-VN')}
                  </p>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
