'use client'

import { AlertTriangle, X, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface QuotaWarningProps {
  resourceType: string
  resourceLabel: string
  current: number
  max: number
  onClose?: () => void
}

export default function QuotaWarning({
  resourceType,
  resourceLabel,
  current,
  max,
  onClose
}: QuotaWarningProps) {
  const [dismissed, setDismissed] = useState(false)

  if (max === -1) return null // Unlimited
  
  const percentage = (current / max) * 100
  
  // Only show warning at 80% or above
  if (percentage < 80) return null
  
  if (dismissed) return null

  const isExceeded = percentage >= 100
  const isNearLimit = percentage >= 80 && percentage < 100

  const handleDismiss = () => {
    setDismissed(true)
    onClose?.()
  }

  return (
    <div
      className={`relative rounded-xl p-4 border-2 ${
        isExceeded
          ? 'bg-red-50 dark:bg-red-900/20 border-red-500 dark:border-red-500/50'
          : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500 dark:border-yellow-500/50'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-lg ${
            isExceeded
              ? 'bg-red-100 dark:bg-red-900/40'
              : 'bg-yellow-100 dark:bg-yellow-900/40'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 ${
              isExceeded
                ? 'text-red-600 dark:text-red-400'
                : 'text-yellow-600 dark:text-yellow-400'
            }`}
          />
        </div>

        <div className="flex-1">
          <h3
            className={`font-semibold mb-1 ${
              isExceeded
                ? 'text-red-900 dark:text-red-200'
                : 'text-yellow-900 dark:text-yellow-200'
            }`}
          >
            {isExceeded ? '⛔ Đã đạt giới hạn' : '⚠️ Sắp đạt giới hạn'}
          </h3>
          <p
            className={`text-sm mb-3 ${
              isExceeded
                ? 'text-red-800 dark:text-red-300'
                : 'text-yellow-800 dark:text-yellow-300'
            }`}
          >
            {isExceeded ? (
              <>
                Bạn đã sử dụng <strong>{current}</strong> / <strong>{max}</strong>{' '}
                {resourceLabel} ({percentage.toFixed(0)}%). Vui lòng nâng cấp gói để tiếp tục.
              </>
            ) : (
              <>
                Bạn đã sử dụng <strong>{current}</strong> / <strong>{max}</strong>{' '}
                {resourceLabel} ({percentage.toFixed(0)}%). Hãy nâng cấp để tránh gián đoạn.
              </>
            )}
          </p>

          <Link
            href="/settings/subscription"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              isExceeded
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-yellow-600 hover:bg-yellow-700 text-white'
            }`}
          >
            {isExceeded ? 'Nâng cấp ngay' : 'Xem gói nâng cấp'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <button
          onClick={handleDismiss}
          className={`p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
            isExceeded
              ? 'text-red-600 dark:text-red-400'
              : 'text-yellow-600 dark:text-yellow-400'
          }`}
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
