'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix Leaflet default marker icon in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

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
  console.log('MapPicker component rendered with props:', { latitude, longitude })
  
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const [address, setAddress] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [locationMethod, setLocationMethod] = useState<'search' | 'map' | 'current' | 'manual'>('map')
  const [showMapModal, setShowMapModal] = useState(false)
  const [tempLocation, setTempLocation] = useState({ lat: latitude, lng: longitude })

  useEffect(() => {
    console.log('MapPicker useEffect running, window:', typeof window)
    if (typeof window === 'undefined' || !showMapModal) return
    
    // Use default coordinates if not provided
    const defaultLat = tempLocation.lat || 10.8231 // Ho Chi Minh City
    const defaultLng = tempLocation.lng || 106.6297
    console.log('Default coordinates:', defaultLat, defaultLng)

    // Initialize map
    if (!mapRef.current) {
      console.log('Initializing map...')
      
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        const mapElement = document.getElementById('map-picker')
        if (!mapElement) {
          console.error('Map element not found')
          return
        }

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
          console.log('Marker dragged to:', pos)
          setTempLocation({ lat: pos.lat, lng: pos.lng })
          reverseGeocode(pos.lat, pos.lng)
        })

        map.on('click', (e) => {
          console.log('Map clicked at:', e.latlng)
          marker.setLatLng(e.latlng)
          setTempLocation({ lat: e.latlng.lat, lng: e.latlng.lng })
          reverseGeocode(e.latlng.lat, e.latlng.lng)
        })

        mapRef.current = map
        markerRef.current = marker
        console.log('Map initialized successfully')

        // Initial reverse geocode
        if (defaultLat && defaultLng) {
          reverseGeocode(defaultLat, defaultLng)
        }
      }, 100)
    }

    return () => {
      if (mapRef.current) {
        console.log('Cleaning up map')
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [showMapModal])

  useEffect(() => {
    if (mapRef.current && markerRef.current && latitude && longitude) {
      markerRef.current.setLatLng([latitude, longitude])
      mapRef.current.setView([latitude, longitude], 13)
      setTempLocation({ lat: latitude, lng: longitude })
      reverseGeocode(latitude, longitude)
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

        {/* Current Location Display */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-white/10 mb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Địa chỉ đã chọn:</div>
              <div className="text-sm text-gray-900 dark:text-white break-words">
                {address || 'Chưa chọn vị trí'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Tọa độ: {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                console.log('Opening map modal')
                setTempLocation({ lat: latitude, lng: longitude })
                setShowMapModal(true)
              }}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              Chọn trên bản đồ
            </button>
          </div>
        </div>
      </div>

      {/* Map Modal */}
      {showMapModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-start sm:items-center justify-center overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-xl w-full max-w-5xl m-2 sm:m-4 flex flex-col shadow-2xl max-h-[calc(100vh-1rem)] sm:max-h-[calc(100vh-2rem)]">
            {/* Modal Header */}
            <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between flex-shrink-0">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Chọn vị trí kho
              </h3>
              <button
                onClick={() => {
                  setShowMapModal(false)
                  if (mapRef.current) {
                    mapRef.current.remove()
                    mapRef.current = null
                  }
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-2 sm:p-4 border-b border-gray-200 dark:border-white/10 flex-shrink-0">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchAddress()}
                  placeholder="Tìm địa chỉ..."
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={searchAddress}
                    disabled={searching}
                    className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {searching ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    )}
                    <span className="hidden sm:inline">Tìm</span>
                  </button>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={loading}
                    className="px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                    title="Vị trí hiện tại"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    <span className="hidden sm:inline">Vị trí</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Map - Takes remaining space */}
            <div className="flex-1 relative min-h-[250px] overflow-hidden">
              <div id="map-picker" className="absolute inset-0 w-full h-full" />
            </div>

            {/* Address Display & Actions - Scrollable if needed */}
            <div className="p-2 sm:p-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-gray-900/50 flex-shrink-0 max-h-[40vh] overflow-y-auto">
              {address && (
                <div className="mb-2 sm:mb-3 p-2 sm:p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">📍 Địa chỉ:</div>
                      <div className="text-xs sm:text-sm font-medium text-blue-900 dark:text-blue-100 mb-1 break-words">{address}</div>
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-mono">
                        {tempLocation.lat.toFixed(6)}, {tempLocation.lng.toFixed(6)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Helper Text - Compact on mobile */}
              <div className="mb-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="text-xs text-yellow-800 dark:text-yellow-200">
                    Click bản đồ hoặc kéo marker để chọn vị trí
                  </div>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowMapModal(false)
                    if (mapRef.current) {
                      mapRef.current.remove()
                      mapRef.current = null
                    }
                  }}
                  className="px-4 sm:px-6 py-2 sm:py-2.5 border border-gray-300 dark:border-white/20 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors font-medium"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    console.log('Confirming location:', tempLocation)
                    onLocationChange(tempLocation.lat, tempLocation.lng)
                    if (address && onAddressChange) {
                      onAddressChange(address)
                    }
                    setShowMapModal(false)
                    if (mapRef.current) {
                      mapRef.current.remove()
                      mapRef.current = null
                    }
                  }}
                  disabled={!address}
                  className="px-4 sm:px-8 py-2 sm:py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 text-sm font-semibold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
