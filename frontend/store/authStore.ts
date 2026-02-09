import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface User {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'company_admin' | 'dispatcher' | 'warehouse_manager' | 'manager' | 'driver'
  status: string
  company_id?: string
  warehouse_ids?: string[]
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  _hasHydrated: boolean
  setAuth: (user: User) => void
  logout: () => void
  setHasHydrated: (value: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      _hasHydrated: false,
      setAuth: (user) => {
        console.log('[AuthStore] Setting auth:', { user })
        // Token is now in httpOnly cookie, managed by backend
        // We only store user info in localStorage
        set({ user, isAuthenticated: true })
      },
      logout: () => {
        console.log('[AuthStore] Logging out')
        // Call backend logout endpoint to clear httpOnly cookie
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'}/auth/logout`, {
          method: 'POST',
          credentials: 'include'
        }).catch(err => console.error('Logout API call failed:', err))
        
        // Clear user info from localStorage
        set({ user: null, isAuthenticated: false })
        
        // Redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '/login'
        }
      },
      setHasHydrated: (value) => {
        set({ _hasHydrated: value })
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      }),
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.error('Error rehydrating auth store:', error)
            return
          }
          
          if (!state) return
          
          // Update isAuthenticated based on user after rehydration
          if (state.user) {
            state.isAuthenticated = true
          } else {
            state.isAuthenticated = false
          }
          
          // Mark as hydrated
          state.setHasHydrated(true)
        }
      },
    }
  )
)

