'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { DEMO_VEHICLES } from '@/lib/constants/demo-data'

export default function DemoMap() {
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.Marker[]>([])
  const [isMapActive, setIsMapActive] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || mapRef.current) return

    // Initialize map centered on Vietnam
    const map = L.map('demo-map', {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false, // Disable scroll zoom by default
      doubleClickZoom: true,
      touchZoom: true,
      dragging: true,
    }).setView([16.0544, 108.2022], 6)

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map)


    // Add demo markers
    DEMO_VEHICLES.forEach((vehicle) => {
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

  const handleMapDoubleClick = () => {
    setIsMapActive(true)
    if (mapRef.current) {
      mapRef.current.scrollWheelZoom.enable()
    }
  }

  const handleOverlayDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    handleMapDoubleClick()
  }

  return (
    <>
      <div className="relative w-full h-full">
        <div id="demo-map" className="w-full h-full" />
        
        {/* Overlay to prevent accidental scroll zoom */}
        {!isMapActive && (
          <div 
            className="absolute inset-0 bg-transparent cursor-pointer z-[400] flex items-center justify-center group"
            onDoubleClick={handleOverlayDoubleClick}
          >
            <div className="bg-black/80 backdrop-blur-sm px-6 py-3 rounded-full border border-white/20 text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                </svg>
                Double-click to interact with map
              </div>
            </div>
          </div>
        )}
      </div>
      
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
