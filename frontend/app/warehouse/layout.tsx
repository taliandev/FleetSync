// app/warehouse/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import { ThemeProvider } from '@/contexts/ThemeContext'
import WarehouseSidebarLayout from '@/components/WarehouseSidebarLayout'

export default function WarehouseLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <WarehouseSidebarLayout>
        <AuthGuard requiredRole="warehouse_manager">
          {children}
        </AuthGuard>
      </WarehouseSidebarLayout>
    </ThemeProvider>
  )
}
