// app/dispatch/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import { ThemeProvider } from '@/contexts/ThemeContext'
import DispatchSidebarLayout from '@/components/DispatchSidebarLayout'

export default function DispatchLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <DispatchSidebarLayout>
        <AuthGuard requiredRole="dispatcher">
          {children}
        </AuthGuard>
      </DispatchSidebarLayout>
    </ThemeProvider>
  )
}
