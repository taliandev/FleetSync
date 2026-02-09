'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  getIncident,
  getIncidentActions,
  getIncidentResources,
  getIncidentCommunications,
  acknowledgeIncident,
  createIncidentAction,
  dispatchResource,
  updateResource,
  logCommunication,
  escalateIncident,
  resolveIncident,
  getUsers,
} from '@/lib/api'
import { AcknowledgeModal, DispatchModal, CommentModal } from '@/components/IncidentModals'
import { LogCommModal, EscalateModal, ResolveModal } from '@/components/IncidentModalsExtended'

export default function IncidentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const incidentId = params.id as string

  const [incident, setIncident] = useState<any>(null)
  const [actions, setActions] = useState<any[]>([])
  const [resources, setResources] = useState<any[]>([])
  const [communications, setCommunications] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Modals
  const [showAcknowledgeModal, setShowAcknowledgeModal] = useState(false)
  const [showDispatchModal, setShowDispatchModal] = useState(false)
  const [showCommentModal, setShowCommentModal] = useState(false)
  const [showLogCommModal, setShowLogCommModal] = useState(false)
  const [showEscalateModal, setShowEscalateModal] = useState(false)
  const [showResolveModal, setShowResolveModal] = useState(false)

  useEffect(() => {
    loadData()
    loadUsers()
  }, [incidentId])

  const loadData = async () => {
    try {
      const [incidentData, actionsData, resourcesData, commsData] = await Promise.all([
        getIncident(incidentId),
        getIncidentActions(incidentId),
        getIncidentResources(incidentId),
        getIncidentCommunications(incidentId),
      ])
      setIncident(incidentData)
      setActions(actionsData)
      setResources(resourcesData)
      setCommunications(commsData)
    } catch (error) {
      console.error('Failed to load incident:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const loadUsers = async () => {
    try {
      const usersData = await getUsers({ role: 'manager' })
      setUsers(usersData)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadData()
  }

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      low: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      medium: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      critical: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 animate-pulse',
    }
    return colors[severity] || colors.medium
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      reported: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      acknowledged: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      in_progress: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
      resolved: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      closed: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    return colors[status] || colors.reported
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      reported: 'Đã báo cáo',
      acknowledged: 'Đã xác nhận',
      in_progress: 'Đang xử lý',
      resolved: 'Đã giải quyết',
      closed: 'Đã đóng',
    }
    return labels[status] || status
  }

  const getIncidentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      accident: '🚗 Tai nạn',
      breakdown: '🔧 Xe hỏng',
      traffic: '🚦 Tắc đường',
      weather: '🌧️ Thời tiết xấu',
      landslide: '⛰️ Sạt lở',
      flood: '🌊 Ngập lụt',
      road_closed: '🚧 Đường bị chặn',
      other: '📝 Khác',
    }
    return labels[type] || type
  }

  const getResourceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      tow_truck: '🚛 Xe cứu hộ',
      replacement_vehicle: '🚐 Xe thay thế',
      mechanic: '🔧 Thợ sửa xe',
      medical: '🏥 Y tế',
      police: '👮 Công an',
      other: '📦 Khác',
    }
    return labels[type] || type
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!incident) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-white">Không tìm thấy sự cố</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="text-white hover:text-gray-200 mb-2 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Quay lại
          </button>
          <h1 className="text-3xl font-bold text-white">Chi tiết sự cố: {incident.incident_code}</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white font-medium"
          >
            {refreshing ? 'Đang tải...' : 'Làm mới'}
          </button>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getSeverityColor(incident.severity)}`}>
            {incident.severity?.toUpperCase()}
          </span>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(incident.status)}`}>
            {getStatusLabel(incident.status)}
          </span>
        </div>
      </div>

      {/* SLA Indicators */}
      {(incident.acknowledge_sla_met !== null || incident.resolve_sla_met !== null) && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">SLA Compliance:</span>
            {incident.acknowledge_sla_met !== null && (
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                incident.acknowledge_sla_met 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                  : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
              }`}>
                Acknowledge: {incident.acknowledge_sla_met ? '✓ Met' : '✗ Missed'}
              </span>
            )}
            {incident.resolve_sla_met !== null && (
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                incident.resolve_sla_met
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                  : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
              }`}>
                Resolve: {incident.resolve_sla_met ? '✓ Met' : '✗ Missed'}
              </span>
            )}
            {incident.escalated && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400">
                🚨 Escalated
              </span>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      {incident.status !== 'resolved' && incident.status !== 'closed' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Thao tác nhanh</h2>
          <div className="flex flex-wrap gap-3">
            {incident.status === 'reported' && (
              <button
                onClick={() => setShowAcknowledgeModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                ✓ Xác nhận tiếp nhận
              </button>
            )}
            <button
              onClick={() => setShowDispatchModal(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium"
            >
              🚛 Điều phối tài nguyên
            </button>
            <button
              onClick={() => setShowCommentModal(true)}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium"
            >
              💬 Thêm ghi chú
            </button>
            <button
              onClick={() => setShowLogCommModal(true)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium"
            >
              📞 Ghi nhận liên lạc
            </button>
            <button
              onClick={() => setShowEscalateModal(true)}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium"
            >
              ⬆️ Leo thang
            </button>
            {incident.status === 'in_progress' && (
              <button
                onClick={() => setShowResolveModal(true)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium"
              >
                ✓ Giải quyết
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Incident Info */}
          <IncidentInfoCard incident={incident} getIncidentTypeLabel={getIncidentTypeLabel} />

          {/* Timeline */}
          <TimelineCard actions={actions} />

          {/* Resources */}
          <ResourcesCard 
            resources={resources} 
            getResourceTypeLabel={getResourceTypeLabel}
            onUpdate={handleRefresh}
          />

          {/* Communications */}
          <CommunicationsCard communications={communications} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Driver Info */}
          <DriverInfoCard incident={incident} />

          {/* Trip Info */}
          {incident.trip && <TripInfoCard trip={incident.trip} />}

          {/* Impact Assessment */}
          {(incident.estimated_delay_minutes || incident.actual_delay_minutes || incident.cost_impact) && (
            <ImpactCard incident={incident} />
          )}
        </div>
      </div>

      {/* Modals */}
      <AcknowledgeModal
        show={showAcknowledgeModal}
        onClose={() => setShowAcknowledgeModal(false)}
        onSubmit={async (data) => {
          await acknowledgeIncident(incidentId, data)
          await handleRefresh()
        }}
        users={users}
      />

      <DispatchModal
        show={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        onSubmit={async (data) => {
          await dispatchResource(incidentId, data)
          await handleRefresh()
        }}
      />

      <CommentModal
        show={showCommentModal}
        onClose={() => setShowCommentModal(false)}
        onSubmit={async (data) => {
          await createIncidentAction(incidentId, data)
          await handleRefresh()
        }}
      />

      <LogCommModal
        show={showLogCommModal}
        onClose={() => setShowLogCommModal(false)}
        onSubmit={async (data) => {
          await logCommunication(incidentId, data)
          await handleRefresh()
        }}
        users={users}
      />

      <EscalateModal
        show={showEscalateModal}
        onClose={() => setShowEscalateModal(false)}
        onSubmit={async (data) => {
          await escalateIncident(incidentId, data)
          await handleRefresh()
        }}
        users={users}
      />

      <ResolveModal
        show={showResolveModal}
        onClose={() => setShowResolveModal(false)}
        onSubmit={async (data) => {
          await resolveIncident(incidentId, data)
          await handleRefresh()
        }}
      />
    </div>
  )
}

// Component cards will be added in next file
function IncidentInfoCard({ incident, getIncidentTypeLabel }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Thông tin sự cố</h2>
      <div className="space-y-4">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Loại sự cố</p>
          <p className="text-lg font-semibold text-black dark:text-white">
            {getIncidentTypeLabel(incident.incident_type)}
          </p>
        </div>
        {incident.description && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Mô tả</p>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{incident.description}</p>
          </div>
        )}
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Thời gian báo cáo</p>
          <p className="text-black dark:text-white">
            {new Date(incident.created_at).toLocaleString('vi-VN')}
          </p>
        </div>
        {incident.location && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Vị trí</p>
            <p className="text-black dark:text-white">
              {JSON.parse(incident.location).address || `${JSON.parse(incident.location).lat}, ${JSON.parse(incident.location).lng}`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function TimelineCard({ actions }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Timeline</h2>
      <div className="space-y-4">
        {actions.map((action: any, index: number) => (
          <div key={action.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              {index < actions.length - 1 && <div className="w-0.5 h-full bg-gray-300 dark:bg-gray-700 mt-2"></div>}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-black dark:text-white">{action.description}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {action.user?.full_name || 'System'} • {new Date(action.created_at).toLocaleString('vi-VN')}
                  </p>
                </div>
                <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                  {action.action_type}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ResourcesCard({ resources, getResourceTypeLabel, onUpdate }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Tài nguyên đã điều phối</h2>
      {resources.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">Chưa có tài nguyên nào được điều phối</p>
      ) : (
        <div className="space-y-4">
          {resources.map((resource: any) => (
            <div key={resource.id} className="border border-gray-200 dark:border-white/10 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold text-black dark:text-white">
                    {getResourceTypeLabel(resource.resource_type)}
                  </p>
                  {resource.provider && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">{resource.provider}</p>
                  )}
                </div>
                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                  resource.status === 'completed' ? 'bg-green-100 text-green-800' :
                  resource.status === 'arrived' ? 'bg-blue-100 text-blue-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {resource.status}
                </span>
              </div>
              {resource.contact_phone && (
                <p className="text-sm text-gray-600 dark:text-gray-400">📞 {resource.contact_phone}</p>
              )}
              {resource.estimated_cost && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  💰 {resource.actual_cost || resource.estimated_cost} VND
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CommunicationsCard({ communications }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Lịch sử liên lạc</h2>
      {communications.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">Chưa có ghi nhận liên lạc</p>
      ) : (
        <div className="space-y-3">
          {communications.map((comm: any) => (
            <div key={comm.id} className="border-l-4 border-blue-500 pl-4 py-2">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                  {comm.communication_type}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(comm.created_at).toLocaleString('vi-VN')}
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300">{comm.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function DriverInfoCard({ incident }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Tài xế</h2>
      <div className="space-y-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Họ tên</p>
          <p className="font-medium text-black dark:text-white">{incident.driver?.full_name || '—'}</p>
        </div>
        {incident.driver?.phone && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Số điện thoại</p>
            <p className="font-medium text-black dark:text-white">{incident.driver.phone}</p>
          </div>
        )}
      </div>
    </div>
  )
}

function TripInfoCard({ trip }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Chuyến đi</h2>
      <div className="space-y-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Mã chuyến</p>
          <p className="font-medium text-black dark:text-white">{trip.trip_code}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Trạng thái</p>
          <p className="font-medium text-black dark:text-white">{trip.status}</p>
        </div>
      </div>
    </div>
  )
}

function ImpactCard({ incident }: any) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Tác động</h2>
      <div className="space-y-3">
        {incident.estimated_delay_minutes && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Delay ước tính</p>
            <p className="font-medium text-black dark:text-white">{incident.estimated_delay_minutes} phút</p>
          </div>
        )}
        {incident.actual_delay_minutes && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Delay thực tế</p>
            <p className="font-medium text-black dark:text-white">{incident.actual_delay_minutes} phút</p>
          </div>
        )}
        {incident.cost_impact && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Chi phí phát sinh</p>
            <p className="font-medium text-black dark:text-white">
              {incident.cost_impact.toLocaleString()} VND
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
