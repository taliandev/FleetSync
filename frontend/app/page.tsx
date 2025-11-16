'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

export default function Home() {
  const router = useRouter()
  const { user, isAuthenticated, _hasHydrated } = useAuthStore()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Wait for hydration
    if (!_hasHydrated) {
      return
    }

    if (isAuthenticated && user) {
      // Redirect based on role
      if (user.role === 'admin') {
        router.push('/admin')
      } else if (user.role === 'manager') {
        router.push('/manager')
      } else {
        router.push('/login')
      }
    } else {
      // Redirect to landing page instead of login
      router.push('/landing')
    }
    setChecking(false)
  }, [_hasHydrated, isAuthenticated, user, router])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">SLog</h1>
        <p className="text-gray-600">Đang chuyển hướng...</p>
      </div>
    </div>
  )
}

