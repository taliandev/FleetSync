'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: 'admin' | 'manager' | 'driver'|'company_admin'|'dispatcher'|'warehouse_manager'
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter()
  const { user, isAuthenticated, _hasHydrated, setHasHydrated, setAuth } = useAuthStore()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      // If not hydrated yet, wait a bit for zustand to rehydrate
      if (!_hasHydrated) {
        // Check localStorage directly as fallback
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('auth-storage')
          if (stored) {
            try {
              const parsed = JSON.parse(stored)
              if (parsed.state?.user) {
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
      // If no user in store but we might have a cookie, try to fetch profile
      if (!user || !isAuthenticated) {
        try {
          // Try to fetch profile using cookie
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
          const response = await fetch(`${apiUrl}/auth/profile`, {
            credentials: 'include'
          })
          
          if (response.ok) {
            const userData = await response.json()
            console.log('[AuthGuard] Fetched user from profile API:', userData)
            setAuth(userData)
            
            // Check role if required
            if (requiredRole && userData.role !== requiredRole) {
              router.push('/unauthorized')
              return
            }
            
            setIsChecking(false)
            return
          }
        } catch (error) {
          console.error('[AuthGuard] Failed to fetch profile:', error)
        }
        
        // No user and couldn't fetch profile, redirect to login
        router.push('/login')
        return
      }

      // Check role if required
      if (requiredRole && user.role !== requiredRole) {
        router.push('/unauthorized')
        return
      }

      setIsChecking(false)
    }

    checkAuth()
  }, [_hasHydrated, isAuthenticated, user, requiredRole, router, setHasHydrated, setAuth])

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

