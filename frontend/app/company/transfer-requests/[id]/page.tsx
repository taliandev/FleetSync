'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { TransferRequest, ApproveTransferRequestDTO } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';
import { ApproveTransferRequestModal } from '@/components/ApproveTransferRequestModal';
import { AllocationsPanel } from '@/components/AllocationsPanel';

export default function CompanyTransferRequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { language } = useLanguage();
  const [request, setRequest] = useState<TransferRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApproveModal, setShowApproveModal] = useState(false);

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
      notes: 'Notes',
      items: 'Items',
      product: 'Product',
      requested: 'Requested',
      actions: 'Actions',
      approve: 'Approve Request',
      reject: 'Reject Request',
      loading: 'Loading...',
      noData: 'No data available',
      notAssigned: 'Not Assigned Yet',
      needsAssignment: 'Dispatcher will assign source warehouse after approval',
      // Status labels
      pending: 'Pending',
      approved: 'Approved',
      allocated: 'Allocated',
      partial_allocated: 'Partial Allocated',
      assigned: 'Assigned',
      partial_assigned: 'Partial Assigned',
      fulfilling: 'Fulfilling',
      fulfilled: 'Fulfilled',
      completed: 'Completed',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
      // Priority
      urgent: 'Urgent',
      normal: 'Normal',
      low: 'Low',
      // Warnings
      partialAllocationWarning: 'Insufficient inventory',
      partialAllocationDesc: 'Only {rate}% of requested quantity could be allocated. You can wait for restock or create trips with available quantity.',
      multiTripInfo: 'Multi-warehouse allocation',
      multiTripDesc: 'This request requires {count} trips from different warehouses.',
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
      requestedDate: 'Ngày yêu cầu',
      deliveryDate: 'Ngày giao hàng mong muốn',
      notes: 'Ghi chú',
      items: 'Danh sách sản phẩm',
      product: 'Sản phẩm',
      requested: 'Yêu cầu',
      actions: 'Thao tác',
      approve: 'Phê duyệt',
      reject: 'Từ chối',
      loading: 'Đang tải...',
      noData: 'Không có dữ liệu',
      notAssigned: 'Chưa chỉ định',
      needsAssignment: 'Điều phối viên sẽ chỉ định kho nguồn sau khi phê duyệt',
      // Status labels
      pending: 'Chờ duyệt',
      approved: 'Đã duyệt',
      allocated: 'Đã phân bổ',
      partial_allocated: 'Phân bổ một phần',
      assigned: 'Đã chỉ định',
      partial_assigned: 'Chỉ định một phần',
      fulfilling: 'Đang thực hiện',
      fulfilled: 'Đã hoàn thành',
      completed: 'Hoàn thành',
      rejected: 'Từ chối',
      cancelled: 'Đã hủy',
      // Priority
      urgent: 'Khẩn cấp',
      normal: 'Bình thường',
      low: 'Thấp',
      // Warnings
      partialAllocationWarning: 'Thiếu hàng',
      partialAllocationDesc: 'Chỉ phân bổ được {rate}% số lượng yêu cầu. Bạn có thể chờ nhập thêm hàng hoặc tạo chuyến với số lượng hiện có.',
      multiTripInfo: 'Phân bổ nhiều kho',
      multiTripDesc: 'Yêu cầu này cần {count} chuyến từ các kho khác nhau.',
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
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (data: ApproveTransferRequestDTO) => {
    try {
      await transferRequestService.approveTransferRequest(params.id as string, data);
      await loadRequest();
      setShowApproveModal(false);
    } catch (error) {
      throw error;
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
      approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
      allocated: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200',
      partial_allocated: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200',
      assigned: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-200',
      partial_assigned: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
      fulfilling: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200',
      fulfilled: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-200',
      completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
      cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    };
    return colors[status] || colors.pending;
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
      normal: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
      low: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    };
    return colors[priority] || colors.normal;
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
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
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
          {request.status === 'pending' && (
            <button
              onClick={() => setShowApproveModal(true)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
            >
              {text.approve}
            </button>
          )}
        </div>
      </div>

      {/* Partial Allocation Warning */}
      {request.status === 'partial_allocated' && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-orange-800 dark:text-orange-200">
                {text.partialAllocationWarning}
              </h3>
              <p className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                {text.partialAllocationDesc.replace('{rate}', '50')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Request Info */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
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
              <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${getStatusColor(request.status)}`}>
                {text[request.status as keyof typeof text] || request.status}
              </span>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.priority}</label>
            <div>
              <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${getPriorityColor(request.priority)}`}>
                {text[request.priority as keyof typeof text] || request.priority}
              </span>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.requestedDate}</label>
            <div className="text-gray-900 dark:text-white">{formatDate(request.created_at)}</div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.fromWarehouse}</label>
            <div className="text-gray-900 dark:text-white">
              {request.from_warehouse?.name || (
                <span className="text-orange-600 dark:text-orange-400">{text.notAssigned}</span>
              )}
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">{text.toWarehouse}</label>
            <div className="text-gray-900 dark:text-white">
              {request.to_warehouse?.name || 'N/A'}
            </div>
          </div>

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Allocations Panel - Show for allocated/partial_allocated/partial_assigned/fulfilling */}
      {['allocated', 'partial_allocated', 'partial_assigned', 'fulfilling'].includes(request.status) && (
        <AllocationsPanel 
          requestId={request.id} 
          onTripCreated={loadRequest}
        />
      )}

      {/* Approve Modal */}
      {showApproveModal && (
        <ApproveTransferRequestModal
          request={request}
          onApprove={handleApprove}
          onClose={() => setShowApproveModal(false)}
        />
      )}
    </div>
  );
}
