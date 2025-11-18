// app/manager/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'
import { ThemeProvider } from '@/contexts/ThemeContext'

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ManagerSidebarLayout>
        <AuthGuard requiredRole="manager">
          {children}
        </AuthGuard>
      </ManagerSidebarLayout>
    </ThemeProvider>
  )
}