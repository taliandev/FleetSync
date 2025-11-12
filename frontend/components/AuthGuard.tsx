'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: 'admin' | 'manager' | 'driver'
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter()
  const { user, isAuthenticated, token, _hasHydrated, setHasHydrated } = useAuthStore()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    // If not hydrated yet, wait a bit for zustand to rehydrate
    if (!_hasHydrated) {
      // Check localStorage directly as fallback
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('auth-storage')
        if (stored) {
          try {
            const parsed = JSON.parse(stored)
            if (parsed.state?.token && parsed.state?.user) {
              // Zustand will hydrate, but we can set flag early
              setTimeout(() => setHasHydrated(true), 100)
            } else {
              setHasHydrated(true)
            }
          } catch {
            setHasHydrated(true)
          }
        } else {
          setHasHydrated(true)
        }
      }
      return
    }

    // After hydration, check authentication
    if (!token || !isAuthenticated || !user) {
      router.push('/login')
      return
    }

    // Check role if required
    if (requiredRole && user.role !== requiredRole) {
      router.push('/login')
      return
    }

    setIsChecking(false)
  }, [_hasHydrated, token, isAuthenticated, user, requiredRole, router, setHasHydrated])

  // Show loading while checking or not hydrated
  if (!_hasHydrated || isChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

