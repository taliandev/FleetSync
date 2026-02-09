'use client'

import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import { ShieldAlert, Home, LogOut } from 'lucide-react'

export default function UnauthorizedPage() {
  const router = useRouter()
  const { user, logout } = useAuthStore()

  const handleGoHome = () => {
    // Redirect based on role
    switch (user?.role) {
      case 'admin':
        router.push('/admin')
        break
      case 'company_admin':
        router.push('/company')
        break
      case 'dispatcher':
        router.push('/dispatch')
        break
      case 'warehouse_manager':
        router.push('/warehouse')
        break
      case 'manager':
        router.push('/manager')
        break
      default:
        router.push('/login')
    }
  }

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mb-8 flex justify-center">
          <div className="w-24 h-24 bg-red-500/10 rounded-full flex items-center justify-center">
            <ShieldAlert className="w-12 h-12 text-red-500" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl font-bold text-white mb-4">Access Denied</h1>
        
        {/* Message */}
        <p className="text-gray-400 mb-2">
          You don't have permission to access this page.
        </p>
        
        {user && (
          <div className="mb-8 p-4 bg-white/5 border border-white/10 rounded-xl">
            <p className="text-sm text-gray-500 mb-1">Logged in as:</p>
            <p className="text-white font-medium">{user.email}</p>
            <p className="text-sm text-gray-400 mt-1">
              Role: <span className="text-blue-400 font-mono">{user.role}</span>
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleGoHome}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-white text-black rounded-xl font-semibold hover:bg-gray-100 transition-colors"
          >
            <Home className="w-5 h-5" />
            Go to Dashboard
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-white/5 border border-white/10 text-white rounded-xl font-semibold hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>

        {/* Help text */}
        <p className="mt-8 text-sm text-gray-600">
          If you believe this is an error, please contact your administrator.
        </p>
      </div>
    </div>
  )
}
