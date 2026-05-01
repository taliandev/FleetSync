'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix for default marker icons
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

const DefaultIcon = L.icon({
  iconUrl: icon.src,
  shadowUrl: iconShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

L.Marker.prototype.options.icon = DefaultIcon

interface TripDetailMapProps {
  trip: any
  locations: Array<{
    latitude: number
    longitude: number
    recorded_at: string
    speed?: number
  }>
}

function MapBounds({ bounds }: { bounds: L.LatLngBounds }) {
  const map = useMap()
  useEffect(() => {
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [bounds, map])
  return null
}

export default function TripDetailMap({ trip, locations }: TripDetailMapProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-full h-full rounded-lg bg-gray-100 dark:bg-zinc-800 flex items-center justify-center">
        <p className="text-gray-500 dark:text-gray-400">Đang tải bản đồ...</p>
      </div>
    )
  }

  // Collect all points for bounds
  const allPoints: [number, number][] = []
  
  // Add warehouses
  if (trip.origin_warehouse?.latitude && trip.origin_warehouse?.longitude) {
    allPoints.push([trip.origin_warehouse.latitude, trip.origin_warehouse.longitude])
  }
  if (trip.destination_warehouse?.latitude && trip.destination_warehouse?.longitude) {
    allPoints.push([trip.destination_warehouse.latitude, trip.destination_warehouse.longitude])
  }
  
  // Add GPS locations
  locations.forEach(loc => {
    allPoints.push([loc.latitude, loc.longitude])
  })



  // Create custom icons
  const originIcon = L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: #F2C94C;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      "></div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })

  const destinationIcon = L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: #1ED760;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      ">🏁</div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })

  const currentIcon = L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: #FF5555;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        animation: pulse 2s infinite;
      "></div>
      <style>
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
      </style>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })

  // GPS path coordinates
  const pathCoordinates: [number, number][] = locations.map(loc => [loc.latitude, loc.longitude])

  // Calculate center and bounds
  const center: [number, number] = allPoints.length > 0
    ? [
        allPoints.reduce((sum, p) => sum + p[0], 0) / allPoints.length,
        allPoints.reduce((sum, p) => sum + p[1], 0) / allPoints.length,
      ]
    : [16.0544, 108.2022] // Default to Vietnam center

  const bounds = allPoints.length > 0 ? L.latLngBounds(allPoints) : undefined

  console.log('[TripDetailMap] Rendering map with:', {
    locationsCount: locations.length,
    allPointsCount: allPoints.length,
    center,
    hasBounds: !!bounds,
  })

  return (
    <div className="w-full h-full rounded-lg overflow-hidden">
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        maxBoundsViscosity={1.0}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Auto-fit bounds */}
        {bounds && <MapBounds bounds={bounds} />}

        {/* Origin Warehouse */}
        {trip.origin_warehouse?.latitude && trip.origin_warehouse?.longitude && (
          <Marker
            position={[trip.origin_warehouse.latitude, trip.origin_warehouse.longitude]}
            icon={originIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm">Kho đi</h3>
                <p className="text-xs text-gray-600 mt-1">{trip.origin_warehouse.name}</p>
                {trip.origin_warehouse.address && (
                  <p className="text-xs text-gray-500 mt-1">{trip.origin_warehouse.address}</p>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Destination Warehouse */}
        {trip.destination_warehouse?.latitude && trip.destination_warehouse?.longitude && (
          <Marker
            position={[trip.destination_warehouse.latitude, trip.destination_warehouse.longitude]}
            icon={destinationIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm">Kho đến</h3>
                <p className="text-xs text-gray-600 mt-1">{trip.destination_warehouse.name}</p>
                {trip.destination_warehouse.address && (
                  <p className="text-xs text-gray-500 mt-1">{trip.destination_warehouse.address}</p>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* GPS Path */}
        {pathCoordinates.length > 1 && (
          <Polyline
            positions={pathCoordinates}
            pathOptions={{
              color: '#F2C94C',
              weight: 4,
              opacity: 0.8,
            }}
          />
        )}

        {/* Current Location (Latest GPS point) */}
        {locations.length > 0 && (
          <Marker
            position={[locations[locations.length - 1].latitude, locations[locations.length - 1].longitude]}
            icon={currentIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm">Vị trí hiện tại</h3>
                <p className="text-xs text-gray-600 mt-1">
                  Cập nhật: {new Date(locations[locations.length - 1].recorded_at).toLocaleString('vi-VN')}
                </p>
                {locations[locations.length - 1].speed && (
                  <p className="text-xs text-gray-500 mt-1">
                    Tốc độ: {(locations[locations.length - 1].speed! * 3.6).toFixed(1)} km/h
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
