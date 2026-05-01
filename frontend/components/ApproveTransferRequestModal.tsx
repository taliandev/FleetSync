'use client';

import { useState } from 'react';
import { TransferRequest, ApproveTransferRequestDTO } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  request: TransferRequest;
  onApprove: (data: ApproveTransferRequestDTO) => Promise<void>;
  onClose: () => void;
}

export function ApproveTransferRequestModal({ request, onApprove, onClose }: Props) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [autoAllocate, setAutoAllocate] = useState(true); // ⭐ Phase 1.5: Default true
  
  // Track approved quantities for each item
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>(
    request.items?.reduce((acc, item) => ({
      ...acc,
      [item.product_id]: item.requested_quantity
    }), {}) || {}
  );

  const t = {
    en: {
      title: 'Approve Transfer Request',
      subtitle: 'Review and approve the requested items',
      requestNumber: 'Request Number',
      items: 'Items to Approve',
      product: 'Product',
      requested: 'Requested',
      approved: 'Approved',
      autoAllocate: 'Auto-allocate inventory',
      autoAllocateDesc: 'System will automatically find warehouses with available stock and allocate inventory',
      approvalNotes: 'Approval Notes (Optional)',
      notesPlaceholder: 'Add notes about this approval...',
      cancel: 'Cancel',
      approve: 'Approve & Allocate',
      approveOnly: 'Approve Only',
      warning: 'Warning',
      partialWarning: 'You are approving less than requested. Please provide a reason in notes.',
    },
    vi: {
      title: 'Phê duyệt yêu cầu chuyển kho',
      subtitle: 'Xem xét và phê duyệt các sản phẩm được yêu cầu',
      requestNumber: 'Mã yêu cầu',
      items: 'Sản phẩm cần duyệt',
      product: 'Sản phẩm',
      requested: 'Yêu cầu',
      approved: 'Phê duyệt',
      autoAllocate: 'Tự động phân bổ tồn kho',
      autoAllocateDesc: 'Hệ thống sẽ tự động tìm kho có hàng và phân bổ tồn kho',
      approvalNotes: 'Ghi chú phê duyệt (Tùy chọn)',
      notesPlaceholder: 'Thêm ghi chú về phê duyệt này...',
      cancel: 'Hủy',
      approve: 'Phê duyệt & Phân bổ',
      approveOnly: 'Chỉ phê duyệt',
      warning: 'Cảnh báo',
      partialWarning: 'Bạn đang phê duyệt ít hơn số lượng yêu cầu. Vui lòng cung cấp lý do trong ghi chú.',
    },
  };

  const text = t[language];

  const handleQuantityChange = (productId: string, value: number) => {
    setItemQuantities(prev => ({
      ...prev,
      [productId]: value
    }));
  };

  const hasPartialApproval = request.items?.some(
    item => itemQuantities[item.product_id] < item.requested_quantity
  );

  const handleSubmit = async () => {
    if (hasPartialApproval && !approvalNotes.trim()) {
      alert(text.partialWarning);
      return;
    }

    setLoading(true);
    try {
      const data: ApproveTransferRequestDTO = {
        approval_notes: approvalNotes || undefined, // Fixed: use approval_notes
        auto_allocate: autoAllocate, // ⭐ Phase 1.5
        items: request.items?.map(item => ({
          product_id: item.product_id,
          requested_quantity: item.requested_quantity,
          approved_quantity: itemQuantities[item.product_id],
          reason: itemQuantities[item.product_id] < item.requested_quantity 
            ? approvalNotes 
            : undefined
        })) || []
      };

      await onApprove(data);
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to approve request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {text.title}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {text.subtitle}
          </p>
          <div className="mt-2 text-sm">
            <span className="text-gray-500 dark:text-gray-400">{text.requestNumber}: </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {request.request_number}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Items Table */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
              {text.items}
            </h3>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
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
                      {text.approved}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {request.items?.map((item) => (
                    <tr key={item.product_id}>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.product?.name || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {item.requested_quantity}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          max={item.requested_quantity}
                          value={itemQuantities[item.product_id] || 0}
                          onChange={(e) => handleQuantityChange(item.product_id, Number(e.target.value))}
                          className="w-24 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Partial Approval Warning */}
          {hasPartialApproval && (
            <div className="bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-400 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-orange-700 dark:text-orange-300">
                    {text.warning}: {text.partialWarning}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Auto-Allocate Checkbox */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <label className="flex items-start cursor-pointer">
              <input
                type="checkbox"
                checked={autoAllocate}
                onChange={(e) => setAutoAllocate(e.target.checked)}
                className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div className="ml-3">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {text.autoAllocate}
                </span>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  {text.autoAllocateDesc}
                </p>
              </div>
            </label>
          </div>

          {/* Approval Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {text.approvalNotes}
            </label>
            <textarea
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              placeholder={text.notesPlaceholder}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 px-6 py-4 flex justify-end gap-3 border-t border-gray-200 dark:border-gray-600">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            {text.cancel}
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {loading && (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            {autoAllocate ? text.approve : text.approveOnly}
          </button>
        </div>
      </div>
    </div>
  );
}
