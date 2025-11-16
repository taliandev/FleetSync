'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getTrip, getTripLocations } from '@/lib/api'
import dynamic from 'next/dynamic'

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false })

export default function TripDetailPage() {
  const params = useParams()
  const router = useRouter()
  const tripId = params.id as string
  const [trip, setTrip] = useState<any>(null)
  const [locations, setLocations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTripData()
    const interval = setInterval(loadLocations, 15000)
    return () => clearInterval(interval)
  }, [tripId])

  const loadTripData = async () => {
    try {
      const tripData = await getTrip(tripId)
      setTrip(tripData)
      await loadLocations()
    } catch (error) {
      console.error('Failed to load trip:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadLocations = async () => {
    try {
      const data = await getTripLocations(tripId)
      setLocations(data)
    } catch (error) {
      console.error('Failed to load locations:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-gray-100 text-gray-800',
      assigned: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
    }
    const labels: Record<string, string> = {
      pending: 'Chờ xử lý',
      assigned: 'Đã gán',
      in_progress: 'Đang thực hiện',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Đang tải...</p>
      </div>
    )
  }

  if (!trip) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Không tìm thấy chuyến đi</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="text-gray-600 hover:text-gray-900 mb-2"
          >
            ← Quay lại
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Chi tiết chuyến: {trip.trip_code}</h1>
        </div>
        {getStatusBadge(trip.status)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Bản đồ theo dõi</h2>
            <div className="h-[500px] rounded-lg overflow-hidden border">
              {trip.status === 'in_progress' && locations.length > 0 ? (
                <MapView
                  trips={[trip]}
                  gpsLocations={locations.map((loc, idx) => ({
                    ...loc,
                    id: `${trip.id}-${idx}`,
                    trip_id: trip.id,
                  }))}
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-gray-50">
                  <p className="text-gray-500">
                    {trip.status === 'in_progress'
                      ? 'Chưa có dữ liệu GPS'
                      : 'Chuyến đi chưa bắt đầu'}
                  </p>
                </div>
              )}
            </div>
            {trip.status === 'in_progress' && (
              <p className="text-sm text-gray-500 mt-2">
                Cập nhật tự động mỗi 15 giây • {locations.length} điểm GPS
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Thông tin chuyến</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Mã chuyến</p>
                <p className="font-medium">{trip.trip_code}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Xe vận tải</p>
                <p className="font-medium">{trip.vehicle?.license_plate || '—'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Tài xế</p>
                <p className="font-medium">{trip.driver?.full_name || '—'}</p>
              </div>
              <div className="border-t pt-3">
                <p className="text-sm text-gray-500">Điểm đi</p>
                <p className="font-medium">{trip.origin_warehouse?.name || '—'}</p>
                <p className="text-xs text-gray-400">{trip.origin_warehouse?.address || ''}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Điểm đến</p>
                <p className="font-medium">{trip.destination_warehouse?.name || '—'}</p>
                <p className="text-xs text-gray-400">{trip.destination_warehouse?.address || ''}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Thời gian</h2>
            <div className="space-y-3">
              {trip.scheduled_start_time && (
                <div>
                  <p className="text-sm text-gray-500">Dự kiến bắt đầu</p>
                  <p className="font-medium">
                    {new Date(trip.scheduled_start_time).toLocaleString('vi-VN')}
                  </p>
                </div>
              )}
              {trip.actual_start_time && (
                <div>
                  <p className="text-sm text-gray-500">Thực tế bắt đầu</p>
                  <p className="font-medium">
                    {new Date(trip.actual_start_time).toLocaleString('vi-VN')}
                  </p>
                </div>
              )}
              {trip.scheduled_end_time && (
                <div>
                  <p className="text-sm text-gray-500">Dự kiến kết thúc</p>
                  <p className="font-medium">
                    {new Date(trip.scheduled_end_time).toLocaleString('vi-VN')}
                  </p>
                </div>
              )}
              {trip.actual_end_time && (
                <div>
                  <p className="text-sm text-gray-500">Thực tế kết thúc</p>
                  <p className="font-medium">
                    {new Date(trip.actual_end_time).toLocaleString('vi-VN')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {trip.notes && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Ghi chú</h2>
              <p className="text-gray-700">{trip.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
