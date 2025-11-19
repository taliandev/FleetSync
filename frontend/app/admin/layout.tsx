// app/admin/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import AdminSidebarLayout from '@/components/AdminSidebarLayout'
import { ThemeProvider } from '@/contexts/ThemeContext'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AdminSidebarLayout>
        <AuthGuard requiredRole="admin">
          {children}
        </AuthGuard>
      </AdminSidebarLayout>
    </ThemeProvider>
  )
}