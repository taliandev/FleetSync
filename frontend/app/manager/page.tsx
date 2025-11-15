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
          <h1 className="text-3xl font-bold text-gray-900">Theo dõi bản đồ realtime</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">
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
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="font-semibold mb-3">Chuyến đang thực hiện</h3>
              {loading ? (
                <p className="text-gray-500 text-sm">Đang tải...</p>
              ) : activeTrips.length === 0 ? (
                <p className="text-gray-500 text-sm">Chưa có chuyến nào đang thực hiện</p>
              ) : (
                <div className="space-y-2">
                  {activeTrips.map((trip) => (
                    <div
                      key={trip.id}
                      onClick={() => setSelectedTrip(trip.id)}
                      className={`p-3 border rounded cursor-pointer transition-colors ${
                        selectedTrip === trip.id ? 'border-primary-600 bg-primary-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <p className="font-medium text-sm">{trip.trip_code}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        {trip.status === 'in_progress' ? 'Đang thực hiện' : trip.status}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="font-semibold mb-3">Tất cả chuyến</h3>
              {loading ? (
                <p className="text-gray-500 text-sm">Đang tải...</p>
              ) : trips.length === 0 ? (
                <p className="text-gray-500 text-sm">Chưa có chuyến nào</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {trips.slice(0, 10).map((trip) => (
                    <div key={trip.id} className="p-2 border rounded text-sm">
                      <p className="font-medium">{trip.trip_code}</p>
                      <p className="text-xs text-gray-600">{trip.status}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
  )
}
