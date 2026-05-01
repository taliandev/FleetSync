'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { TransferRequest, TransferRequestStatus } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuthStore } from '@/store/authStore';

const statusColors: Record<TransferRequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-blue-100 text-blue-800',
  allocated: 'bg-indigo-100 text-indigo-800',
  partial_allocated: 'bg-amber-100 text-amber-800',
  assigned: 'bg-cyan-100 text-cyan-800',
  partial_assigned: 'bg-violet-100 text-violet-800',
  picking: 'bg-orange-100 text-orange-800',
  ready_to_ship: 'bg-lime-100 text-lime-800',
  partial_ready: 'bg-amber-100 text-amber-800',
  fulfilling: 'bg-purple-100 text-purple-800',
  fulfilled: 'bg-teal-100 text-teal-800',
  completed: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const statusLabels = {
  en: {
    pending: 'Pending',
    approved: 'Approved',
    allocated: 'Allocated',
    partial_allocated: 'Partial Allocated',
    assigned: 'Assigned',
    partial_assigned: 'Partial Assigned',
    picking: 'Picking',
    ready_to_ship: 'Ready to Ship',
    partial_ready: 'Partial Ready',
    fulfilling: 'Fulfilling',
    fulfilled: 'Fulfilled',
    completed: 'Completed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  },
  vi: {
    pending: 'Chờ duyệt',
    approved: 'Đã duyệt',
    allocated: 'Đã phân bổ',
    partial_allocated: 'Phân bổ một phần',
    assigned: 'Đã chỉ định',
    partial_assigned: 'Chỉ định một phần',
    picking: 'Đang lấy hàng',
    ready_to_ship: 'Sẵn sàng giao',
    partial_ready: 'Sẵn sàng một phần',
    fulfilling: 'Đang thực hiện',
    fulfilled: 'Đã hoàn thành',    // Phase 1 Fix
    completed: 'Hoàn thành',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
  },
};

const priorityLabels = {
  en: { urgent: 'Urgent', normal: 'Normal', low: 'Low' },
  vi: { urgent: 'Khẩn cấp', normal: 'Bình thường', low: 'Thấp' },
};

export default function TransferRequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { language } = useLanguage();
  const { user } = useAuthStore();
  const [request, setRequest] = useState<TransferRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Approval/Rejection modals
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [cancellationReason, setCancellationReason] = useState('');

  const t = {
    en: {
      title: 'Transfer Request Details',
      back: 'Back to List',
      requestInfo: 'Request Information',
      requestNumber: 'Request Number',
      status: 'Status',
      priority: 'Priority',
      fromWarehouse: 'From Warehouse',
      toWarehouse: 'To Warehouse',
      requestedBy: 'Requested By',
      requestedDate: 'Requested Date',
      deliveryDate: 'Requested Delivery Date',
      approvedBy: 'Approved By',
      approvedDate: 'Approved Date',
      rejectedBy: 'Rejected By',
      rejectedDate: 'Rejected Date',
      rejectionReason: 'Rejection Reason',
      cancelledBy: 'Cancelled By',
      cancelledDate: 'Cancelled Date',
      cancellationReason: 'Cancellation Reason',
      notes: 'Notes',
      items: 'Items',
      product: 'Product',
      requested: 'Requested',
      available: 'Available (Snapshot)',
      approved: 'Approved',
      delivered: 'Delivered',
      damaged: 'Damaged',
      lost: 'Lost',
      actions: 'Actions',
      approve: 'Approve Request',
      reject: 'Reject Request',
      cancel: 'Cancel Request',
      createTrip: 'Create Trip',
      approveModal: {
        title: 'Approve Transfer Request',
        message: 'Are you sure you want to approve this transfer request?',
        notes: 'Approval Notes (Optional)',
        notesPlaceholder: 'Add notes...',
        confirm: 'Approve',
        cancel: 'Cancel',
      },
      rejectModal: {
        title: 'Reject Transfer Request',
        message: 'Please provide a reason for rejection:',
        reason: 'Rejection Reason',
        reasonPlaceholder: 'Reason for rejection (minimum 10 characters)...',
        confirm: 'Reject',
        cancel: 'Cancel',
      },
      cancelModal: {
        title: 'Cancel Transfer Request',
        message: 'Please provide a reason for cancellation:',
        reason: 'Cancellation Reason',
        reasonPlaceholder: 'Reason for cancellation (minimum 10 characters)...',
        confirm: 'Cancel Request',
        cancel: 'Back',
      },
      success: {
        approved: 'Transfer request approved successfully',
        rejected: 'Transfer request rejected',
        cancelled: 'Transfer request cancelled',
        tripCreated: 'Trip created successfully',
      },
      error: {
        load: 'Failed to load transfer request',
        approve: 'Failed to approve request',
        reject: 'Failed to reject request',
        cancel: 'Failed to cancel request',
        createTrip: 'Failed to create trip',
        reasonRequired: 'Reason is required (minimum 10 characters)',
      },
      loading: 'Loading...',
      noData: 'No data available',
      timeline: 'Timeline',
    },
    vi: {
      title: 'Chi tiết yêu cầu chuyển kho',
      back: 'Quay lại danh sách',
      requestInfo: 'Thông tin yêu cầu',
      requestNumber: 'Mã yêu cầu',
      status: 'Trạng thái',
      priority: 'Độ ưu tiên',
      fromWarehouse: 'Từ kho',
      toWarehouse: 'Đến kho',
      requestedBy: 'Người yêu cầu',
      requestedDate: 'Ngày tạo',
      deliveryDate: 'Ngày giao hàng mong muốn',
      approvedBy: 'Người duyệt',
      approvedDate: 'Ngày duyệt',
      rejectedBy: 'Người từ chối',
      rejectedDate: 'Ngày từ chối',
      rejectionReason: 'Lý do từ chối',
      cancelledBy: 'Người hủy',
      cancelledDate: 'Ngày hủy',
      cancellationReason: 'Lý do hủy',
      notes: 'Ghi chú',
      items: 'Danh sách sản phẩm',
      product: 'Sản phẩm',
      requested: 'Yêu cầu',
      available: 'Có sẵn (Snapshot)',
      approved: 'Đã duyệt',
      delivered: 'Đã giao',
      damaged: 'Hỏng',
      lost: 'Mất',
      actions: 'Thao tác',
      approve: 'Phê duyệt',
      reject: 'Từ chối',
      cancel: 'Hủy yêu cầu',
      createTrip: 'Tạo chuyến',
      approveModal: {
        title: 'Phê duyệt yêu cầu chuyển kho',
        message: 'Bạn có chắc chắn muốn phê duyệt yêu cầu này?',
        notes: 'Ghi chú phê duyệt (Tùy chọn)',
        notesPlaceholder: 'Thêm ghi chú...',
        confirm: 'Phê duyệt',
        cancel: 'Hủy',
      },
      rejectModal: {
        title: 'Từ chối yêu cầu chuyển kho',
        message: 'Vui lòng cung cấp lý do từ chối:',
        reason: 'Lý do từ chối',
        reasonPlaceholder: 'Lý do từ chối (tối thiểu 10 ký tự)...',
        confirm: 'Từ chối',
        cancel: 'Hủy',
      },
      cancelModal: {
        title: 'Hủy yêu cầu chuyển kho',
        message: 'Vui lòng cung cấp lý do hủy:',
        reason: 'Lý do hủy',
        reasonPlaceholder: 'Lý do hủy (tối thiểu 10 ký tự)...',
        confirm: 'Hủy yêu cầu',
        cancel: 'Quay lại',
      },
      success: {
        approved: 'Phê duyệt yêu cầu thành công',
        rejected: 'Đã từ chối yêu cầu',
        cancelled: 'Đã hủy yêu cầu',
        tripCreated: 'Tạo chuyến thành công',
      },
      error: {
        load: 'Không thể tải thông tin yêu cầu',
        approve: 'Không thể phê duyệt yêu cầu',
        reject: 'Không thể từ chối yêu cầu',
        cancel: 'Không thể hủy yêu cầu',
        createTrip: 'Không thể tạo chuyến',
        reasonRequired: 'Vui lòng nhập lý do (tối thiểu 10 ký tự)',
      },
      loading: 'Đang tải...',
      noData: 'Không có dữ liệu',
      timeline: 'Dòng thời gian',
    },
  };

  const text = t[language];

  useEffect(() => {
    if (params.id) {
      loadRequest();
    }
  }, [params.id]);

  const loadRequest = async () => {
    try {
      setLoading(true);
      const data = await transferRequestService.getTransferRequest(params.id as string);
      setRequest(data);
    } catch (error) {
      console.error('Failed to load transfer request:', error);
      alert(text.error.load);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!request || !request.items) return;
    
    try {
      setActionLoading(true);
      await transferRequestService.approveTransferRequest(params.id as string, {
        approval_notes: approvalNotes || undefined,
        items: request.items.map(item => ({
          product_id: item.product_id,
          requested_quantity: item.requested_quantity,
          approved_quantity: item.requested_quantity, // Default: approve full quantity
          reason: undefined
        }))
      });
      alert(text.success.approved);
      setShowApproveModal(false);
      loadRequest();
    } catch (error: any) {
      console.error('Failed to approve:', error);
      alert(error.response?.data?.error || text.error.approve);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason || rejectionReason.length < 10) {
      alert(text.error.reasonRequired);
      return;
    }

    try {
      setActionLoading(true);
      await transferRequestService.rejectTransferRequest(params.id as string, {
        reason: rejectionReason,
      });
      alert(text.success.rejected);
      setShowRejectModal(false);
      loadRequest();
    } catch (error: any) {
      console.error('Failed to reject:', error);
      alert(error.response?.data?.error || text.error.reject);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancellationReason || cancellationReason.length < 10) {
      alert(text.error.reasonRequired);
      return;
    }

    try {
      setActionLoading(true);
      await transferRequestService.cancelTransferRequest(params.id as string, {
        reason: cancellationReason,
      });
      alert(text.success.cancelled);
      setShowCancelModal(false);
      loadRequest();
    } catch (error: any) {
      console.error('Failed to cancel:', error);
      alert(error.response?.data?.error || text.error.cancel);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateTrip = async () => {
    if (!confirm('Create trip from this transfer request?')) return;

    try {
      setActionLoading(true);
      const result = await transferRequestService.createTripFromRequest(params.id as string);
      alert(`${text.success.tripCreated}: ${result.trip_code}`);
      router.push(`/dispatch/trips/${result.trip_id}`);
    } catch (error: any) {
      console.error('Failed to create trip:', error);
      alert(error.response?.data?.error || text.error.createTrip);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Check permissions
  const canApprove = user?.role === 'admin' || user?.role === 'company_admin' || user?.role === 'dispatcher';
  const canCreateTrip = user?.role === 'admin' || user?.role === 'company_admin' || user?.role === 'dispatcher';
  const canCancel = user?.role === 'admin' || user?.role === 'company_admin' || user?.role === 'warehouse_manager';

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-gray-500">{text.loading}</div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-gray-500">{text.noData}</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 mb-2"
          >
            ← {text.back}
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{text.title}</h1>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {request.status === 'pending' && canApprove && (
            <>
              <button
                onClick={() => setShowApproveModal(true)}
                disabled={actionLoading}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {text.approve}
              </button>
              <button
                onClick={() => setShowRejectModal(true)}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {text.reject}
              </button>
            </>
          )}

          {request.status === 'approved' && canCreateTrip && (
            <button
              onClick={handleCreateTrip}
              disabled={actionLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {text.createTrip}
            </button>
          )}

          {(request.status === 'pending' || request.status === 'approved') && canCancel && (
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={actionLoading}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {text.cancel}
            </button>
          )}
        </div>
      </div>

      {/* Request Info */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          {text.requestInfo}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.requestNumber}</label>
            <div className="text-lg font-medium text-gray-900 dark:text-white">
              {request.request_number}
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.status}</label>
            <div>
              <span
                className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${
                  statusColors[request.status]
                }`}
              >
                {statusLabels[language][request.status]}
              </span>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.priority}</label>
            <div className="text-gray-900 dark:text-white">
              {priorityLabels[language][request.priority]}
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.requestedDate}</label>
            <div className="text-gray-900 dark:text-white">{formatDate(request.created_at)}</div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.fromWarehouse}</label>
            <div className="text-gray-900 dark:text-white">
              {request.from_warehouse?.name || 'N/A'}
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.toWarehouse}</label>
            <div className="text-gray-900 dark:text-white">
              {request.to_warehouse?.name || 'N/A'}
            </div>
          </div>

          {request.requested_delivery_date && (
            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">{text.deliveryDate}</label>
              <div className="text-gray-900 dark:text-white">
                {formatDate(request.requested_delivery_date)}
              </div>
            </div>
          )}

          {request.approved_at && (
            <>
              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400">{text.approvedDate}</label>
                <div className="text-gray-900 dark:text-white">{formatDate(request.approved_at)}</div>
              </div>
            </>
          )}

          {request.rejected_at && (
            <>
              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400">{text.rejectedDate}</label>
                <div className="text-gray-900 dark:text-white">{formatDate(request.rejected_at)}</div>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-gray-500 dark:text-gray-400">
                  {text.rejectionReason}
                </label>
                <div className="text-red-600 dark:text-red-400">{request.rejection_reason}</div>
              </div>
            </>
          )}

          {request.cancelled_at && (
            <>
              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400">{text.cancelledDate}</label>
                <div className="text-gray-900 dark:text-white">{formatDate(request.cancelled_at)}</div>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-gray-500 dark:text-gray-400">
                  {text.cancellationReason}
                </label>
                <div className="text-gray-600 dark:text-gray-400">{request.cancellation_reason}</div>
              </div>
            </>
          )}

          {request.notes && (
            <div className="md:col-span-2">
              <label className="text-sm text-gray-500 dark:text-gray-400">{text.notes}</label>
              <div className="text-gray-900 dark:text-white">{request.notes}</div>
            </div>
          )}
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{text.items}</h2>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                  {text.product}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                  {text.requested}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                  {text.available}
                </th>
                {request.status !== 'pending' && (
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {text.approved}
                  </th>
                )}
                {request.status === 'completed' && (
                  <>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      {text.delivered}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      {text.damaged}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      {text.lost}
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {request.items?.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                    {item.product?.name || 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                    {item.requested_quantity}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                    {item.available_quantity_snapshot}
                  </td>
                  {request.status !== 'pending' && (
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {item.approved_quantity || '-'}
                    </td>
                  )}
                  {request.status === 'completed' && (
                    <>
                      <td className="px-4 py-3 text-sm text-green-600 dark:text-green-400">
                        {item.delivered_quantity || 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-orange-600 dark:text-orange-400">
                        {item.damaged_quantity || 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-red-600 dark:text-red-400">
                        {item.lost_quantity || 0}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {text.approveModal.title}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{text.approveModal.message}</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {text.approveModal.notes}
              </label>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder={text.approveModal.notesPlaceholder}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowApproveModal(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {text.approveModal.cancel}
              </button>
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
              >
                {text.approveModal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {text.rejectModal.title}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{text.rejectModal.message}</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {text.rejectModal.reason} *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder={text.rejectModal.reasonPlaceholder}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {text.rejectModal.cancel}
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
              >
                {text.rejectModal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {text.cancelModal.title}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{text.cancelModal.message}</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {text.cancelModal.reason} *
              </label>
              <textarea
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder={text.cancelModal.reasonPlaceholder}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>

                        <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {text.cancelModal.cancel}
              </button>
              <button
                onClick={handleCancel}
                disabled={actionLoading}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg disabled:opacity-50"
              >
                {text.cancelModal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

