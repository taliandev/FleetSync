// app/company/layout.tsx
'use client'

import AuthGuard from '@/components/AuthGuard'
import { ThemeProvider } from '@/contexts/ThemeContext'
import CompanySidebarLayout from '@/components/CompanySidebarLayout'

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <CompanySidebarLayout>
        <AuthGuard requiredRole="company_admin">
          {children}
        </AuthGuard>
      </CompanySidebarLayout>
    </ThemeProvider>
  )
}
