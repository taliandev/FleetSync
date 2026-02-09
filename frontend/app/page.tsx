'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

export default function Home() {
  const router = useRouter()
  const { user, isAuthenticated, _hasHydrated } = useAuthStore()

  useEffect(() => {
    // Wait for hydration
    if (!_hasHydrated) {
      return
    }

    // If authenticated, redirect to appropriate dashboard
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        router.push('/admin')
      } else if (user.role === 'company_admin' || user.role === 'dispatcher') {
        router.push('/company')
      } else if (user.role === 'warehouse_manager') {
        router.push('/warehouse')
      } else if (user.role === 'driver') {
        router.push('/driver')
      } else {
        router.push('/company')
      }
    } else {
      // Not authenticated - redirect to landing page
      router.push('/landing')
    }
  }, [_hasHydrated, isAuthenticated, user, router])

  return (
    <div className="flex items-center justify-center min-h-screen bg-white dark:bg-zinc-950">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-bold text-2xl">F</span>
        </div>
        <h1 className="text-2xl font-bold text-black dark:text-white mb-2">FleetSync</h1>
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}

