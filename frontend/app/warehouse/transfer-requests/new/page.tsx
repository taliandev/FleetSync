'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { transferRequestService } from '@/services/transferRequestService';
import { CreateTransferRequestDTO, Product } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';

interface RequestItem {
  product_id: string;
  product?: Product;
  requested_quantity: number;
  unit?: string;
  notes?: string;
}

export default function NewTransferRequestPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    to_warehouse_id: '', // ⭐ Add destination warehouse
    requested_delivery_date: '',
    priority: 'normal' as 'urgent' | 'normal' | 'low',
    notes: '',
  });

  const [items, setItems] = useState<RequestItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);

  const isWarehouseRole = user?.role === 'warehouse_manager';

  const t = {
    en: {
      title: 'Create Transfer Request',
      subtitle: isWarehouseRole 
        ? 'Request goods for your warehouse (Admin will assign source)'
        : 'Request goods transfer between warehouses',
      deliveryDate: 'Requested Delivery Date',
      priority: 'Priority',
      urgent: 'Urgent',
      normal: 'Normal',
      low: 'Low',
      notes: 'Notes',
      notesPlaceholder: 'Why do you need these items? Any special requirements?',
      items: 'Items Needed',
      addItem: 'Add Item',
      product: 'Product',
      selectProduct: 'Select product',
      quantity: 'Quantity',
      actions: 'Actions',
      remove: 'Remove',
      noItems: 'No items added yet',
      cancel: 'Cancel',
      submit: 'Create Request',
      submitting: 'Creating...',
      success: 'Transfer request created successfully',
      error: 'Failed to create transfer request',
      infoBox: '💡 You only need to specify WHAT you need. Admin will decide WHERE to get it from.',
      validation: {
        noItems: 'Please add at least one item',
        selectProduct: 'Please select a product',
        quantityMin: 'Quantity must be at least 1',
      },
    },
    vi: {
      title: 'Tạo yêu cầu chuyển kho',
      subtitle: isWarehouseRole
        ? 'Yêu cầu hàng hóa cho kho của bạn (Admin sẽ chỉ định kho nguồn)'
        : 'Yêu cầu chuyển hàng giữa các kho',
      deliveryDate: 'Ngày giao hàng mong muốn',
      priority: 'Độ ưu tiên',
      urgent: 'Khẩn cấp',
      normal: 'Bình thường',
      low: 'Thấp',
      notes: 'Ghi chú',
      notesPlaceholder: 'Tại sao bạn cần những mặt hàng này? Yêu cầu đặc biệt?',
      items: 'Danh sách sản phẩm cần',
      addItem: 'Thêm sản phẩm',
      product: 'Sản phẩm',
      selectProduct: 'Chọn sản phẩm',
      quantity: 'Số lượng',
      actions: 'Thao tác',
      remove: 'Xóa',
      noItems: 'Chưa có sản phẩm nào',
      cancel: 'Hủy',
      submit: 'Tạo yêu cầu',
      submitting: 'Đang tạo...',
      success: 'Tạo yêu cầu chuyển kho thành công',
      error: 'Không thể tạo yêu cầu chuyển kho',
      infoBox: '💡 Bạn chỉ cần chỉ định HÀNG GÌ bạn cần. Admin sẽ quyết định LẤY TỪ ĐÂU.',
      validation: {
        noItems: 'Vui lòng thêm ít nhất một sản phẩm',
        selectProduct: 'Vui lòng chọn sản phẩm',
        quantityMin: 'Số lượng phải ít nhất là 1',
      },
    },
  };

  const text = t[language];

  useEffect(() => {
    loadProducts();
    loadWarehouses();
    autoFillDestinationWarehouse();
  }, []);

  const autoFillDestinationWarehouse = () => {
    // Auto-fill destination warehouse = current user's warehouse
    // For warehouse_manager, use the first warehouse from warehouse_ids array
    if (user?.warehouse_ids && user.warehouse_ids.length > 0) {
      setFormData(prev => ({
        ...prev,
        to_warehouse_id: user.warehouse_ids![0] // Use first warehouse (non-null assertion since we checked length)
      }));
    }
  };

  const loadProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const loadWarehouses = async () => {
    try {
      const response = await api.get('/warehouses');
      setWarehouses(response.data);
    } catch (error) {
      console.error('Failed to load warehouses:', error);
    }
  };

  const handleAddItem = () => {
    if (!selectedProduct) {
      alert(text.validation.selectProduct);
      return;
    }

    if (quantity < 1) {
      alert(text.validation.quantityMin);
      return;
    }

    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return;

    setItems([
      ...items,
      {
        product_id: selectedProduct,
        product,
        requested_quantity: quantity,
        unit: product.unit, // Add unit from product
      },
    ]);

    setSelectedProduct('');
    setQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.to_warehouse_id) {
      alert(language === 'vi' ? 'Vui lòng chọn kho đích' : 'Please select destination warehouse');
      return;
    }

    if (items.length === 0) {
      alert(text.validation.noItems);
      return;
    }

    try {
      setLoading(true);

      const dto: CreateTransferRequestDTO = {
        to_warehouse_id: formData.to_warehouse_id, // ⭐ Add destination warehouse
        requested_delivery_date: formData.requested_delivery_date || undefined,
        priority: formData.priority,
        notes: formData.notes || undefined,
        items: items.map((item) => ({
          product_id: item.product_id,
          requested_quantity: item.requested_quantity,
          unit: item.unit || item.product?.unit || 'pcs', // Include unit
          notes: item.notes,
        })),
      };

      console.log('Creating transfer request with DTO:', dto);
      await transferRequestService.createTransferRequest(dto);
      alert(text.success);
      router.push('/warehouse/transfer-requests');
    } catch (error: any) {
      console.error('Failed to create transfer request:', error);
      console.error('Error response:', error.response?.data);
      alert(error.response?.data?.error || error.response?.data?.details || text.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{text.title}</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">{text.subtitle}</p>
      </div>

      {/* Info Box for Warehouse Staff */}
      {isWarehouseRole && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-blue-800 dark:text-blue-200 text-sm">{text.infoBox}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Request Details */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Destination Warehouse */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {language === 'vi' ? 'Kho đích (Kho của bạn) *' : 'Destination Warehouse (Your Warehouse) *'}
              </label>
              <select
                value={formData.to_warehouse_id}
                onChange={(e) =>
                  setFormData({ ...formData, to_warehouse_id: e.target.value })
                }
                required
                disabled={isWarehouseRole} // Warehouse Manager cannot change (auto-filled)
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">{language === 'vi' ? '-- Chọn kho đích --' : '-- Select destination warehouse --'}</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name} - {wh.address}
                  </option>
                ))}
              </select>
              {isWarehouseRole && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {language === 'vi' 
                    ? '💡 Tự động điền kho của bạn. Admin sẽ chọn kho nguồn sau khi duyệt.'
                    : '💡 Auto-filled with your warehouse. Admin will assign source after approval.'}
                </p>
              )}
            </div>

            {/* Delivery Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {text.deliveryDate}
              </label>
              <input
                type="date"
                value={formData.requested_delivery_date}
                onChange={(e) =>
                  setFormData({ ...formData, requested_delivery_date: e.target.value })
                }
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {text.priority}
              </label>
              <select
                value={formData.priority}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    priority: e.target.value as 'urgent' | 'normal' | 'low',
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="urgent">{text.urgent}</option>
                <option value="normal">{text.normal}</option>
                <option value="low">{text.low}</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {text.notes}
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder={text.notesPlaceholder}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Items Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {text.items}
          </h2>

          {/* Add Item Form */}
          <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="flex flex-col gap-4">
              {/* Product Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {text.product}
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">{text.selectProduct}</option>
                  {products
                    .filter((p) => !items.find((item) => item.product_id === p.id))
                    .map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Quantity and Add Button Row */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {text.quantity}
                  </label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Allow empty string for user to clear and type new number
                      if (value === '') {
                        setQuantity(0);
                      } else {
                        const num = parseInt(value);
                        setQuantity(isNaN(num) ? 1 : Math.max(1, num));
                      }
                    }}
                    onBlur={(e) => {
                      // On blur, ensure minimum value is 1
                      if (quantity < 1) {
                        setQuantity(1);
                      }
                    }}
                    min="1"
                    placeholder="Nhập số lượng..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="w-full sm:w-auto px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap"
                  >
                    {text.addItem}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Items List */}
          {items.length === 0 ? (
            <div className="text-center py-8 text-gray-500">{text.noItems}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-300">
                      {text.product}
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-300">
                      {text.quantity}
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-300">
                      {text.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {items.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.product?.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {item.requested_quantity}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          {text.remove}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-end">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {text.cancel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? text.submitting : text.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
