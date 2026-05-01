'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { QuarantineItem, QuarantineStatus } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';

const statusColors: Record<QuarantineStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  pending_investigation: 'bg-orange-100 text-orange-800',
  approved: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

const statusLabels = {
  en: {
    pending: 'Pending',
    pending_investigation: 'Under Investigation',
    approved: 'Approved',
    resolved: 'Resolved',
    rejected: 'Rejected',
  },
  vi: {
    pending: 'Chờ xử lý',
    pending_investigation: 'Đang điều tra',
    approved: 'Đã duyệt',
    resolved: 'Đã giải quyết',
    rejected: 'Từ chối',
  },
};

export default function QuarantinePage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [items, setItems] = useState<QuarantineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [stats, setStats] = useState<any>(null);

  const t = {
    en: {
      title: 'Quarantine Management',
      subtitle: 'Manage damaged and lost items',
      filters: 'Filters',
      status: 'Status',
      allStatuses: 'All Statuses',
      stats: 'Statistics',
      totalItems: 'Total Items',
      totalQuantity: 'Total Quantity',
      pendingInvestigation: 'Pending Investigation',
      product: 'Product',
      quantity: 'Quantity',
      reason: 'Reason',
      trip: 'Trip',
      createdDate: 'Created',
      actions: 'Actions',
      view: 'View',
      noItems: 'No quarantine items found',
      loading: 'Loading...',
      error: 'Failed to load quarantine items',
    },
    vi: {
      title: 'Quản lý Quarantine',
      subtitle: 'Quản lý hàng hỏng và mất',
      filters: 'Bộ lọc',
      status: 'Trạng thái',
      allStatuses: 'Tất cả trạng thái',
      stats: 'Thống kê',
      totalItems: 'Tổng số mục',
      totalQuantity: 'Tổng số lượng',
      pendingInvestigation: 'Chờ điều tra',
      product: 'Sản phẩm',
      quantity: 'Số lượng',
      reason: 'Lý do',
      trip: 'Chuyến',
      createdDate: 'Ngày tạo',
      actions: 'Thao tác',
      view: 'Xem',
      noItems: 'Không có mục quarantine',
      loading: 'Đang tải...',
      error: 'Không thể tải danh sách quarantine',
    },
  };

  const text = t[language];

  useEffect(() => {
    loadItems();
    loadStats();
  }, [filterStatus]);

  const loadItems = async () => {
    try {
      setLoading(true);
      const data = await transferRequestService.getQuarantineItems({
        status: filterStatus || undefined,
      });
      setItems(data);
    } catch (error) {
      console.error('Failed to load quarantine items:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await transferRequestService.getQuarantineStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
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

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="text-sm text-gray-500 dark:text-gray-400">{text.totalItems}</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {stats.total_items}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="text-sm text-gray-500 dark:text-gray-400">{text.totalQuantity}</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {stats.total_quantity}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {text.pendingInvestigation}
            </div>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {stats.pending_investigation_count}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="text-sm text-gray-500 dark:text-gray-400">{statusLabels[language].resolved}</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {stats.resolved_count}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="">{text.allStatuses}</option>
          <option value="pending">{statusLabels[language].pending}</option>
          <option value="pending_investigation">{statusLabels[language].pending_investigation}</option>
          <option value="approved">{statusLabels[language].approved}</option>
          <option value="resolved">{statusLabels[language].resolved}</option>
          <option value="rejected">{statusLabels[language].rejected}</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">{text.loading}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-gray-500">{text.noItems}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.product}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.quantity}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.reason}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.status}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.trip}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.createdDate}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {text.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    onClick={() => router.push(`/warehouse/quarantine/${item.id}`)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.product?.name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {item.quantity}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white max-w-xs truncate">
                        {item.reason}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          statusColors[item.status]
                        }`}
                      >
                        {statusLabels[language][item.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {item.trip?.trip_code || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/warehouse/quarantine/${item.id}`);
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
