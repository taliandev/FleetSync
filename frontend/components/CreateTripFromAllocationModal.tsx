'use client';

import { useState, useEffect } from 'react';
import { TransferRequestAllocation, CreateTripFromAllocationRequest } from '@/types/transfer-request';
import { useLanguage } from '@/contexts/LanguageContext';
import axios from 'axios';

interface Props {
  allocation: TransferRequestAllocation;
  requestId: string;
  onSuccess: () => void;
  onClose: () => void;
}

interface Vehicle {
  id: string;
  license_plate: string;
  vehicle_type: string;
}

interface Driver {
  id: string;
  full_name: string;
  phone: string;
}

export function CreateTripFromAllocationModal({ allocation, requestId, onSuccess, onClose }: Props) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    scheduled_pickup: '',
    scheduled_delivery: '',
    notes: '',
  });

  const t = {
    en: {
      title: 'Create Trip from Allocation',
      subtitle: 'Assign vehicle and driver for this allocation',
      warehouse: 'Source Warehouse',
      product: 'Product',
      quantity: 'Quantity',
      vehicle: 'Vehicle',
      selectVehicle: 'Select vehicle...',
      driver: 'Driver',
      selectDriver: 'Select driver...',
      scheduledPickup: 'Scheduled Pickup',
      scheduledDelivery: 'Scheduled Delivery',
      notes: 'Notes (Optional)',
      notesPlaceholder: 'Add notes about this trip...',
      cancel: 'Cancel',
      createTrip: 'Create Trip',
      loading: 'Loading...',
      error: {
        loadData: 'Failed to load vehicles and drivers',
        createTrip: 'Failed to create trip',
        required: 'Please fill in all required fields',
      },
      success: 'Trip created successfully!',
    },
    vi: {
      title: 'Tạo chuyến từ phân bổ',
      subtitle: 'Chỉ định xe và tài xế cho phân bổ này',
      warehouse: 'Kho nguồn',
      product: 'Sản phẩm',
      quantity: 'Số lượng',
      vehicle: 'Xe',
      selectVehicle: 'Chọn xe...',
      driver: 'Tài xế',
      selectDriver: 'Chọn tài xế...',
      scheduledPickup: 'Thời gian lấy hàng',
      scheduledDelivery: 'Thời gian giao hàng',
      notes: 'Ghi chú (Tùy chọn)',
      notesPlaceholder: 'Thêm ghi chú về chuyến này...',
      cancel: 'Hủy',
      createTrip: 'Tạo chuyến',
      loading: 'Đang tải...',
      error: {
        loadData: 'Không thể tải danh sách xe và tài xế',
        createTrip: 'Không thể tạo chuyến',
        required: 'Vui lòng điền đầy đủ thông tin bắt buộc',
      },
      success: 'Tạo chuyến thành công!',
    },
  };

  const text = t[language];

  useEffect(() => {
    loadVehiclesAndDrivers();
    
    // Set default pickup time (now + 1 hour)
    const now = new Date();
    const pickup = new Date(now.getTime() + 60 * 60 * 1000);
    const delivery = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    setFormData(prev => ({
      ...prev,
      scheduled_pickup: pickup.toISOString().slice(0, 16),
      scheduled_delivery: delivery.toISOString().slice(0, 16),
    }));
  }, []);

  const loadVehiclesAndDrivers = async () => {
    try {
      setLoadingData(true);
      const [vehiclesRes, driversRes] = await Promise.all([
        axios.get<Vehicle[]>(`${process.env.NEXT_PUBLIC_API_URL}/api/vehicles`, { withCredentials: true }),
        axios.get<Driver[]>(`${process.env.NEXT_PUBLIC_API_URL}/api/drivers`, { withCredentials: true }),
      ]);
      
      setVehicles(Array.isArray(vehiclesRes.data) ? vehiclesRes.data : []);
      setDrivers(Array.isArray(driversRes.data) ? driversRes.data : []);
    } catch (error) {
      console.error('Failed to load data:', error);
      alert(text.error.loadData);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.vehicle_id || !formData.driver_id) {
      alert(text.error.required);
      return;
    }

    setLoading(true);
    try {
      const requestData: CreateTripFromAllocationRequest = {
        allocation_id: allocation.id,
        vehicle_id: formData.vehicle_id,
        driver_id: formData.driver_id,
        scheduled_pickup: formData.scheduled_pickup || undefined,
        scheduled_delivery: formData.scheduled_delivery || undefined,
        notes: formData.notes || undefined,
      };

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/transfer-requests/allocations/${allocation.id}/create-trip`,
        requestData,
        { withCredentials: true }
      );

      alert(text.success);
      onSuccess();
    } catch (error: any) {
      console.error('Failed to create trip:', error);
      alert(error.response?.data?.error || text.error.createTrip);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {text.title}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {text.subtitle}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Allocation Info */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">
                  {text.warehouse}
                </div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {allocation.warehouse_name}
                </div>
              </div>
              <div>
                <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">
                  {text.product}
                </div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {allocation.product_name}
                </div>
              </div>
              <div>
                <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">
                  {text.quantity}
                </div>
                <div className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                  {allocation.allocated_quantity}
                </div>
              </div>
            </div>
          </div>

          {loadingData ? (
            <div className="flex items-center justify-center py-8">
              <svg className="animate-spin h-8 w-8 text-blue-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span className="ml-3 text-gray-600 dark:text-gray-400">{text.loading}</span>
            </div>
          ) : (
            <>
              {/* Vehicle Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {text.vehicle} *
                </label>
                <select
                  value={formData.vehicle_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, vehicle_id: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">{text.selectVehicle}</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.license_plate} - {vehicle.vehicle_type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Driver Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {text.driver} *
                </label>
                <select
                  value={formData.driver_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, driver_id: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">{text.selectDriver}</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.full_name} - {driver.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Schedule */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {text.scheduledPickup}
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_pickup}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_pickup: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {text.scheduledDelivery}
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_delivery}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_delivery: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {text.notes}
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder={text.notesPlaceholder}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                />
              </div>
            </>
          )}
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
            disabled={loading || loadingData}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {loading && (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            {text.createTrip}
          </button>
        </div>
      </div>
    </div>
  );
}
