'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { getTrips, getTripLastLocation, WS_URL } from '@/lib/api'
import dynamic from 'next/dynamic'

// Dynamically import map component to avoid SSR issues
const LiveTrackingMap = dynamic(() => import('@/components/LiveTrackingMap'), { ssr: false })

export default function DispatchLiveTrackingPage() {
  const [trips, setTrips] = useState<any[]>([])
  const [activeTrips, setActiveTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [authToken, setAuthToken] = useState<string | null>(null)
  const [latestLocations, setLatestLocations] = useState<Record<string, any>>({})
  const socketsRef = useRef<Record<string, WebSocket>>({})
  const wsBase = useMemo(() => WS_URL.replace(/\/$/, ''), [])
  const [selectedTrip, setSelectedTrip] = useState<any>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    // Cookies are sent automatically with credentials: 'include'
    setAuthToken('cookie-based')
  }, [])

  useEffect(() => {
    loadTrips()
    // Refresh list periodically
    const interval = setInterval(loadTrips, 30000)
    return () => {
      clearInterval(interval)
      Object.values(socketsRef.current).forEach((socket) => socket.close())
    }
  }, [])

  useEffect(() => {
    if (!authToken) return

    const activeIds = new Set(activeTrips.map((trip) => trip.id))

    // Close sockets for trips no longer active
    Object.entries(socketsRef.current).forEach(([tripId, socket]) => {
      if (!activeIds.has(tripId)) {
        socket.close()
        delete socketsRef.current[tripId]
        setLatestLocations((prev) => {
          const next = { ...prev }
          delete next[tripId]
          return next
        })
      }
    })

    // Establish WebSocket connections for active trips
    activeTrips.forEach((trip) => {
      if (socketsRef.current[trip.id]) {
        return
      }

      console.log(`[LiveTracking] Connecting WebSocket for trip ${trip.id}`)
      const ws = new WebSocket(`${wsBase}/ws/trips/${trip.id}/stream?token=${encodeURIComponent(authToken)}`)
      socketsRef.current[trip.id] = ws

      ws.onopen = () => {
        console.log(`[LiveTracking] WebSocket connected for trip ${trip.id}`)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log(`[LiveTracking] RAW message for trip ${trip.id}:`, JSON.stringify(data, null, 2))
          
          if (data?.type === 'trip_location') {
            // Backend sends BOTH formats:
            // 1. Nested: {payload: {latitude, longitude}}  <- WebSocket realtime
            // 2. Flat: {latitude, longitude}               <- Initial load from Redis/DB
            const payload = data.payload || data
            
            const location = {
              id: `${trip.id}-${Date.now()}`,
              trip_id: data.trip_id,
              latitude: payload.latitude,
              longitude: payload.longitude,
              speed: payload.speed ?? null,
              heading: payload.heading ?? null,
              accuracy: payload.accuracy ?? null,
              recorded_at: data.recorded_at,
            }
            console.log(`[LiveTracking] Parsed location:`, location)
            console.log(`[LiveTracking] Is valid? lat=${location.latitude}, lng=${location.longitude}`)
            
            setLatestLocations((prev) => {
              const updated = {
                ...prev,
                [trip.id]: location,
              }
              console.log(`[LiveTracking] Updated locations state:`, updated)
              return updated
            })
          } else {
            console.warn(`[LiveTracking] Unknown message type:`, data?.type)
          }
        } catch (error) {
          console.error('[LiveTracking] Failed to parse tracking message', error, event.data)
        }
      }

      ws.onerror = (error) => {
        console.error(`[LiveTracking] WebSocket error for trip ${trip.id}`, error)
      }

      ws.onclose = (event) => {
        console.log(`[LiveTracking] WebSocket closed for trip ${trip.id}`, event.code, event.reason)
        delete socketsRef.current[trip.id]
      }
    })
  }, [activeTrips, authToken, wsBase])

  const loadTrips = async () => {
    try {
      const data = await getTrips()
      setTrips(data || [])
      // Filter active trips (in_progress)
      const active = (data || []).filter((t: any) => t.status === 'in_progress')
      setActiveTrips(active)
      if (active.length === 0) {
        setLatestLocations({})
        return
      }

      const updates: Record<string, any> = {}
      await Promise.all(
        active.map(async (trip: any) => {
          try {
            console.log(`[LiveTracking] Loading last location for trip ${trip.id}`)
            const location = await getTripLastLocation(trip.id)
            console.log(`[LiveTracking] Last location for trip ${trip.id}:`, location)
            if (location) {
              updates[trip.id] = location
            }
          } catch (error) {
            console.error(`[LiveTracking] Failed to load last location for trip ${trip.id}`, error)
          }
        })
      )

      console.log(`[LiveTracking] Initial locations loaded:`, updates)
      console.log(`[LiveTracking] Location details:`, Object.entries(updates).map(([tripId, loc]) => ({
        tripId,
        lat: loc.latitude,
        lng: loc.longitude,
        isValid: loc.latitude !== 0 && loc.longitude !== 0 && 
                loc.latitude >= -90 && loc.latitude <= 90 &&
                loc.longitude >= -180 && loc.longitude <= 180
      })))
      
      if (Object.keys(updates).length > 0) {
        setLatestLocations((prev) => ({ ...prev, ...updates }))
      }
    } catch (error) {
      console.error('Failed to load trips:', error)
      setTrips([])
      setActiveTrips([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-white">Theo dõi trực tiếp</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Vị trí xe và tài xế theo thời gian thực
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {activeTrips.length} chuyến đang thực hiện
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 h-[600px] overflow-hidden">
              <LiveTrackingMap 
                trips={activeTrips} 
                locations={latestLocations}
                onMarkerClick={(trip, location) => {
                  setSelectedTrip({ ...trip, location })
                  setShowModal(true)
                }}
              />
            </div>
          </div>

          <div className="space-y-4">
            {/* Active Trips */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-black dark:text-white">Chuyến đang thực hiện</h3>
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded-full">
                    {activeTrips.length}
                  </span>
                </div>
              </div>
              <div className="p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white"></div>
                  </div>
                ) : activeTrips.length === 0 ? (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Chưa có chuyến nào đang thực hiện</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {activeTrips.map((trip) => {
                      const location = latestLocations[trip.id]
                      return (
                        <div
                          key={trip.id}
                          onClick={() => window.location.href = `/dispatch/trips/${trip.id}`}
                          className="p-4 border border-gray-200 dark:border-white/10 rounded-lg cursor-pointer transition-all hover:shadow-md hover:bg-gray-50 dark:hover:bg-white/5"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <p className="font-semibold text-black dark:text-white">{trip.trip_code}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {trip.driver?.full_name || 'Chưa có tài xế'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                              <span className="text-xs font-medium">Live</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mb-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="truncate">
                              {trip.origin_warehouse?.name} → {trip.destination_warehouse?.name}
                            </span>
                          </div>

                          {location && (
                            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-white/5">
                              {location.speed && (
                                <span className="flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                  </svg>
                                  {Math.round(location.speed)} km/h
                                </span>
                              )}
                              <span>
                                {new Date(location.recorded_at).toLocaleTimeString('vi-VN', { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* All Trips */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-black dark:text-white">Tất cả chuyến</h3>
                  <span className="px-2 py-1 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 text-xs font-medium rounded-full">
                    {trips?.length || 0}
                  </span>
                </div>
              </div>
              <div className="p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white"></div>
                  </div>
                ) : !trips || trips.length === 0 ? (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Chưa có chuyến nào</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {trips.slice(0, 15).map((trip) => {
                      const statusColors: Record<string, string> = {
                        pending: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300',
                        assigned: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
                        in_progress: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
                        completed: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
                        cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
                      }
                      const statusLabels: Record<string, string> = {
                        pending: 'Chờ xử lý',
                        assigned: 'Đã gán',
                        in_progress: 'Đang thực hiện',
                        completed: 'Hoàn thành',
                        cancelled: 'Đã hủy',
                      }
                      return (
                        <div 
                          key={trip.id} 
                          className="p-3 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-all group"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <p 
                              onClick={() => window.location.href = `/dispatch/trips/${trip.id}`}
                              className="font-medium text-sm text-black dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 cursor-pointer"
                            >
                              {trip.trip_code}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[trip.status] || ''}`}>
                                {statusLabels[trip.status] || trip.status}
                              </span>
                              {(trip.status === 'completed' || trip.status === 'cancelled') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    window.location.href = `/dispatch/tracking?trip=${trip.id}`
                                  }}
                                  className="p-1 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded transition-colors"
                                  title="Xem lịch sử tracking"
                                >
                                  <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </div>
                          <p 
                            onClick={() => window.location.href = `/dispatch/trips/${trip.id}`}
                            className="text-xs text-gray-500 dark:text-gray-400 cursor-pointer"
                          >
                            {trip.vehicle?.license_plate || 'Chưa có xe'} • {trip.driver?.full_name || 'Chưa có tài xế'}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trip Detail Modal */}
      {showModal && selectedTrip && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
             onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
               onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-black dark:text-white">{selectedTrip.trip_code}</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-green-600 dark:text-green-400 font-medium">Đang thực hiện</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Driver & Vehicle */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Tài xế</p>
                      <p className="font-semibold text-black dark:text-white">{selectedTrip.driver?.full_name || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18 18.5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m1.5-9l1.96 2.5H17V9.5M6 18.5A1.5 1.5 0 014.5 17 1.5 1.5 0 016 15.5 1.5 1.5 0 017.5 17 1.5 1.5 0 016 18.5M20 8h-3V4H3c-1.11 0-2 .89-2 2v11h2a3 3 0 003 3 3 3 0 003-3h6a3 3 0 003 3 3 3 0 003-3h2v-5l-3-4z"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Xe</p>
                      <p className="font-semibold text-black dark:text-white">{selectedTrip.vehicle?.license_plate || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Route */}
              <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Tuyến đường</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium text-black dark:text-white">
                        {selectedTrip.origin_warehouse?.name || 'N/A'}
                      </span>
                    </div>
                  </div>
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  <div className="flex-1 text-right">
                    <div className="flex items-center justify-end gap-2 mb-1">
                      <span className="text-sm font-medium text-black dark:text-white">
                        {selectedTrip.destination_warehouse?.name || 'N/A'}
                      </span>
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Stats */}
              {selectedTrip.location && (
                <div className="grid grid-cols-3 gap-4">
                  {selectedTrip.location.speed !== null && selectedTrip.location.speed !== undefined && (
                    <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4 text-center">
                      <svg className="w-6 h-6 mx-auto mb-2 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <p className="text-2xl font-bold text-black dark:text-white">{Math.round(selectedTrip.location.speed)}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">km/h</p>
                    </div>
                  )}
                  {selectedTrip.location.accuracy && (
                    <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4 text-center">
                      <svg className="w-6 h-6 mx-auto mb-2 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <p className="text-2xl font-bold text-black dark:text-white">{Math.round(selectedTrip.location.accuracy)}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">m độ chính xác</p>
                    </div>
                  )}
                  <div className="bg-gray-50 dark:bg-white/5 rounded-lg p-4 text-center">
                    <svg className="w-6 h-6 mx-auto mb-2 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm font-bold text-black dark:text-white">
                      {new Date(selectedTrip.location.recorded_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Cập nhật lúc</p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-white/10 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 font-medium transition-colors"
              >
                Đóng
              </button>
              <button
                onClick={() => window.location.href = `/dispatch/trips/${selectedTrip.id}`}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Xem chi tiết đầy đủ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
