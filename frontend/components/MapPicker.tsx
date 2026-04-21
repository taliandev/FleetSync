'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

interface MapPickerProps {
  latitude: number
  longitude: number
  onLocationChange: (lat: number, lng: number) => void
  onAddressChange?: (address: string) => void
  className?: string
}

export default function MapPicker({
  latitude,
  longitude,
  onLocationChange,
  onAddressChange,
  className = '',
}: MapPickerProps) {
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const [address, setAddress] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [locationMethod, setLocationMethod] = useState<'search' | 'map' | 'current' | 'manual'>('map')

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
      const displayAddress = data.display_name || ''
      setAddress(displayAddress)
      if (onAddressChange) {
        onAddressChange(displayAddress)
      }
    } catch (error) {
      console.error('Reverse geocode error:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchAddress = async () => {
    if (!searchQuery.trim()) {
      alert('Vui lòng nhập địa chỉ cần tìm')
      return
    }

    try {
      setSearching(true)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=vn&limit=1`
      )
      const data = await response.json()
      
      if (data && data.length > 0) {
        const result = data[0]
        const lat = parseFloat(result.lat)
        const lng = parseFloat(result.lon)
        
        onLocationChange(lat, lng)
        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([lat, lng], 15)
          markerRef.current.setLatLng([lat, lng])
        }
        setAddress(result.display_name)
        if (onAddressChange) {
          onAddressChange(result.display_name)
        }
        setLocationMethod('search')
      } else {
        alert('Không tìm thấy địa chỉ. Vui lòng thử lại với địa chỉ khác.')
      }
    } catch (error) {
      console.error('Geocode error:', error)
      alert('Lỗi khi tìm kiếm địa chỉ')
    } finally {
      setSearching(false)
    }
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      setLoading(true)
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
          setLocationMethod('current')
          setLoading(false)
        },
        (error) => {
          console.error('Geolocation error:', error)
          alert('Không thể lấy vị trí hiện tại. Vui lòng kiểm tra quyền truy cập vị trí.')
          setLoading(false)
        }
      )
    } else {
      alert('Trình duyệt không hỗ trợ định vị')
    }
  }

  return (
    <div className={className}>
      <div className="mb-3">
        <div className="text-sm font-semibold text-black dark:text-white mb-3">
          📍 Vị trí kho
        </div>

        {/* Search Address */}
        <div className="mb-3">
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1.5 block">
            🔍 Nhập địa chỉ (VD: 123 Nguyễn Huệ, Quận 1, TP.HCM)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchAddress()}
              placeholder="Nhập địa chỉ để tìm kiếm..."
              className="flex-1 px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={searchAddress}
              disabled={searching}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {searching ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Tìm...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Tìm
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={getCurrentLocation}
            disabled={loading}
            className="flex-1 px-3 py-2 text-sm bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Dùng vị trí hiện tại
          </button>
          <button
            type="button"
            onClick={() => {
              setLocationMethod('map')
              if (mapRef.current) {
                mapRef.current.invalidateSize()
              }
            }}
            className="flex-1 px-3 py-2 text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            Chọn trên bản đồ
          </button>
        </div>
      </div>

      {/* Map */}
      <div
        id="map-picker"
        className="w-full h-[400px] rounded-lg border border-gray-300 dark:border-white/20 overflow-hidden mb-3"
      />

      {/* Address Display */}
      {address && (
        <div className="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div className="flex-1">
              <div className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">Địa chỉ đã chọn:</div>
              <div className="text-sm text-blue-900 dark:text-blue-100">
                {loading ? 'Đang tải...' : address}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Coordinates */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Vĩ độ (Latitude)</label>
          <input
            type="number"
            value={latitude}
            onChange={(e) => {
              const newLat = parseFloat(e.target.value) || 0
              onLocationChange(newLat, longitude)
              setLocationMethod('manual')
              if (mapRef.current && markerRef.current) {
                mapRef.current.setView([newLat, longitude], 15)
                markerRef.current.setLatLng([newLat, longitude])
                reverseGeocode(newLat, longitude)
              }
            }}
            step="0.000001"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Kinh độ (Longitude)</label>
          <input
            type="number"
            value={longitude}
            onChange={(e) => {
              const newLng = parseFloat(e.target.value) || 0
              onLocationChange(latitude, newLng)
              setLocationMethod('manual')
              if (mapRef.current && markerRef.current) {
                mapRef.current.setView([latitude, newLng], 15)
                markerRef.current.setLatLng([latitude, newLng])
                reverseGeocode(latitude, newLng)
              }
            }}
            step="0.000001"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Help Text */}
      <div className="p-3 bg-gray-50 dark:bg-black/30 rounded-lg border border-gray-200 dark:border-white/10">
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div className="flex items-start gap-2">
            <span className="text-blue-500">💡</span>
            <span>Click vào bản đồ hoặc kéo marker để chọn vị trí chính xác</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-green-500">📍</span>
            <span>Dùng "Vị trí hiện tại" nếu bạn đang ở kho cần thêm</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-purple-500">🔍</span>
            <span>Tìm kiếm địa chỉ cho kho ở vùng khác (HN, SG, Đà Nẵng...)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
