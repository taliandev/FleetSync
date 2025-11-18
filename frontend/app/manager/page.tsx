'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getTrips, getTripLastLocation, WS_URL } from '@/lib/api'
import dynamic from 'next/dynamic'

// Dynamically import map component to avoid SSR issues
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

export default function ManagerDashboard() {
  const [trips, setTrips] = useState<any[]>([])
  const [activeTrips, setActiveTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null)
  const [authToken, setAuthToken] = useState<string | null>(null)
  const [latestLocations, setLatestLocations] = useState<Record<string, any>>({})
  const socketsRef = useRef<Record<string, WebSocket>>({})
  const wsBase = useMemo(() => WS_URL.replace(/\/$/, ''), [])
  const gpsLocations = useMemo(() => Object.values(latestLocations), [latestLocations])

  useEffect(() => {
    try {
      const token = localStorage.getItem('token')
      if (token) {
        setAuthToken(token)
      } else {
        const stored = localStorage.getItem('auth-storage')
        if (stored) {
          const parsed = JSON.parse(stored)
          if (parsed?.state?.token) {
            setAuthToken(parsed.state.token)
          }
        }
      }
    } catch (error) {
      console.error('Failed to load auth token', error)
    }
  }, [])

  useEffect(() => {
    loadTrips()
    // Refresh list periodically to pick up new trips or status changes
    const interval = setInterval(loadTrips, 30000)
    return () => {
      clearInterval(interval)
      Object.values(socketsRef.current).forEach((socket) => socket.close())
    }
  }, [])

  useEffect(() => {
    if (!authToken) return

    const activeIds = new Set(activeTrips.map((trip) => trip.id))

    // tear down sockets for trips no longer active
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

    // establish sockets for new active trips
    activeTrips.forEach((trip) => {
      if (socketsRef.current[trip.id]) {
        return
      }

      const ws = new WebSocket(`${wsBase}/ws/trips/${trip.id}/stream?token=${encodeURIComponent(authToken)}`)
      socketsRef.current[trip.id] = ws

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data?.type === 'trip_location') {
            const location = {
              id: `${trip.id}-${Date.now()}`,
              trip_id: data.trip_id,
              latitude: data.payload?.latitude,
              longitude: data.payload?.longitude,
              speed: data.payload?.speed ?? null,
              heading: data.payload?.heading ?? null,
              accuracy: data.payload?.accuracy ?? null,
              recorded_at: data.recorded_at,
            }
            setLatestLocations((prev) => ({
              ...prev,
              [trip.id]: location,
            }))
          }
        } catch (error) {
          console.error('Failed to parse tracking message', error)
        }
      }

      ws.onerror = (error) => {
        console.error(`WebSocket error for trip ${trip.id}`, error)
      }

      ws.onclose = () => {
        delete socketsRef.current[trip.id]
      }
    })
  }, [activeTrips, authToken, wsBase])

  const loadTrips = async () => {
    try {
      const data = await getTrips()
      setTrips(data)
      // Filter active trips (in_progress)
      const active = data.filter((t: any) => t.status === 'in_progress')
      setActiveTrips(active)
      if (active.length === 0) {
        setLatestLocations({})
        return
      }

      const updates: Record<string, any> = {}
      await Promise.all(
        active.map(async (trip: any) => {
          try {
            const location = await getTripLastLocation(trip.id)
            if (location) {
              updates[trip.id] = location
            }
          } catch (error) {
            console.error(`Failed to load last location for trip ${trip.id}`, error)
          }
        })
      )

      if (Object.keys(updates).length > 0) {
        setLatestLocations((prev) => ({ ...prev, ...updates }))
      }
    } catch (error) {
      console.error('Failed to load trips:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white ">Theo dõi bản đồ realtime</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-white ">
                {activeTrips.length} chuyến đang thực hiện
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow h-[600px] overflow-hidden">
              <MapView trips={activeTrips} gpsLocations={gpsLocations} />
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
                          onClick={() => window.location.href = `/manager/trips/${trip.id}`}
                          className={`p-4 border border-gray-200 dark:border-white/10 rounded-lg cursor-pointer transition-all hover:shadow-md ${
                            selectedTrip === trip.id 
                              ? 'bg-black/5 dark:bg-white/5 border-black dark:border-white' 
                              : 'hover:bg-gray-50 dark:hover:bg-white/5'
                          }`}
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
                    {trips.length}
                  </span>
                </div>
              </div>
              <div className="p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white"></div>
                  </div>
                ) : trips.length === 0 ? (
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
                          onClick={() => window.location.href = `/manager/trips/${trip.id}`}
                          className="p-3 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer transition-all group"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium text-sm text-black dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                              {trip.trip_code}
                            </p>
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[trip.status] || ''}`}>
                              {statusLabels[trip.status] || trip.status}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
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
  )
}
