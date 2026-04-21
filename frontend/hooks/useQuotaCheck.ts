'use client'

import { useState, useCallback } from 'react'
import { checkQuota } from '@/lib/api'

interface QuotaCheckResult {
  allowed: boolean
  current: number
  max: number
  percentage: number
}

export function useQuotaCheck(companyId: string) {
  const [checking, setChecking] = useState(false)
  const [lastCheck, setLastCheck] = useState<Record<string, QuotaCheckResult>>({})

  const check = useCallback(
    async (resourceType: string): Promise<QuotaCheckResult> => {
      setChecking(true)
      try {
        const response = await checkQuota(companyId, resourceType)
        const result: QuotaCheckResult = {
          allowed: response.allowed,
          current: response.current_usage,
          max: response.quota_limit,
          percentage: response.percentage
        }
        setLastCheck((prev) => ({ ...prev, [resourceType]: result }))
        return result
      } catch (error) {
        console.error('Quota check failed:', error)
        // Default to allowed on error to avoid blocking users
        return {
          allowed: true,
          current: 0,
          max: -1,
          percentage: 0
        }
      } finally {
        setChecking(false)
      }
    },
    [companyId]
  )

  const checkAndWarn = useCallback(
    async (
      resourceType: string,
      onExceeded?: () => void,
      onWarning?: () => void
    ): Promise<boolean> => {
      const result = await check(resourceType)

      if (!result.allowed) {
        onExceeded?.()
        return false
      }

      if (result.percentage >= 80) {
        onWarning?.()
      }

      return true
    },
    [check]
  )

  return {
    check,
    checkAndWarn,
    checking,
    lastCheck
  }
}
