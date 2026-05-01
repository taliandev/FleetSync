/**
 * Quota Error Handler
 * Centralized error handling for quota exceeded errors
 */

export interface QuotaErrorData {
  error: string
  message?: string
  current_usage?: number
  limit?: number
  percentage?: number
  resource_type?: string
  upgrade_url?: string
}

export interface QuotaErrorHandlerOptions {
  onError: (message: string) => void
  onUpgradePrompt?: (upgradeUrl: string) => void
  router?: any
}

/**
 * Handle quota exceeded error with user-friendly message
 */
export function handleQuotaError(
  err: any,
  resourceName: string,
  options: QuotaErrorHandlerOptions
): boolean {
  const { onError, onUpgradePrompt, router } = options

  // Check if it's a quota exceeded error
  if (err.response?.data?.error === 'quota_exceeded') {
    const data: QuotaErrorData = err.response.data
    const currentUsage = data.current_usage || 0
    const limit = data.limit || 0
    const upgradeUrl = data.upgrade_url || '/company/subscription/upgrade'

    // Resource name mapping for Vietnamese
    const resourceNameVi = getResourceNameVi(resourceName)

    // Build error message
    const message =
      `Đã đạt giới hạn ${resourceNameVi} (${currentUsage}/${limit}). ` +
      `Vui lòng nâng cấp gói để tạo thêm ${resourceNameVi}.`

    onError(message)

    // Optional: Prompt for upgrade after 2 seconds
    if (onUpgradePrompt || router) {
      setTimeout(() => {
        if (confirm(`Bạn có muốn nâng cấp gói ngay bây giờ?`)) {
          if (onUpgradePrompt) {
            onUpgradePrompt(upgradeUrl)
          } else if (router) {
            router.push(upgradeUrl)
          }
        }
      }, 2000)
    }

    return true // Handled
  }

  return false // Not a quota error
}

/**
 * Get Vietnamese resource name
 */
function getResourceNameVi(resourceType: string): string {
  const mapping: Record<string, string> = {
    warehouses: 'số lượng kho',
    vehicles: 'số lượng xe',
    drivers: 'số lượng tài xế',
    trips: 'số lượng chuyến đi',
    users: 'số lượng người dùng',
  }

  return mapping[resourceType] || resourceType
}

/**
 * Extract error message from API response
 */
export function getErrorMessage(err: any, defaultMessage: string): string {
  return (
    err.response?.data?.message ||
    err.response?.data?.error ||
    err.message ||
    defaultMessage
  )
}
