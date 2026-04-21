'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { getTrips, getTripLocations } from '@/lib/api'
import dynamic from 'next/dynamic'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

// Dynamically import map to avoid SSR issues
const TrackingHistoryMap = dynamic(() => import('@/components/TrackingHistoryMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-zinc-800">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Đang tải bản đồ...</p>
      </div>
    </div>
  ),
})

interface Trip {
  id: string
  trip_code?: string
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  status: string
  scheduled_start_time: string
  actual_start_time?: string
  actual_end_time?: string
  distance_km?: number
  vehicle?: {
    license_plate: string
  }
  driver?: {
    full_name: string
  }
}

interface Location {
  id: string
  trip_id: string
  latitude: number
  longitude: number
  accuracy?: number
  speed?: number
  heading?: number
  recorded_at: string
}

export default function TrackingHistoryPage() {
  const searchParams = useSearchParams()
  const tripIdFromUrl = searchParams.get('trip')
  
  const { toasts, removeToast, success, error: showError } = useToast()
  const [trips, setTrips] = useState<Trip[]>([])
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('completed')

  useEffect(() => {
    loadTrips()
  }, [filterStatus])
  
  // Auto-select trip from URL
  useEffect(() => {
    if (tripIdFromUrl && trips.length > 0) {
      const trip = trips.find(t => t.id === tripIdFromUrl)
      if (trip) {
        handleSelectTrip(trip)
      }
    }
  }, [tripIdFromUrl, trips])

  const loadTrips = async () => {
    try {
      setLoading(true)
      const data = await getTrips({ status: filterStatus })
      setTrips(data || [])
    } catch (error) {
      console.error('Failed to load trips:', error)
      showError('Không thể tải danh sách chuyến xe')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectTrip = async (trip: Trip) => {
    setSelectedTrip(trip)
    setLoadingLocations(true)
    
    try {
      const data = await getTripLocations(trip.id)
      setLocations(data || [])
      
      if (!data || data.length === 0) {
        showError('Chuyến xe này không có dữ liệu GPS')
      }
    } catch (error) {
      console.error('Failed to load locations:', error)
      showError('Không thể tải dữ liệu GPS')
      setLocations([])
    } finally {
      setLoadingLocations(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      in_progress: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      completed: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
    }
    const labels = {
      pending: 'Chờ',
      in_progress: 'Đang đi',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colors[status as keyof typeof colors] || ''}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    )
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('vi-VN')
  }

  const calculateStats = () => {
    if (locations.length < 2) return null

    const totalDistance = locations.reduce((acc, loc, idx) => {
      if (idx === 0) return 0
      const prev = locations[idx - 1]
      const R = 6371 // Earth radius in km
      const dLat = (loc.latitude - prev.latitude) * Math.PI / 180
      const dLon = (loc.longitude - prev.longitude) * Math.PI / 180
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(prev.latitude * Math.PI / 180) * Math.cos(loc.latitude * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
      return acc + R * c
    }, 0)

    const startTime = new Date(locations[0].recorded_at).getTime()
    const endTime = new Date(locations[locations.length - 1].recorded_at).getTime()
    const durationMinutes = (endTime - startTime) / 1000 / 60

    const avgSpeed = locations.reduce((acc, loc) => acc + (loc.speed || 0), 0) / locations.length
    const maxSpeed = Math.max(...locations.map(loc => loc.speed || 0))

    return {
      totalDistance: totalDistance.toFixed(2),
      duration: Math.round(durationMinutes),
      avgSpeed: avgSpeed.toFixed(1),
      maxSpeed: maxSpeed.toFixed(1),
      points: locations.length,
    }
  }

  const stats = selectedTrip ? calculateStats() : null

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 p-6 border-b border-gray-200 dark:border-white/10">
          <h1 className="text-3xl font-bold text-black dark:text-white">Lịch sử Tracking</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Xem lại lộ trình đã đi của các chuyến xe</p>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar - Trip List */}
          <div className="w-96 flex-shrink-0 border-r border-gray-200 dark:border-white/10 flex flex-col bg-white dark:bg-zinc-900">
            {/* Filter */}
            <div className="p-4 border-b border-gray-200 dark:border-white/10">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="completed">Hoàn thành</option>
                <option value="in_progress">Đang đi</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            {/* Trip List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                </div>
              ) : trips.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 px-4">
                  <svg className="w-16 h-16 text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <p className="text-gray-500 dark:text-gray-400 text-center">Không có chuyến xe nào</p>
                </div>
              ) : (
                trips.map((trip) => (
                  <div
                    key={trip.id}
                    onClick={() => handleSelectTrip(trip)}
                    className={`p-4 border-b border-gray-200 dark:border-white/10 cursor-pointer transition-colors ${
                      selectedTrip?.id === trip.id
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500'
                        : 'hover:bg-gray-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-black dark:text-white">
                          {trip.vehicle?.license_plate || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {trip.driver?.full_name || 'N/A'}
                        </div>
                      </div>
                      {getStatusBadge(trip.status)}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                      <div>Bắt đầu: {formatDate(trip.actual_start_time || trip.scheduled_start_time)}</div>
                      {trip.actual_end_time && (
                        <div>Kết thúc: {formatDate(trip.actual_end_time)}</div>
                      )}
                      {trip.distance_km && (
                        <div>Quãng đường: {trip.distance_km} km</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Main Content - Map */}
          <div className="flex-1 flex flex-col">
            {selectedTrip ? (
              <>
                {/* Stats Bar */}
                {stats && (
                  <div className="flex-shrink-0 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-white/10 p-4">
                    <div className="grid grid-cols-5 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.totalDistance} km</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Tổng quãng đường</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.duration} phút</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Thời gian</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.avgSpeed} km/h</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Tốc độ TB</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.maxSpeed} km/h</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Tốc độ max</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">{stats.points}</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">Điểm GPS</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Map */}
                <div className="flex-1 relative">
                  {loadingLocations ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-zinc-800">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                        <p className="text-gray-600 dark:text-gray-400">Đang tải dữ liệu GPS...</p>
                      </div>
                    </div>
                  ) : locations.length > 0 ? (
                    <TrackingHistoryMap locations={locations} trip={selectedTrip} />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-zinc-800">
                      <div className="text-center">
                        <svg className="w-16 h-16 text-gray-300 dark:text-gray-700 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                        <p className="text-gray-500 dark:text-gray-400">Chuyến xe này không có dữ liệu GPS</p>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-zinc-800">
                <div className="text-center">
                  <svg className="w-20 h-20 text-gray-300 dark:text-gray-700 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <p className="text-gray-500 dark:text-gray-400 text-lg mb-2">Chọn một chuyến xe để xem lịch sử</p>
                  <p className="text-gray-400 dark:text-gray-500 text-sm">Lộ trình đã đi sẽ được hiển thị trên bản đồ</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
