'use client';

import { useState, useEffect } from 'react';
import { TransferRequestAllocation, GetAllocationsResponse } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';
import { CreateTripFromAllocationModal } from './CreateTripFromAllocationModal';
import axios from 'axios';

interface Props {
  requestId: string;
  onTripCreated?: () => void;
}

export function AllocationsPanel({ requestId, onTripCreated }: Props) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [allocations, setAllocations] = useState<TransferRequestAllocation[]>([]);
  const [summary, setSummary] = useState<{ total_allocations: number; pending_trips: number; created_trips: number } | null>(null);
  const [selectedAllocation, setSelectedAllocation] = useState<TransferRequestAllocation | null>(null);
  const [showCreateTripModal, setShowCreateTripModal] = useState(false);

  const t = {
    en: {
      title: 'Inventory Allocations',
      subtitle: 'Warehouses assigned to fulfill this request',
      warehouse: 'Warehouse',
      product: 'Product',
      quantity: 'Quantity',
      status: 'Status',
      trip: 'Trip',
      actions: 'Actions',
      createTrip: 'Create Trip',
      viewTrip: 'View Trip',
      progress: 'Progress',
      tripsCreated: 'trips created',
      loading: 'Loading allocations...',
      noAllocations: 'No allocations found',
      error: 'Failed to load allocations',
      statusLabels: {
        pending: 'Pending Trip',
        trip_created: 'Trip Created',
        allocated: 'Allocated',
        picked: 'Picked',
        loaded: 'Loaded',
        departed: 'Departed',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
      },
    },
    vi: {
      title: 'Phân bổ tồn kho',
      subtitle: 'Các kho được chỉ định để thực hiện yêu cầu này',
      warehouse: 'Kho',
      product: 'Sản phẩm',
      quantity: 'Số lượng',
      status: 'Trạng thái',
      trip: 'Chuyến',
      actions: 'Thao tác',
      createTrip: 'Tạo chuyến',
      viewTrip: 'Xem chuyến',
      progress: 'Tiến độ',
      tripsCreated: 'chuyến đã tạo',
      loading: 'Đang tải phân bổ...',
      noAllocations: 'Không có phân bổ nào',
      error: 'Không thể tải phân bổ',
      statusLabels: {
        pending: 'Chờ tạo chuyến',
        trip_created: 'Đã tạo chuyến',
        allocated: 'Đã phân bổ',
        picked: 'Đã lấy hàng',
        loaded: 'Đã bốc hàng',
        departed: 'Đã khởi hành',
        delivered: 'Đã giao',
        cancelled: 'Đã hủy',
      },
    },
  };

  const text = t[language];

  useEffect(() => {
    loadAllocations();
  }, [requestId]);

  const loadAllocations = async () => {
    try {
      setLoading(true);
      const response = await axios.get<GetAllocationsResponse>(
        `${process.env.NEXT_PUBLIC_API_URL}/api/transfer-requests/${requestId}/allocations-v2`,
        { withCredentials: true }
      );
      setAllocations(response.data.allocations);
      setSummary(response.data.summary);
    } catch (error) {
      console.error('Failed to load allocations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTrip = (allocation: TransferRequestAllocation) => {
    setSelectedAllocation(allocation);
    setShowCreateTripModal(true);
  };

  const handleTripCreated = () => {
    setShowCreateTripModal(false);
    setSelectedAllocation(null);
    loadAllocations();
    onTripCreated?.();
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
      trip_created: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
      allocated: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
      picked: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200',
      loaded: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200',
      departed: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200',
      delivered: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-200',
      cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    };
    return colors[status] || colors.pending;
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-8">
          <svg className="animate-spin h-8 w-8 text-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="ml-3 text-gray-600 dark:text-gray-400">{text.loading}</span>
        </div>
      </div>
    );
  }

  if (allocations.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <p className="text-center text-gray-500 dark:text-gray-400 py-8">
          {text.noAllocations}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {text.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {text.subtitle}
              </p>
            </div>
            {summary && (
              <div className="text-right">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {text.progress}
                </div>
                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                  {summary.created_trips}/{summary.total_allocations} {text.tripsCreated}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Allocations List */}
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {allocations.map((allocation) => (
            <div key={allocation.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Warehouse */}
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {text.warehouse}
                    </div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {allocation.warehouse_name}
                    </div>
                    {allocation.warehouse_address && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {allocation.warehouse_address}
                      </div>
                    )}
                  </div>

                  {/* Product */}
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {text.product}
                    </div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {allocation.product_name}
                    </div>
                    {allocation.product_sku && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        SKU: {allocation.product_sku}
                      </div>
                    )}
                  </div>

                  {/* Quantity */}
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {text.quantity}
                    </div>
                    <div className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                      {allocation.allocated_quantity}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {text.status}
                    </div>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(allocation.status)}`}>
                      {text.statusLabels[allocation.status as keyof typeof text.statusLabels] || allocation.status}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="ml-4">
                  {allocation.status === 'pending' ? (
                    <button
                      onClick={() => handleCreateTrip(allocation)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      {text.createTrip}
                    </button>
                  ) : allocation.trip_id ? (
                    <button
                      onClick={() => window.location.href = `/dispatch/trips/${allocation.trip_id}`}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      {text.viewTrip}
                    </button>
                  ) : (
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {text.statusLabels[allocation.status as keyof typeof text.statusLabels]}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Trip Modal */}
      {showCreateTripModal && selectedAllocation && (
        <CreateTripFromAllocationModal
          allocation={selectedAllocation}
          requestId={requestId}
          onSuccess={handleTripCreated}
          onClose={() => {
            setShowCreateTripModal(false);
            setSelectedAllocation(null);
          }}
        />
      )}
    </>
  );
}
