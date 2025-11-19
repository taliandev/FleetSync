'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

interface MapPickerProps {
  latitude: number
  longitude: number
  onLocationChange: (lat: number, lng: number) => void
  className?: string
}

export default function MapPicker({
  latitude,
  longitude,
  onLocationChange,
  className = '',
}: MapPickerProps) {
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const [address, setAddress] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    
    // Use default coordinates if not provided
    const defaultLat = latitude || 10.8231 // Ho Chi Minh City
    const defaultLng = longitude || 106.6297

    // Initialize map
    if (!mapRef.current) {
      const map = L.map('map-picker').setView([defaultLat, defaultLng], 13)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map)

      // Add marker
      const marker = L.marker([defaultLat, defaultLng], {
        draggable: true,
      }).addTo(map)

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        onLocationChange(pos.lat, pos.lng)
        reverseGeocode(pos.lat, pos.lng)
      })

      map.on('click', (e) => {
        marker.setLatLng(e.latlng)
        onLocationChange(e.latlng.lat, e.latlng.lng)
        reverseGeocode(e.latlng.lat, e.latlng.lng)
      })

      mapRef.current = map
      markerRef.current = marker

      // Initial reverse geocode
      if (defaultLat && defaultLng) {
        reverseGeocode(defaultLat, defaultLng)
      }
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (mapRef.current && markerRef.current && latitude && longitude) {
      markerRef.current.setLatLng([latitude, longitude])
      mapRef.current.setView([latitude, longitude])
    }
  }, [latitude, longitude])

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      setLoading(true)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
      const data = await response.json()
      setAddress(data.display_name || '')
    } catch (error) {
      console.error('Reverse geocode error:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude
          const lng = position.coords.longitude
          onLocationChange(lat, lng)
          if (mapRef.current && markerRef.current) {
            mapRef.current.setView([lat, lng], 15)
            markerRef.current.setLatLng([lat, lng])
            reverseGeocode(lat, lng)
          }
        },
        (error) => {
          console.error('Geolocation error:', error)
          alert('Không thể lấy vị trí hiện tại')
        }
      )
    } else {
      alert('Trình duyệt không hỗ trợ định vị')
    }
  }

  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold text-black dark:text-white">
          Chọn vị trí trên bản đồ
        </div>
        <button
          type="button"
          onClick={getCurrentLocation}
          className="px-3 py-1.5 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Vị trí hiện tại
        </button>
      </div>

      <div
        id="map-picker"
        className="w-full h-[400px] rounded-lg border border-gray-300 dark:border-white/20 overflow-hidden"
      />

      {address && (
        <div className="mt-3 p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Địa chỉ:</div>
          <div className="text-sm text-black dark:text-white">
            {loading ? 'Đang tải...' : address}
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Vĩ độ</label>
          <input
            type="number"
            value={latitude}
            onChange={(e) => onLocationChange(parseFloat(e.target.value) || 0, longitude)}
            step="0.000001"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Kinh độ</label>
          <input
            type="number"
            value={longitude}
            onChange={(e) => onLocationChange(latitude, parseFloat(e.target.value) || 0)}
            step="0.000001"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
          />
        </div>
      </div>

      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        💡 Click vào bản đồ hoặc kéo marker để chọn vị trí
      </p>
    </div>
  )
}
