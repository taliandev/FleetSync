export interface ChatTemplate {
  id: string
  name: string
  content: string
  category: string
  variables: string[]
  usage_count: number
  is_active: boolean
  created_by: string
  created_at: string
  updated_at: string
}

export type ChatTemplateCategory = 
  | 'confirmation'
  | 'incident'
  | 'request'
  | 'notification'
  | 'safety'
  | 'delivery'
  | 'general'

export const TEMPLATE_CATEGORIES: Record<ChatTemplateCategory, { label: string; icon: string; color: string }> = {
  confirmation: { label: 'Xác nhận', icon: '✓', color: 'green' },
  incident: { label: 'Sự cố', icon: '⚠️', color: 'red' },
  request: { label: 'Yêu cầu', icon: '📋', color: 'blue' },
  notification: { label: 'Thông báo', icon: '🔔', color: 'yellow' },
  safety: { label: 'An toàn', icon: '🛡️', color: 'orange' },
  delivery: { label: 'Giao hàng', icon: '📦', color: 'purple' },
  general: { label: 'Chung', icon: '💬', color: 'gray' },
}
