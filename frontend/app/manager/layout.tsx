// app/manager/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import ManagerSidebarLayout from '@/components/ManagerSidebarLayout'

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <ManagerSidebarLayout>
      <AuthGuard requiredRole="manager">
        {children}
      </AuthGuard>
    </ManagerSidebarLayout>
  )
}