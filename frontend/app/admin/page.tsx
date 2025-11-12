'use client'

import AuthGuard from '@/components/AuthGuard'
import SidebarLayout from '@/components/SidebarLayout'

export default function AdminDashboard() {
  return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Tổng số tài khoản</p>
                <p className="text-2xl font-bold mt-2">-</p>
              </div>
              <div className="text-3xl">👥</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Tổng số xe</p>
                <p className="text-2xl font-bold mt-2">-</p>
              </div>
              <div className="text-3xl">🚛</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Chuyến đang thực hiện</p>
                <p className="text-2xl font-bold mt-2">-</p>
              </div>
              <div className="text-3xl">🗺️</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Sự cố chưa xử lý</p>
                <p className="text-2xl font-bold mt-2">-</p>
              </div>
              <div className="text-3xl">⚠️</div>
            </div>
          </div>
        </div>
      </div>
  )
}
