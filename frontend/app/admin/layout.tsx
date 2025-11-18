// app/admin/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import SidebarLayout from '@/components/SidebarLayout'
import { ThemeProvider } from '@/contexts/ThemeContext'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SidebarLayout>
        <AuthGuard requiredRole="admin">
          {children}
        </AuthGuard>
      </SidebarLayout>
    </ThemeProvider>
  )
}