'use client'

import { useEffect, useState } from 'react'
import { getIncidents, updateIncident } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

interface Incident {
  id: string
  incident_code: string
  trip_id?: string
  driver_id: string
  incident_type: string
  severity: string
  location: string
  description?: string
  photo_urls: string
  status: string
  created_at: string
  updated_at: string
}

export default function IncidentsPage() {
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')

  useEffect(() => {
    loadIncidents()
  }, [filterStatus])

  const loadIncidents = async () => {
    try {
      const params: any = {}
      if (filterStatus) params.status = filterStatus
      const data = await getIncidents(params)
      setIncidents(data)
    } catch (err) {
      console.error('Failed to load incidents:', err)
      error('Không thể tải danh sách sự cố')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (incident: Incident, newStatus: string) => {
    try {
      await updateIncident(incident.id, { status: newStatus })
      success(`Đã cập nhật trạng thái sự cố`)
      loadIncidents()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể cập nhật trạng thái')
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      reported: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      acknowledged: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      in_progress: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
      resolved: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      closed: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    const labels: Record<string, string> = {
      reported: 'Đã báo cáo',
      acknowledged: 'Đã xác nhận',
      in_progress: 'Đang xử lý',
      resolved: 'Đã giải quyết',
      closed: 'Đã đóng',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getSeverityBadge = (severity: string) => {
    const colors: Record<string, string> = {
      low: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      medium: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      critical: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
    }
    const labels: Record<string, string> = {
      low: 'Thấp',
      medium: 'Trung bình',
      high: 'Cao',
      critical: 'Nghiêm trọng',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[severity] || ''}`}>
        {labels[severity] || severity}
      </span>
    )
  }

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      accident: 'Tai nạn',
      breakdown: 'Hỏng xe',
      traffic: 'Tắc đường',
      weather: 'Thời tiết xấu',
      landslide: 'Sạt lở',
      flood: 'Ngập lụt',
      road_closed: 'Đường bị chặn',
      other: 'Khác',
    }
    return labels[type] || type
  }

  const getTypeIcon = (type: string) => {
    const icons: Record<string, JSX.Element> = {
      accident: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      ),
      breakdown: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      traffic: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      weather: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"
          />
        </svg>
      ),
    }
    return icons[type] || icons.accident
  }

  return (
    <>
      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white dark:text-white">Quản lý sự cố</h1>
            <p className="text-gray-300 dark:text-gray-400 mt-1">Theo dõi và xử lý các sự cố trên đường</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <label className="text-sm font-semibold text-black dark:text-white flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Lọc theo trạng thái:
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              <option value="">Tất cả</option>
              <option value="reported">Đã báo cáo</option>
              <option value="acknowledged">Đã xác nhận</option>
              <option value="in_progress">Đang xử lý</option>
              <option value="resolved">Đã giải quyết</option>
              <option value="closed">Đã đóng</option>
            </select>
            {filterStatus && (
              <button
                onClick={() => setFilterStatus('')}
                className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Incidents List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        ) : incidents.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
            <svg
              className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 text-lg">Không có sự cố nào</p>
          </div>
        ) : (
          <div className="space-y-4">
            {incidents.map((incident) => (
              <div
                key={incident.id}
                className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0 text-red-600 dark:text-red-400">
                      {getTypeIcon(incident.incident_type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-black dark:text-white">
                          {getTypeLabel(incident.incident_type)}
                        </h3>
                        {getSeverityBadge(incident.severity)}
                        {getStatusBadge(incident.status)}
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{incident.incident_code}</p>
                      {incident.description && (
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{incident.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {new Date(incident.created_at).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {incident.status !== 'closed' && incident.status !== 'resolved' && (
                  <div className="flex items-center gap-2 pt-4 border-t border-gray-200 dark:border-white/10">
                    {incident.status === 'reported' && (
                      <button
                        onClick={() => handleStatusChange(incident, 'acknowledged')}
                        className="px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-500/30 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        Xác nhận
                      </button>
                    )}
                    {(incident.status === 'acknowledged' || incident.status === 'reported') && (
                      <button
                        onClick={() => handleStatusChange(incident, 'in_progress')}
                        className="px-4 py-2 text-sm font-medium text-purple-600 dark:text-purple-400 border border-purple-300 dark:border-purple-500/30 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
                      >
                        Bắt đầu xử lý
                      </button>
                    )}
                    {incident.status === 'in_progress' && (
                      <button
                        onClick={() => handleStatusChange(incident, 'resolved')}
                        className="px-4 py-2 text-sm font-medium text-green-600 dark:text-green-400 border border-green-300 dark:border-green-500/30 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                      >
                        Đánh dấu đã giải quyết
                      </button>
                    )}
                    <button
                      onClick={() => router.push(`/manager/incidents/${incident.id}`)}
                      className="px-4 py-2 text-sm font-medium text-black dark:text-white border border-gray-300 dark:border-white/20 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                    >
                      Xem chi tiết
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
