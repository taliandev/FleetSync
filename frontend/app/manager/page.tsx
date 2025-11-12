'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getTrips, getTripLocations } from '@/lib/api'
import dynamic from 'next/dynamic'

// Dynamically import map component to avoid SSR issues
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

export default function ManagerDashboard() {
  const [trips, setTrips] = useState<any[]>([])
  const [activeTrips, setActiveTrips] = useState<any[]>([])
  const [gpsLocations, setGpsLocations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null)

  useEffect(() => {
    loadTrips()
    // Refresh every 5 seconds for real-time updates
    const interval = setInterval(loadTrips, 5000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (selectedTrip) {
      loadTripLocations(selectedTrip)
    }
  }, [selectedTrip])

  const loadTrips = async () => {
    try {
      const data = await getTrips()
      setTrips(data)
      // Filter active trips (in_progress)
      const active = data.filter((t: any) => t.status === 'in_progress')
      setActiveTrips(active)
      
      // Load GPS locations for active trips
      if (active.length > 0) {
        const locationsPromises = active.map((trip: any) => getTripLocations(trip.id))
        const locationsResults = await Promise.all(locationsPromises)
        const allLocations = locationsResults.flat()
        setGpsLocations(allLocations)
      }
    } catch (error) {
      console.error('Failed to load trips:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadTripLocations = async (tripId: string) => {
    try {
      const locations = await getTripLocations(tripId)
      setGpsLocations(locations)
    } catch (error) {
      console.error('Failed to load GPS locations:', error)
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
