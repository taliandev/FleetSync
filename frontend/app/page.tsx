'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import Image from 'next/image'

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
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      <div className="text-center">
        <div className="mb-6 animate-pulse">
          <Image
            src="/asset/Logo-main.jpeg"
            alt="FleetSync Logo"
            width={80}
            height={80}
            className="rounded-2xl shadow-2xl mx-auto"
            priority
          />
        </div>
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}

