'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { TransferRequest, TransferRequestStatus } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';

const statusColors: Record<TransferRequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-blue-100 text-blue-800',
  allocated: 'bg-indigo-100 text-indigo-800',
  partial_allocated: 'bg-orange-100 text-orange-800',  // Phase 1.5
  assigned: 'bg-cyan-100 text-cyan-800',
  partial_assigned: 'bg-amber-100 text-amber-800',     // Phase 1.5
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
    partial_allocated: 'Partial Allocated',  // Phase 1.5
    assigned: 'Assigned',
    partial_assigned: 'Partial Assigned',    // Phase 1.5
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
    partial_allocated: 'Phân bổ một phần',  // Phase 1.5
    assigned: 'Đã chỉ định',
    partial_assigned: 'Chỉ định một phần',  // Phase 1.5
    picking: 'Đang lấy hàng',
    ready_to_ship: 'Sẵn sàng giao',
    partial_ready: 'Sẵn sàng một phần',
    fulfilling: 'Đang thực hiện',
    fulfilled: 'Đã hoàn thành',
    completed: 'Hoàn thành',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
  },
};

const priorityColors = {
  urgent: 'bg-red-100 text-red-800',
  normal: 'bg-blue-100 text-blue-800',
  low: 'bg-gray-100 text-gray-800',
};

const priorityLabels = {
  en: { urgent: 'Urgent', normal: 'Normal', low: 'Low' },
  vi: { urgent: 'Khẩn cấp', normal: 'Bình thường', low: 'Thấp' },
};

export default function TransferRequestsPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');

  const t = {
    en: {
      title: 'Transfer Requests',
      subtitle: 'Manage warehouse-to-warehouse transfer requests',
      createNew: 'Create New Request',
      filters: 'Filters',
      status: 'Status',
      priority: 'Priority',
      allStatuses: 'All Statuses',
      allPriorities: 'All Priorities',
      requestNumber: 'Request #',
      from: 'From',
      to: 'To',
      items: 'Items',
      requestedDate: 'Requested',
      actions: 'Actions',
      view: 'View',
      noRequests: 'No transfer requests found',
      loading: 'Loading...',
      error: 'Failed to load transfer requests',
    },
    vi: {
      title: 'Yêu cầu chuyển kho',
      subtitle: 'Quản lý yêu cầu chuyển hàng giữa các kho',
      createNew: 'Tạo yêu cầu mới',
      filters: 'Bộ lọc',
      status: 'Trạng thái',
      priority: 'Độ ưu tiên',
      allStatuses: 'Tất cả trạng thái',
      allPriorities: 'Tất cả mức độ',
      requestNumber: 'Mã yêu cầu',
      from: 'Từ kho',
      to: 'Đến kho',
      items: 'Sản phẩm',
      requestedDate: 'Ngày tạo',
      actions: 'Thao tác',
      view: 'Xem',
      noRequests: 'Không có yêu cầu chuyển kho',
      loading: 'Đang tải...',
      error: 'Không thể tải danh sách yêu cầu',
    },
  };

  const text = t[language];

  useEffect(() => {
    loadRequests();
  }, [filterStatus, filterPriority]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await transferRequestService.getTransferRequests({
        status: filterStatus || undefined,
        priority: filterPriority || undefined,
      });
      
      // Handle both array and object response
      const data = Array.isArray(response) ? response : ((response as any)?.data || []);
      setRequests(data);
    } catch (error) {
      console.error('Failed to load transfer requests:', error);
      setRequests([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{text.title}</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">{text.subtitle}</p>
      </div>

      {/* Actions & Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex gap-4">
          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            <option value="">{text.allStatuses}</option>
            <option value="pending">{statusLabels[language].pending}</option>
            <option value="approved">{statusLabels[language].approved}</option>
            <option value="allocated">{statusLabels[language].allocated}</option>
            <option value="partial_allocated">{statusLabels[language].partial_allocated}</option>
            <option value="assigned">{statusLabels[language].assigned}</option>
            <option value="partial_assigned">{statusLabels[language].partial_assigned}</option>
            <option value="picking">{statusLabels[language].picking}</option>
            <option value="ready_to_ship">{statusLabels[language].ready_to_ship}</option>
            <option value="partial_ready">{statusLabels[language].partial_ready}</option>
            <option value="fulfilling">{statusLabels[language].fulfilling}</option>
            <option value="fulfilled">{statusLabels[language].fulfilled}</option>
            <option value="completed">{statusLabels[language].completed}</option>
            <option value="rejected">{statusLabels[language].rejected}</option>
            <option value="cancelled">{statusLabels[language].cancelled}</option>
          </select>

          {/* Priority Filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            <option value="">{text.allPriorities}</option>
            <option value="urgent">{priorityLabels[language].urgent}</option>
            <option value="normal">{priorityLabels[language].normal}</option>
            <option value="low">{priorityLabels[language].low}</option>
          </select>
        </div>

        <button
          onClick={() => router.push('/warehouse/transfer-requests/new')}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          {text.createNew}
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">{text.loading}</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-gray-500">{text.noRequests}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.requestNumber}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.from} → {text.to}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.status}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.priority}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.items}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.requestedDate}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    onClick={() => router.push(`/warehouse/transfer-requests/${request.id}`)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {request.request_number}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        <div>{request.from_warehouse?.name || 'N/A'}</div>
                        <div className="text-gray-500 dark:text-gray-400">↓</div>
                        <div>{request.to_warehouse?.name || 'N/A'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          statusColors[request.status]
                        }`}
                      >
                        {statusLabels[language][request.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          priorityColors[request.priority]
                        }`}
                      >
                        {priorityLabels[language][request.priority]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {request.items?.length || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(request.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/warehouse/transfer-requests/${request.id}`);
                        }}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        {text.view}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
