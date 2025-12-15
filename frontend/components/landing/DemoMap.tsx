'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Demo vehicle locations in Vietnam
const demoVehicles = [
  { id: 1, lat: 21.0285, lng: 105.8542, name: 'Hà Nội', speed: 45, active: true },
  { id: 2, lat: 16.0544, lng: 108.2022, name: 'Đà Nẵng', speed: 60, active: true },
  { id: 3, lat: 10.8231, lng: 106.6297, name: 'TP.HCM', speed: 35, active: true },
  { id: 4, lat: 12.2388, lng: 109.1967, name: 'Nha Trang', speed: 0, active: false },
  { id: 5, lat: 20.8449, lng: 106.6881, name: 'Hải Phòng', speed: 50, active: true },
  { id: 6, lat: 11.9404, lng: 108.4583, name: 'Đà Lạt', speed: 40, active: true },
  { id: 7, lat: 15.8801, lng: 108.3380, name: 'Quảng Ngãi', speed: 0, active: false },
  { id: 8, lat: 13.7563, lng: 109.2177, name: 'Quy Nhơn', speed: 55, active: true },
]

export default function DemoMap() {
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.Marker[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || mapRef.current) return

    // Initialize map centered on Vietnam
    const map = L.map('demo-map', {
      zoomControl: false,
      attributionControl: false,
    }).setView([16.0544, 108.2022], 6)

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map)


    // Add demo markers
    demoVehicles.forEach((vehicle) => {
      const iconHtml = vehicle.active
        ? `
          <div class="relative">
            <div class="absolute -inset-2 bg-green-500/30 rounded-full animate-ping"></div>
            <div class="relative w-8 h-8 bg-green-600 rounded-full shadow-lg flex items-center justify-center border-2 border-white">
              <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18 18.5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m1.5-9l1.96 2.5H17V9.5M6 18.5A1.5 1.5 0 014.5 17 1.5 1.5 0 016 15.5 1.5 1.5 0 017.5 17 1.5 1.5 0 016 18.5M20 8h-3V4H3c-1.11 0-2 .89-2 2v11h2a3 3 0 003 3 3 3 0 003-3h6a3 3 0 003 3 3 3 0 003-3h2v-5l-3-4z"/>
              </svg>
            </div>
          </div>
        `
        : `
          <div class="relative w-8 h-8 bg-gray-600 rounded-full shadow-lg flex items-center justify-center border-2 border-white">
            <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 18.5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m1.5-9l1.96 2.5H17V9.5M6 18.5A1.5 1.5 0 014.5 17 1.5 1.5 0 016 15.5 1.5 1.5 0 017.5 17 1.5 1.5 0 016 18.5M20 8h-3V4H3c-1.11 0-2 .89-2 2v11h2a3 3 0 003 3 3 3 0 003-3h6a3 3 0 003 3 3 3 0 003-3h2v-5l-3-4z"/>
            </svg>
          </div>
        `

      const icon = L.divIcon({
        className: 'custom-demo-marker',
        html: iconHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      })

      const marker = L.marker([vehicle.lat, vehicle.lng], { icon }).addTo(map)

      const popupContent = `
        <div class="p-3 min-w-[180px]">
          <div class="font-bold text-base mb-2">${vehicle.name}</div>
          <div class="text-sm space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-gray-600">Trạng thái:</span>
              <span class="font-medium ${vehicle.active ? 'text-green-600' : 'text-gray-600'}">
                ${vehicle.active ? 'Đang di chuyển' : 'Dừng'}
              </span>
            </div>
            ${vehicle.active ? `
              <div class="flex items-center justify-between">
                <span class="text-gray-600">Tốc độ:</span>
                <span class="font-medium">${vehicle.speed} km/h</span>
              </div>
            ` : ''}
          </div>
        </div>
      `

      marker.bindPopup(popupContent, {
        className: 'custom-demo-popup',
      })

      markersRef.current.push(marker)
    })

    mapRef.current = map

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  return (
    <>
      <div id="demo-map" className="w-full h-full" />
      <style jsx global>{`
        .custom-demo-marker {
          background: transparent;
          border: none;
        }
        .custom-demo-popup .leaflet-popup-content-wrapper {
          border-radius: 12px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        }
        .custom-demo-popup .leaflet-popup-content {
          margin: 0;
        }
        .custom-demo-popup .leaflet-popup-tip {
          background: white;
        }
      `}</style>
    </>
  )
}
