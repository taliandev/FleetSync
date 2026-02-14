'use client'

import { useEffect, useState } from 'react'
import { getTrips, getIncidents, getVehicles } from '@/lib/api'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts'

export default function ReportsPage() {
  const [loading, setLoading] = useState(true)
  const [trips, setTrips] = useState<any[]>([])
  const [incidents, setIncidents] = useState<any[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [dateRange, setDateRange] = useState('7days')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [tripsData, incidentsData, vehiclesData] = await Promise.all([
        getTrips(),
        getIncidents(),
        getVehicles(),
      ])
      setTrips(tripsData)
      setIncidents(incidentsData)
      setVehicles(vehiclesData)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Trip Status Distribution
  const tripStatusData = [
    { name: 'Hoàn thành', value: (trips || []).filter((t) => t.status === 'completed').length, color: '#10b981' },
    { name: 'Đang thực hiện', value: (trips || []).filter((t) => t.status === 'in_progress').length, color: '#3b82f6' },
    { name: 'Đã gán', value: (trips || []).filter((t) => t.status === 'assigned').length, color: '#f59e0b' },
    { name: 'Chờ xử lý', value: (trips || []).filter((t) => t.status === 'pending').length, color: '#6b7280' },
    { name: 'Đã hủy', value: (trips || []).filter((t) => t.status === 'cancelled').length, color: '#ef4444' },
  ].filter((item) => item.value > 0)

  // Vehicle Status
  const vehicleStatusData = [
    { name: 'Khả dụng', value: (vehicles || []).filter((v) => v.status === 'available').length, color: '#10b981' },
    { name: 'Đang dùng', value: (vehicles || []).filter((v) => v.status === 'in_use').length, color: '#3b82f6' },
    { name: 'Bảo trì', value: (vehicles || []).filter((v) => v.status === 'maintenance').length, color: '#f59e0b' },
    { name: 'Không hoạt động', value: (vehicles || []).filter((v) => v.status === 'inactive').length, color: '#6b7280' },
  ].filter((item) => item.value > 0)

  // Trips by Day (last 7 days)
  const getLast7Days = () => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      days.push(date.toISOString().split('T')[0])
    }
    return days
  }

  const tripsByDay = getLast7Days().map((date) => ({
    date: new Date(date).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' }),
    completed: (trips || []).filter(
      (t) => t.status === 'completed' && t.actual_end_time?.startsWith(date)
    ).length,
    inProgress: (trips || []).filter(
      (t) => t.status === 'in_progress' && t.actual_start_time?.startsWith(date)
    ).length,
    created: (trips || []).filter((t) => t.created_at?.startsWith(date)).length,
  }))

  // Incident Severity
  const incidentSeverityData = [
    { name: 'Thấp', value: (incidents || []).filter((i) => i.severity === 'low').length, color: '#10b981' },
    { name: 'Trung bình', value: (incidents || []).filter((i) => i.severity === 'medium').length, color: '#f59e0b' },
    { name: 'Cao', value: (incidents || []).filter((i) => i.severity === 'high').length, color: '#f97316' },
    { name: 'Nghiêm trọng', value: (incidents || []).filter((i) => i.severity === 'critical').length, color: '#ef4444' },
  ].filter((item) => item.value > 0)

  // Stats Cards
  const stats = [
    {
      label: 'Tổng chuyến',
      value: (trips || []).length,
      change: '+12%',
      icon: '🚛',
      color: 'blue',
    },
    {
      label: 'Hoàn thành',
      value: (trips || []).filter((t) => t.status === 'completed').length,
      change: '+8%',
      icon: '✅',
      color: 'green',
    },
    {
      label: 'Sự cố',
      value: (incidents || []).length,
      change: '-5%',
      icon: '⚠️',
      color: 'red',
    },
    {
      label: 'Xe hoạt động',
      value: (vehicles || []).filter((v) => v.status !== 'inactive').length,
      change: '+2',
      icon: '🚗',
      color: 'purple',
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white dark:text-white">Báo cáo & Thống kê</h1>
          <p className="text-gray-300 dark:text-gray-400 mt-1">
            Phân tích hiệu suất và xu hướng hoạt động
          </p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white"
        >
          <option value="7days">7 ngày qua</option>
          <option value="30days">30 ngày qua</option>
          <option value="90days">90 ngày qua</option>
        </select>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-4xl">{stat.icon}</span>
              <span
                className={`text-sm font-semibold ${
                  stat.change.startsWith('+') ? 'text-green-500' : stat.change.startsWith('-') ? 'text-red-500' : 'text-gray-500'
                }`}
              >
                {stat.change}
              </span>
            </div>
            <div className="text-3xl font-bold text-black dark:text-white mb-2">{stat.value}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trip Status Pie Chart */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
            Phân bố trạng thái chuyến
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={tripStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {tripStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Vehicle Status Bar Chart */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Trạng thái xe</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={vehicleStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {vehicleStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6">
        {/* Trips Trend Line Chart */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
            Xu hướng chuyến đi (7 ngày qua)
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={tripsByDay}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorInProgress" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="completed"
                stroke="#10b981"
                fillOpacity={1}
                fill="url(#colorCompleted)"
                name="Hoàn thành"
              />
              <Area
                type="monotone"
                dataKey="inProgress"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#colorInProgress)"
                name="Đang thực hiện"
              />
              <Area
                type="monotone"
                dataKey="created"
                stroke="#f59e0b"
                fillOpacity={1}
                fill="url(#colorCreated)"
                name="Tạo mới"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 3 */}
      {incidents.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Incident Severity */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
              Mức độ nghiêm trọng sự cố
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incidentSeverityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis dataKey="name" type="category" stroke="#9ca3af" width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                  {incidentSeverityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Stats */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Tổng quan</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/50 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Tỷ lệ hoàn thành</span>
                <span className="text-2xl font-bold text-green-500">
                  {(trips || []).length > 0
                    ? (((trips || []).filter((t) => t.status === 'completed').length / (trips || []).length) * 100).toFixed(1)
                    : 0}
                  %
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/50 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Tỷ lệ sự cố</span>
                <span className="text-2xl font-bold text-red-500">
                  {(trips || []).length > 0 ? (((incidents || []).length / (trips || []).length) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/50 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Xe đang hoạt động</span>
                <span className="text-2xl font-bold text-blue-500">
                  {(vehicles || []).filter((v) => v.status === 'in_use').length}/{(vehicles || []).length}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/50 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Chuyến đang thực hiện</span>
                <span className="text-2xl font-bold text-purple-500">
                  {(trips || []).filter((t) => t.status === 'in_progress').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
