'use client'

import { useEffect, useState } from 'react'
import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { getIncidents, getTrips } from '@/lib/api'

interface Incident {
  id: string
  trip_id: string
  driver_id: string
  incident_type: string
  description?: string
  image_urls?: string[]
  latitude?: number
  longitude?: number
  status: string
  created_at: string
}

export default function ManagerIncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadIncidents()
  }, [filterStatus])

  const loadData = async () => {
    try {
      const [incidentsData, tripsData] = await Promise.all([
        getIncidents(),
        getTrips(),
      ])
      setIncidents(incidentsData)
      setTrips(tripsData)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadIncidents = async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : undefined
      const data = await getIncidents(params)
      setIncidents(data)
    } catch (error) {
      console.error('Failed to load incidents:', error)
    }
  }

  const getIncidentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      breakdown: 'Xe hỏng',
      traffic_jam: 'Tắc đường',
      delay: 'Trễ hẹn',
      accident: 'Tai nạn',
      other: 'Khác',
    }
    return labels[type] || type
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      reported: 'bg-yellow-100 text-yellow-800',
      acknowledged: 'bg-blue-100 text-blue-800',
      resolved: 'bg-green-100 text-green-800',
    }
    const labels: Record<string, string> = {
      reported: 'Đã báo',
      acknowledged: 'Đã xác nhận',
      resolved: 'Đã xử lý',
    }
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getTripCode = (tripId: string) => {
    const trip = trips.find((t) => t.id === tripId)
    return trip?.trip_code || tripId
  }

  return (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">Quản lý sự cố</h1>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Lọc theo trạng thái:</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border rounded-md"
              >
                <option value="">Tất cả</option>
                <option value="reported">Đã báo</option>
                <option value="acknowledged">Đã xác nhận</option>
                <option value="resolved">Đã xử lý</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p>Đang tải...</p>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã chuyến</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loại sự cố</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mô tả</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {incidents.map((incident) => (
                    <tr key={incident.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {getTripCode(incident.trip_id)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getIncidentTypeLabel(incident.incident_type)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {incident.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(incident.status)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(incident.created_at).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
  )
}

