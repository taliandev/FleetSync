'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getTrip, getTripLocations, approveRejection, getPODByTrip } from '@/lib/api'
import dynamic from 'next/dynamic'
import ChatWithDriver from '@/components/ChatWithDriver'
import TripPODCard from '@/components/manager/pod/TripPODCard'
import PODDetailModal from '@/components/manager/pod/PODDetailModal'

const TripDetailMap = dynamic(() => import('@/components/TripDetailMap'), { ssr: false })

export default function TripDetailPage() {
  const params = useParams()
  const router = useRouter()
  const tripId = params.id as string
  const [trip, setTrip] = useState<any>(null)
  const [locations, setLocations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [podId, setPodId] = useState<string | null>(null)
  const [showPODModal, setShowPODModal] = useState(false)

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
      console.log(`[TripDetail] Loading locations for trip ${tripId}`)
      const data = await getTripLocations(tripId)
      console.log(`[TripDetail] Loaded ${data?.length || 0} locations:`, data)
      setLocations(data || [])
    } catch (error) {
      console.error('[TripDetail] Failed to load locations:', error)
      setLocations([])
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await Promise.all([loadTripData(), loadLocations()])
    setRefreshing(false)
  }

  const calculateDistance = () => {
    if (locations.length < 2) return 0
    let distance = 0
    for (let i = 1; i < locations.length; i++) {
      const prev = locations[i - 1]
      const curr = locations[i]
      const R = 6371 // Earth's radius in km
      const dLat = (curr.latitude - prev.latitude) * Math.PI / 180
      const dLon = (curr.longitude - prev.longitude) * Math.PI / 180
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(prev.latitude * Math.PI / 180) * Math.cos(curr.latitude * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
      distance += R * c
    }
    return distance
  }

  const calculateDuration = () => {
    if (!trip.actual_start_time) return null
    const start = new Date(trip.actual_start_time).getTime()
    const end = trip.actual_end_time ? new Date(trip.actual_end_time).getTime() : Date.now()
    const diff = end - start
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    return { hours, minutes }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
      pending_acceptance: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      pending_rejection: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      assigned: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      in_progress: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      completed: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
      rejected: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      cancelled: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    const labels: Record<string, string> = {
      pending: 'Chờ xử lý',
      pending_acceptance: 'Chờ tài xế xác nhận',
      pending_rejection: 'Chờ phê duyệt từ chối',
      assigned: 'Đã nhận chuyến',
      in_progress: 'Đang thực hiện',
      completed: 'Hoàn thành',
      rejected: 'Đã từ chối',
      cancelled: 'Đã hủy',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      vehicle_issue: '🔧 Xe hỏng',
      personal_issue: '🏥 Ốm/sự cố cá nhân',
      overtime_violation: '⏰ Quá tải thời gian lái xe',
      restricted_area: '🚫 Chưa có phép vào địa bàn',
      other: '📝 Lý do khác',
    }
    return labels[category] || category
  }

  const handleApproveRejection = async (approved: boolean) => {
    if (!confirm(approved 
      ? 'Bạn có chắc muốn chấp thuận yêu cầu từ chối? Chuyến đi sẽ bị hủy và tài nguyên sẽ được giải phóng.'
      : 'Bạn có chắc muốn từ chối yêu cầu? Tài xế sẽ phải chấp nhận chuyến đi này.'
    )) return

    try {
      const note = approved ? undefined : prompt('Nhập lý do từ chối yêu cầu (tùy chọn):') || undefined
      await approveRejection(tripId, approved, note)
      alert(approved ? 'Đã chấp thuận từ chối chuyến' : 'Đã từ chối yêu cầu từ chối')
      await loadTripData()
    } catch (error) {
      console.error('Error processing rejection:', error)
      alert('Không thể xử lý yêu cầu')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white dark:border-white"></div>
      </div>
    )
  }

  if (!trip) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-white dark:text-gray-300">Không tìm thấy chuyến đi</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="text-white dark:text-gray-300 hover:text-gray-200 dark:hover:text-white mb-2 flex items-center gap-2 transition-colors group"
          >
            <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Quay lại
          </button>
          <h1 className="text-3xl font-bold text-white dark:text-white">Chi tiết chuyến: {trip.trip_code}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? 'Đang tải...' : 'Làm mới'}
          </button>
          {(trip.status === 'in_progress' || trip.status === 'assigned') && (
            <button
              onClick={() => setShowChat(true)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Chat với tài xế
            </button>
          )}
          <button
            onClick={() => router.push(`/dispatch/trips/${tripId}/cargo`)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Hàng hóa
          </button>
          {(trip.status === 'assigned' || trip.status === 'pending') && (
            <button
              onClick={() => router.push(`/dispatch/trips/${tripId}/edit`)}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Chỉnh sửa
            </button>
          )}
          {getStatusBadge(trip.status)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Stats Cards */}
          {trip.status === 'in_progress' && locations.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Quãng đường</p>
                    <p className="text-2xl font-bold text-black dark:text-white">{calculateDistance().toFixed(1)} km</p>
                  </div>
                </div>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Thời gian</p>
                    <p className="text-2xl font-bold text-black dark:text-white">
                      {calculateDuration() ? `${calculateDuration()!.hours}h ${calculateDuration()!.minutes}m` : '—'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Điểm GPS</p>
                    <p className="text-2xl font-bold text-black dark:text-white">{locations.length}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Map Section */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-black dark:text-white">Bản đồ theo dõi</h2>
                {trip.status === 'in_progress' && (
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium">Live Tracking</span>
                  </div>
                )}
              </div>
            </div>
            <div className="h-[500px] bg-gray-50 dark:bg-black">
              {locations.length > 0 ? (
                <TripDetailMap
                  trip={trip}
                  locations={locations}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center">
                  <svg className="w-16 h-16 text-gray-300 dark:text-gray-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <p className="text-gray-500 dark:text-gray-400 text-center">
                    {trip.status === 'in_progress'
                      ? 'Chưa có dữ liệu GPS'
                      : 'Chuyến đi chưa bắt đầu'}
                  </p>
                </div>
              )}
            </div>
            {trip.status === 'in_progress' && (
              <div className="px-6 py-3 bg-gray-50 dark:bg-black/50 border-t border-gray-200 dark:border-white/10">
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Cập nhật tự động mỗi 15 giây • {locations.length} điểm GPS
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* Rejection Request Card */}
          {trip.status === 'pending_rejection' && trip.rejection_category && (
            <div className="bg-orange-50 dark:bg-orange-900/20 border-2 border-orange-300 dark:border-orange-700 rounded-xl shadow-sm p-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-orange-900 dark:text-orange-200 mb-1">
                    Yêu cầu từ chối chuyến đi
                  </h3>
                  <p className="text-sm text-orange-700 dark:text-orange-300">
                    Tài xế đã yêu cầu từ chối chuyến này. Vui lòng xem xét và phê duyệt.
                  </p>
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="bg-white dark:bg-zinc-900 rounded-lg p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Danh mục</p>
                  <p className="font-semibold text-black dark:text-white text-lg">
                    {getCategoryLabel(trip.rejection_category)}
                  </p>
                </div>
                
                {trip.rejection_reason && (
                  <div className="bg-white dark:bg-zinc-900 rounded-lg p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Lý do chi tiết</p>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {trip.rejection_reason}
                    </p>
                  </div>
                )}

                {trip.rejection_requested_at && (
                  <div className="bg-white dark:bg-zinc-900 rounded-lg p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Thời gian yêu cầu</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(trip.rejection_requested_at).toLocaleString('vi-VN')}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleApproveRejection(true)}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Chấp thuận từ chối
                </button>
                <button
                  onClick={() => handleApproveRejection(false)}
                  className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Từ chối yêu cầu
                </button>
              </div>
            </div>
          )}

          {/* Trip Info */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Thông tin chuyến
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Mã chuyến</p>
                <p className="font-semibold text-black dark:text-white">{trip.trip_code}</p>
              </div>
              <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Xe vận tải</p>
                <p className="font-medium text-black dark:text-white">{trip.vehicle?.license_plate || '—'}</p>
                {trip.vehicle?.vehicle_type && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{trip.vehicle.vehicle_type}</p>
                )}
              </div>
              <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Tài xế</p>
                <p className="font-medium text-black dark:text-white">{trip.driver?.full_name || '—'}</p>
                {trip.driver?.phone && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{trip.driver.phone}</p>
                )}
              </div>
              <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Điểm đi</p>
                    <p className="font-medium text-black dark:text-white">{trip.origin_warehouse?.name || '—'}</p>
                    {trip.origin_warehouse?.address && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{trip.origin_warehouse.address}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Điểm đến</p>
                    <p className="font-medium text-black dark:text-white">{trip.destination_warehouse?.name || '—'}</p>
                    {trip.destination_warehouse?.address && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{trip.destination_warehouse.address}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Thời gian
            </h2>
            <div className="space-y-4">
              {trip.scheduled_start_time && (
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-gray-400 dark:bg-gray-600 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Dự kiến bắt đầu</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(trip.scheduled_start_time).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
              )}
              {trip.actual_start_time && (
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Thực tế bắt đầu</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(trip.actual_start_time).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
              )}
              {trip.scheduled_end_time && (
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-gray-400 dark:bg-gray-600 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Dự kiến kết thúc</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(trip.scheduled_end_time).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
              )}
              {trip.actual_end_time && (
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Thực tế kết thúc</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(trip.actual_end_time).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* POD Card */}
          {(trip.status === 'in_progress' || trip.status === 'completed') && (
            <TripPODCard 
              tripId={tripId}
              onViewDetails={async () => {
                try {
                  const data = await getPODByTrip(tripId)
                  setPodId(data.pod.id)
                  setShowPODModal(true)
                } catch (error) {
                  console.error('Failed to load POD:', error)
                }
              }}
            />
          )}

          {/* Notes */}
          {trip.notes && (
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                </svg>
                Ghi chú
              </h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{trip.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Modal */}
      {showChat && (
        <ChatWithDriver 
          tripId={tripId} 
          onClose={() => setShowChat(false)} 
        />
      )}

      {/* POD Detail Modal */}
      {showPODModal && podId && (
        <PODDetailModal 
          podId={podId} 
          onClose={() => setShowPODModal(false)} 
        />
      )}
    </div>
  )
}
