'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { TransferRequest } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';

export default function CompanyTransferRequestsPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const t = {
    en: {
      title: 'Transfer Requests Management',
      subtitle: 'Review and approve warehouse transfer requests',
      filters: 'Filters',
      status: 'Status',
      priority: 'Priority',
      all: 'All',
      pending: 'Pending',
      pendingAssignment: 'Pending Assignment',
      approved: 'Approved',
      allocated: 'Allocated',
      fulfilling: 'Fulfilling',  // Phase 1 Fix: renamed from inTransit
      fulfilled: 'Fulfilled',    // Phase 1 Fix
      completed: 'Completed',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
      urgent: 'Urgent',
      normal: 'Normal',
      low: 'Low',
      requestNumber: 'Request #',
      from: 'From',
      to: 'To',
      items: 'Items',
      requestedBy: 'Requested By',
      date: 'Date',
      actions: 'Actions',
      view: 'View Details',
      noRequests: 'No transfer requests found',
      loading: 'Loading...',
      needsAssignment: 'Needs Source Assignment',
    },
    vi: {
      title: 'Quản lý yêu cầu chuyển kho',
      subtitle: 'Xem xét và phê duyệt yêu cầu chuyển kho',
      filters: 'Bộ lọc',
      status: 'Trạng thái',
      priority: 'Độ ưu tiên',
      all: 'Tất cả',
      pending: 'Chờ duyệt',
      pendingAssignment: 'Chờ chỉ định nguồn',
      approved: 'Đã duyệt',
      allocated: 'Đã phân bổ',
      fulfilling: 'Đang thực hiện',  // Phase 1 Fix: renamed from inTransit
      fulfilled: 'Đã hoàn thành',    // Phase 1 Fix
      completed: 'Hoàn thành',
      rejected: 'Từ chối',
      cancelled: 'Đã hủy',
      urgent: 'Khẩn cấp',
      normal: 'Bình thường',
      low: 'Thấp',
      requestNumber: 'Mã YC',
      from: 'Từ kho',
      to: 'Đến kho',
      items: 'Sản phẩm',
      requestedBy: 'Người yêu cầu',
      date: 'Ngày',
      actions: 'Thao tác',
      view: 'Xem chi tiết',
      noRequests: 'Không có yêu cầu chuyển kho',
      loading: 'Đang tải...',
      needsAssignment: 'Cần chỉ định kho nguồn',
    },
  };

  const text = t[language];

  useEffect(() => {
    loadRequests();
  }, [statusFilter, priorityFilter]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;

      const response = await transferRequestService.getTransferRequests(params);
      
      // Handle both array and object response
      const data = Array.isArray(response) ? response : ((response as any)?.data || []);
      setRequests(data);
    } catch (error) {
      console.error('Failed to load requests:', error);
      setRequests([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; label: string }> = {
      pending: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-800 dark:text-yellow-200', label: text.pending },
      approved: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-800 dark:text-green-200', label: text.approved },
      allocated: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-800 dark:text-indigo-200', label: text.allocated || 'Allocated' },
      fulfilling: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-800 dark:text-blue-200', label: text.fulfilling || 'Fulfilling' },  // Phase 1 Fix
      fulfilled: { bg: 'bg-teal-100 dark:bg-teal-900/30', text: 'text-teal-800 dark:text-teal-200', label: text.fulfilled || 'Fulfilled' },     // Phase 1 Fix
      completed: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-800 dark:text-gray-200', label: text.completed },
      rejected: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-800 dark:text-red-200', label: text.rejected },
      cancelled: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-400', label: text.cancelled },
    };

    const badge = badges[status] || badges.pending;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const badges: Record<string, { bg: string; text: string; label: string }> = {
      urgent: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-800 dark:text-red-200', label: text.urgent },
      normal: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-800 dark:text-blue-200', label: text.normal },
      low: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-400', label: text.low },
    };

    const badge = badges[priority] || badges.normal;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{text.title}</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">{text.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{text.filters}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Status Filter */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">{text.status}</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">{text.all}</option>
              <option value="pending">{text.pending}</option>
              <option value="approved">{text.approved}</option>
              <option value="allocated">{text.allocated}</option>
              <option value="fulfilling">{text.fulfilling}</option>
              <option value="fulfilled">{text.fulfilled}</option>
              <option value="completed">{text.completed}</option>
              <option value="rejected">{text.rejected}</option>
              <option value="cancelled">{text.cancelled}</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">{text.priority}</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">{text.all}</option>
              <option value="urgent">{text.urgent}</option>
              <option value="normal">{text.normal}</option>
              <option value="low">{text.low}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-500">{text.loading}</div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 text-gray-500">{text.noRequests}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.requestNumber}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.from}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.to}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.items}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.priority}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.status}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.date}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    {text.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    onClick={() => router.push(`/company/transfer-requests/${request.id}`)}
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                      {request.request_number}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {request.from_warehouse ? (
                        request.from_warehouse.name
                      ) : (
                        <span className="text-orange-600 dark:text-orange-400 font-medium">
                          {text.needsAssignment}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {request.to_warehouse?.name || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {request.items?.length || 0} {text.items.toLowerCase()}
                    </td>
                    <td className="px-4 py-3 text-sm">{getPriorityBadge(request.priority)}</td>
                    <td className="px-4 py-3 text-sm">{getStatusBadge(request.status)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(request.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/company/transfer-requests/${request.id}`);
                        }}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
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
