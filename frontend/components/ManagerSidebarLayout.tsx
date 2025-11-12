'use client'

import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import Link from 'next/link'

interface ManagerSidebarLayoutProps {
  children: React.ReactNode
}

const menuItems = [
  { path: '/manager', label: 'Bản đồ realtime', icon: '🗺️' },
  { path: '/manager/trips', label: 'Quản lý chuyến', icon: '🚚' },
  { path: '/manager/trips/create', label: 'Tạo chuyến mới', icon: '➕' },
  { path: '/manager/incidents', label: 'Sự cố', icon: '⚠️' },
  { path: '/manager/reports', label: 'Báo cáo', icon: '📊' },
]

export default function ManagerSidebarLayout({ children }: ManagerSidebarLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg fixed h-full">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-primary-600">SLog</h1>
          <p className="text-sm text-gray-500 mt-1">Manager Dashboard</p>
        </div>

        <nav className="mt-6">
          {menuItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== '/manager' && pathname?.startsWith(item.path))
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center px-6 py-3 text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors ${
                  isActive ? 'bg-primary-50 text-primary-600 border-r-2 border-primary-600' : ''
                }`}
              >
                <span className="mr-3 text-xl">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="absolute bottom-0 w-full p-6 border-t">
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700">{user?.full_name}</p>
            <p className="text-xs text-gray-500">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-64">
        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

