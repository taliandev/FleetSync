'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { transferRequestService } from '@/services/transferRequestService'
import { TransferRequest, TransferRequestStatus } from '@/types/transfer-request'
import AssignSourceModal from '@/components/AssignSourceModal'
import CreateTripFromTRModal from '@/components/CreateTripFromTRModal'
import AllocationReviewModal from '@/components/AllocationReviewModal'

const statusColors: Record<TransferRequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  allocated: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  partial_allocated: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  assigned: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  partial_assigned: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  picking: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400',
  ready_to_ship: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  partial_ready: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  fulfilling: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400',
  fulfilled: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400',
  completed: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
}

const statusLabels: Record<TransferRequestStatus, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  allocated: 'Đã phân bổ',
  partial_allocated: 'Phân bổ một phần',
  assigned: 'Đã phân kho',
  partial_assigned: 'Chỉ định một phần',
  picking: 'Đang lấy hàng',
  ready_to_ship: 'Sẵn sàng vận chuyển',
  partial_ready: 'Thiếu hàng',
  fulfilling: 'Đang thực hiện',
  fulfilled: 'Đã hoàn thành',
  completed: 'Hoàn thành',
  rejected: 'Từ chối',
  cancelled: 'Đã hủy',
}

export default function TransferRequestDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [request, setRequest] = useState<TransferRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [showCreateTripModal, setShowCreateTripModal] = useState(false)
  const [showAssignSourceModal, setShowAssignSourceModal] = useState(false)
  const [showAllocationReviewModal, setShowAllocationReviewModal] = useState(false)

  useEffect(() => {
    loadRequest()
  }, [id])

  const loadRequest = async () => {
    try {
      setLoading(true)
      const data = await transferRequestService.getTransferRequest(id)
      console.log('📦 [TR DETAIL] Transfer Request loaded:', {
        id: data.id,
        request_number: data.request_number,
        from_warehouse_id: data.from_warehouse_id,
        to_warehouse_id: data.to_warehouse_id,
        status: data.status,
      })
      setRequest(data)
    } catch (error) {
      console.error('Failed to load transfer request:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTrip = async (tripId: string, tripCode: string) => {
    alert(`Tạo chuyến xe thành công!\nMã chuyến: ${tripCode}`)
    router.push(`/dispatch/trips/${tripId}`)
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Không tìm thấy yêu cầu</p>
          <button
            onClick={() => router.back()}
            className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Quay lại
          </button>
        </div>
      </div>
    )
  }

  const canCreateTrip = request.status === 'ready_to_ship' || request.status === 'partial_ready'
  const canAssignSource = request.status === 'approved' && !request.from_warehouse_id
  const canReviewAllocations = request.status === 'allocated' || request.status === 'partial_allocated' || request.status === 'partial_assigned'
  
  const handleAutoAllocate = async () => {
    try {
      setActionLoading(true)
      await transferRequestService.allocateInventoryV2(id)
      alert('Phân bổ tự động thành công!')
      await loadRequest()
      setShowAllocationReviewModal(true)
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.error || 'Không thể phân bổ'}`)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-black dark:text-white">{request.request_number}</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Chi tiết yêu cầu chuyển kho</p>
          </div>
        </div>

        <div className="flex gap-3">
          {canAssignSource && (
            <>
              <button
                onClick={handleAutoAllocate}
                disabled={actionLoading}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                🤖 Phân bổ tự động
              </button>
              <button
                onClick={() => setShowAssignSourceModal(true)}
                disabled={actionLoading}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                ✋ Chọn kho thủ công
              </button>
            </>
          )}
          
          {canReviewAllocations && (
            <button
              onClick={() => setShowAllocationReviewModal(true)}
              disabled={actionLoading}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              📋 Xem xét phân bổ
            </button>
          )}
          
          {canCreateTrip && (
            <button
              onClick={() => setShowCreateTripModal(true)}
              disabled={actionLoading}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              Tạo chuyến xe
            </button>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-4">
        <span className={`px-4 py-2 text-sm font-medium rounded-full ${statusColors[request.status]}`}>
          {statusLabels[request.status]}
        </span>
        {request.retry_count > 0 && (
          <span className="px-4 py-2 text-sm font-medium rounded-full bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400">
            Retry: {request.retry_count}
          </span>
        )}
      </div>

      {/* Request Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Info */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Thông tin cơ bản</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Từ kho</label>
              <p className="text-black dark:text-white font-medium">{request.from_warehouse?.name || 'Chưa phân'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Đến kho</label>
              <p className="text-black dark:text-white font-medium">{request.to_warehouse?.name}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Độ ưu tiên</label>
              <p className="text-black dark:text-white font-medium capitalize">{request.priority}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Ngày giao mong muốn</label>
              <p className="text-black dark:text-white font-medium">{formatDate(request.requested_delivery_date)}</p>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Timeline</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Ngày tạo</label>
              <p className="text-black dark:text-white font-medium">{formatDate(request.created_at)}</p>
            </div>
            {request.approved_at && (
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Ngày duyệt</label>
                <p className="text-black dark:text-white font-medium">{formatDate(request.approved_at)}</p>
              </div>
            )}
            {request.picking_started_at && (
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Bắt đầu lấy hàng</label>
                <p className="text-black dark:text-white font-medium">{formatDate(request.picking_started_at)}</p>
              </div>
            )}
            {request.picking_confirmed_at && (
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Xác nhận sẵn sàng</label>
                <p className="text-black dark:text-white font-medium">{formatDate(request.picking_confirmed_at)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
        <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Danh sách hàng hóa</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-black/50 border-b border-gray-200 dark:border-white/10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Sản phẩm</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">SKU</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Yêu cầu</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Thực tế</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-white/10">
              {request.items?.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-sm text-black dark:text-white">{item.product?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{item.product?.sku}</td>
                  <td className="px-4 py-3 text-sm text-right text-black dark:text-white">
                    {item.requested_quantity} {item.unit}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-black dark:text-white">
                    {item.fulfilled_quantity ? `${item.fulfilled_quantity} ${item.unit}` : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      item.fulfillment_status === 'full' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                      item.fulfillment_status === 'partial' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                    }`}>
                      {item.fulfillment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notes */}
      {request.notes && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Ghi chú</h2>
          <p className="text-gray-600 dark:text-gray-400">{request.notes}</p>
        </div>
      )}

      {/* Rejection History */}
      {request.rejection_history && request.rejection_history.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Lịch sử từ chối</h2>
          <div className="space-y-4">
            {request.rejection_history.map((record, index) => (
              <div key={index} className="border-l-4 border-red-500 pl-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">{formatDate(record.timestamp)}</p>
                <p className="text-black dark:text-white font-medium">{record.reason}</p>
                {record.available_qty && record.available_qty.length > 0 && (
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Số lượng có sẵn:
                    {record.available_qty.map((qty, i) => (
                      <div key={i}>
                        - Yêu cầu: {qty.requested_quantity}, Có sẵn: {qty.available_quantity}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Trip Modal */}
      {showCreateTripModal && request && (
        <CreateTripFromTRModal
          request={request}
          onClose={() => setShowCreateTripModal(false)}
          onSuccess={(tripId, tripCode) => {
            setShowCreateTripModal(false)
            handleCreateTrip(tripId, tripCode)
          }}
        />
      )}

      {/* Assign Source Modal */}
      {showAssignSourceModal && request && (
        <AssignSourceModal
          requestId={id}
          toWarehouseId={request.to_warehouse_id}
          onClose={() => setShowAssignSourceModal(false)}
          onSuccess={() => {
            loadRequest()
            setShowAssignSourceModal(false)
          }}
        />
      )}

      {/* Allocation Review Modal */}
      {showAllocationReviewModal && request && (
        <AllocationReviewModal
          requestId={id}
          onClose={() => setShowAllocationReviewModal(false)}
          onSuccess={() => {
            loadRequest()
            setShowAllocationReviewModal(false)
          }}
        />
      )}
    </div>
  )
}
