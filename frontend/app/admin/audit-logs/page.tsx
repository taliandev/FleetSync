'use client'

import { useState } from 'react'

export default function AdminAuditLogsPage() {
  const [filterType, setFilterType] = useState('all')
  const [filterUser, setFilterUser] = useState('all')

  // Mock data - sẽ thay bằng API call thực
  const logs = [
    {
      id: '1',
      timestamp: '2025-11-19 14:30:25',
      user: 'admin@example.com',
      action: 'CREATE',
      resource: 'User',
      details: 'Created new user: john.doe@example.com',
      ip: '192.168.1.100',
      status: 'success',
    },
    {
      id: '2',
      timestamp: '2025-11-19 14:25:10',
      user: 'manager@example.com',
      action: 'UPDATE',
      resource: 'Vehicle',
      details: 'Updated vehicle status: 29A-12345 to maintenance',
      ip: '192.168.1.101',
      status: 'success',
    },
    {
      id: '3',
      timestamp: '2025-11-19 14:20:45',
      user: 'admin@example.com',
      action: 'DELETE',
      resource: 'Driver',
      details: 'Deleted driver: Nguyen Van A',
      ip: '192.168.1.100',
      status: 'success',
    },
    {
      id: '4',
      timestamp: '2025-11-19 14:15:30',
      user: 'manager@example.com',
      action: 'CREATE',
      resource: 'Trip',
      details: 'Created new trip: TRIP-2025-001',
      ip: '192.168.1.101',
      status: 'success',
    },
    {
      id: '5',
      timestamp: '2025-11-19 14:10:15',
      user: 'admin@example.com',
      action: 'UPDATE',
      resource: 'Settings',
      details: 'Updated system settings: notification preferences',
      ip: '192.168.1.100',
      status: 'success',
    },
  ]

  const getActionBadge = (action: string) => {
    const colors: Record<string, string> = {
      CREATE: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      UPDATE: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      DELETE: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      LOGIN: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[action] || ''}`}>
        {action}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-black dark:text-white">Audit Logs</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Theo dõi tất cả hoạt động và thay đổi trong hệ thống
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Action Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
            >
              <option value="all">All Actions</option>
              <option value="CREATE">Create</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
              <option value="LOGIN">Login</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              User
            </label>
            <select
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
            >
              <option value="all">All Users</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date From
            </label>
            <input
              type="date"
              className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date To
            </label>
            <input
              type="date"
              className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
            <thead className="bg-gray-50 dark:bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Timestamp
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  User
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Action
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Resource
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Details
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-white/10">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {log.timestamp}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-black dark:text-white font-medium">
                    {log.user}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getActionBadge(log.action)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {log.resource}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {log.details}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-500">
                    {log.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Showing 1-5 of 100 logs
        </span>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5">
            Previous
          </button>
          <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
