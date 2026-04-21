'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getTrip, getTripCargo, getTripLoadSummary, addTripCargo, removeTripCargo, type TripCargo, type LoadSummary, type CargoItem } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import TripCargoSelector from '@/components/TripCargoSelector'

export default function TripCargoPage() {
  const params = useParams()
  const router = useRouter()
  const tripId = params.id as string
  const { toasts, removeToast, success, error } = useToast()

  const [trip, setTrip] = useState<any>(null)
  const [cargo, setCargo] = useState<TripCargo[]>([])
  const [loadSummary, setLoadSummary] = useState<LoadSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newCargoItems, setNewCargoItems] = useState<CargoItem[]>([])

  useEffect(() => {
    loadData()
  }, [tripId])

  const loadData = async () => {
    try {
      setLoading(true)
      const [tripData, cargoData] = await Promise.all([
        getTrip(tripId),
        getTripCargo(tripId)
      ])
      setTrip(tripData)
      setCargo(cargoData)
      
      if (cargoData.length > 0) {
        const summary = await getTripLoadSummary(tripId)
        setLoadSummary(summary)
      }
    } catch (err) {
      error('Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }

  const handleAddCargo = async () => {
    if (newCargoItems.length === 0) {
      error('Vui lòng chọn hàng hóa')
      return
    }

    try {
      await addTripCargo(tripId, newCargoItems)
      success('Thêm hàng hóa thành công')
      setShowAddModal(false)
      setNewCargoItems([])
      loadData()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể thêm hàng hóa')
    }
  }

  const handleRemoveCargo = async (cargoId: string) => {
    if (!confirm('Bạn có chắc muốn xóa hàng hóa này?')) return

    try {
      await removeTripCargo(tripId, cargoId)
      success('Xóa hàng hóa thành công')
      loadData()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể xóa hàng hóa')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'loaded': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'in_transit': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'cancelled': return 'bg-red-500/10 text-red-400 border-red-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'planned': return 'Đã lên kế hoạch'
      case 'loaded': return 'Đã xếp hàng'
      case 'in_transit': return 'Đang vận chuyển'
      case 'delivered': return 'Đã giao'
      case 'cancelled': return 'Đã hủy'
      default: return status
    }
  }

  const canModifyCargo = trip?.status === 'pending' || trip?.status === 'assigned'

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-400">Đang tải...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
          <button onClick={() => router.push('/dispatch/trips')} className="hover:text-white">
            Chuyến đi
          </button>
          <span>/</span>
          <button onClick={() => router.push(`/dispatch/trips/${tripId}`)} className="hover:text-white">
            {trip?.trip_code}
          </button>
          <span>/</span>
          <span className="text-white">Hàng hóa</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">
              Hàng hóa - {trip?.trip_code}
            </h1>
            <p className="text-gray-400">
              {trip?.origin_warehouse?.name} → {trip?.destination_warehouse?.name}
            </p>
          </div>
          {canModifyCargo && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              + Thêm hàng hóa
            </button>
          )}
        </div>
      </div>

      {/* Load Summary */}
      {loadSummary && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Tổng quan tải trọng</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-400">Tổng mặt hàng</p>
              <p className="text-2xl font-bold text-white">{loadSummary.total_items}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Tổng trọng lượng</p>
              <p className="text-2xl font-bold text-white">
                {loadSummary.total_weight_kg?.toFixed(0) || loadSummary.total_weight?.toFixed(0) || 0} kg
              </p>
              <p className="text-xs text-gray-500">({((loadSummary.total_weight_kg || loadSummary.total_weight || 0) / 1000).toFixed(2)} tấn)</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Tải trọng xe</p>
              <p className="text-2xl font-bold text-white">
                {loadSummary.vehicle_capacity_tons || loadSummary.vehicle_capacity || 0} tấn
              </p>
              <p className="text-xs text-gray-500">({((loadSummary.vehicle_capacity_tons || loadSummary.vehicle_capacity || 0) * 1000).toFixed(0)} kg)</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Tỷ lệ tải</p>
              <p className={`text-2xl font-bold ${
                loadSummary.load_percentage > 100 ? 'text-red-400' :
                loadSummary.load_percentage > 80 ? 'text-yellow-400' : 'text-green-400'
              }`}>
                {loadSummary.load_percentage.toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${
                  loadSummary.load_percentage > 100 ? 'bg-red-500' :
                  loadSummary.load_percentage > 80 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(loadSummary.load_percentage, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Cargo List */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">Danh sách hàng hóa</h2>
        </div>
        
        {cargo.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <p className="text-lg mb-2">Chưa có hàng hóa</p>
            <p className="text-sm text-gray-500">Nhấn "Thêm hàng hóa" để bắt đầu</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-700">
            {cargo.map((item) => (
              <div key={item.id} className="p-4 hover:bg-gray-700/30 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-medium text-white">
                        {item.product?.name || 'Unknown Product'}
                      </h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(item.status)}`}>
                        {getStatusLabel(item.status)}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400">Mã sản phẩm</p>
                        <p className="text-white font-medium">{item.product?.code}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Số lượng</p>
                        <p className="text-white font-medium">{item.quantity} {item.unit}</p>
                      </div>
                      {item.weight && (
                        <div>
                          <p className="text-gray-400">Trọng lượng</p>
                          <p className="text-white font-medium">{item.weight.toFixed(1)} kg</p>
                        </div>
                      )}
                      {item.product?.category && (
                        <div>
                          <p className="text-gray-400">Danh mục</p>
                          <p className="text-white font-medium">{item.product.category}</p>
                        </div>
                      )}
                    </div>

                    {item.notes && (
                      <p className="text-sm text-gray-400 mt-2">Ghi chú: {item.notes}</p>
                    )}

                    {item.loaded_at && (
                      <p className="text-xs text-gray-500 mt-2">
                        Đã xếp hàng: {new Date(item.loaded_at).toLocaleString('vi-VN')}
                      </p>
                    )}
                    {item.delivered_at && (
                      <p className="text-xs text-gray-500 mt-1">
                        Đã giao: {new Date(item.delivered_at).toLocaleString('vi-VN')}
                      </p>
                    )}
                  </div>

                  {canModifyCargo && (
                    <button
                      onClick={() => handleRemoveCargo(item.id)}
                      className="ml-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                      title="Xóa hàng hóa"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Cargo Modal */}
      {showAddModal && trip?.origin_warehouse_id && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-gray-700">
            <div className="p-6 border-b border-gray-700 sticky top-0 bg-gray-800">
              <h2 className="text-xl font-bold text-white">Thêm hàng hóa vào chuyến</h2>
            </div>
            
            <div className="p-6">
              <TripCargoSelector
                warehouseId={trip.origin_warehouse_id}
                vehicleCapacity={trip.vehicle?.payload_capacity}
                onCargoChange={setNewCargoItems}
              />
            </div>

            <div className="p-6 border-t border-gray-700 flex gap-3">
              <button
                onClick={() => {
                  setShowAddModal(false)
                  setNewCargoItems([])
                }}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleAddCargo}
                disabled={newCargoItems.length === 0}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Thêm {newCargoItems.length > 0 && `(${newCargoItems.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
