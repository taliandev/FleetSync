// app/admin/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import SidebarLayout from '@/components/SidebarLayout'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarLayout>
      <AuthGuard requiredRole="admin">
        {children}
      </AuthGuard>
    </SidebarLayout>
  )
}