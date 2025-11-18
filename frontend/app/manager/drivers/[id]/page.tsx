'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getDriver, updateDriver, deleteDriver } from '@/lib/api'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'

export default function DriverDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toasts, removeToast, success, error } = useToast()
  const driverId = params.id as string
  const [driver, setDriver] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadDriver()
  }, [driverId])

  const loadDriver = async () => {
    try {
      const data = await getDriver(driverId)
      setDriver(data)
    } catch (err) {
      error('Không thể tải thông tin tài xế')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    const statusLabels: Record<string, string> = {
      available: 'sẵn sàng',
      assigned: 'đã phân công',
      on_leave: 'nghỉ phép',
      inactive: 'không hoạt động',
    }

    if (!confirm(`Bạn có chắc muốn chuyển tài xế sang trạng thái ${statusLabels[newStatus]}?`)) {
      return
    }

    setUpdating(true)
    try {
      await updateDriver(driverId, { status: newStatus })
      success(`Đã cập nhật trạng thái tài xế`)
      loadDriver()
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể cập nhật trạng thái')
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Bạn có chắc muốn xóa tài xế ${driver.full_name}? Hành động này không thể hoàn tác!`)) {
      return
    }

    setDeleting(true)
    try {
      await deleteDriver(driverId)
      success('Đã xóa tài xế thành công')
      setTimeout(() => router.push('/manager/drivers'), 1500)
    } catch (err: any) {
      error(err.response?.data?.error || 'Không thể xóa tài xế')
      setDeleting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      available: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      assigned: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      on_leave: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      inactive: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    }
    const labels: Record<string, string> = {
      available: 'Sẵn sàng',
      assigned: 'Đã phân công',
      on_leave: 'Nghỉ phép',
      inactive: 'Không hoạt động',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${colors[status] || ''}`}>
        {labels[status] || status}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!driver) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto text-gray-400 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-white dark:text-gray-300">Không tìm thấy tài xế</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => router.back()}
              className="text-white dark:text-gray-300 hover:text-gray-200 dark:hover:text-white mb-2 flex items-center gap-2 transition-colors group"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Quay lại
            </button>
            <h1 className="text-3xl font-bold text-white dark:text-white">{driver.full_name}</h1>
            <p className="text-gray-300 dark:text-gray-400 mt-1">{driver.phone}</p>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge(driver.status)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Driver Info */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Thông tin tài xế
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Họ và tên</p>
                    <p className="text-lg font-semibold text-black dark:text-white">{driver.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Số điện thoại</p>
                    <p className="font-medium text-black dark:text-white">{driver.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Số bằng lái</p>
                    <p className="font-medium text-black dark:text-white">{driver.license_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Hạng bằng lái</p>
                    <p className="font-medium text-black dark:text-white">{driver.license_type}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Trạng thái</p>
                    <div>{getStatusBadge(driver.status)}</div>
                  </div>
                  {driver.date_of_birth && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Ngày sinh</p>
                      <p className="font-medium text-black dark:text-white">
                        {new Date(driver.date_of_birth).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Ngày vào làm</p>
                    <p className="font-medium text-black dark:text-white">
                      {new Date(driver.hire_date).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  {driver.emergency_contact && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">SĐT khẩn cấp</p>
                      <p className="font-medium text-black dark:text-white">{driver.emergency_contact}</p>
                    </div>
                  )}
                </div>
              </div>
              {driver.address && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</p>
                  <p className="font-medium text-black dark:text-white">{driver.address}</p>
                </div>
              )}
            </div>

            {/* Assigned Vehicle */}
            {driver.vehicle_id && (
              <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-semibold text-black dark:text-white mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0a1 1 0 001 1h4a1 1 0 001-1m-6 0h6" />
                  </svg>
                  Xe được phân công
                </h2>
                <div 
                  className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-black/50 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-black/70 transition-colors"
                  onClick={() => router.push(`/manager/vehicles/${driver.vehicle_id}`)}
                >
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0a1 1 0 001 1h4a1 1 0 001-1m-6 0h6" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-black dark:text-white">{driver.license_plate}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{driver.vehicle_type}</p>
                  </div>
                  <div>
                    <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded-full text-xs font-semibold capitalize">
                      {driver.vehicle_role}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Thao tác</h2>
              <div className="space-y-3">
                <button
                  onClick={() => router.push(`/manager/drivers/${driverId}/edit`)}
                  className="w-full px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Chỉnh sửa thông tin
                </button>
                
                <div className="border-t border-gray-200 dark:border-white/10 my-4"></div>

                {driver.status !== 'available' && (
                  <button
                    onClick={() => handleStatusChange('available')}
                    disabled={updating}
                    className="w-full px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Đánh dấu sẵn sàng
                  </button>
                )}

                {driver.status !== 'on_leave' && (
                  <button
                    onClick={() => handleStatusChange('on_leave')}
                    disabled={updating}
                    className="w-full px-4 py-3 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Nghỉ phép
                  </button>
                )}

                {driver.status !== 'inactive' && (
                  <button
                    onClick={() => handleStatusChange('inactive')}
                    disabled={updating}
                    className="w-full px-4 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728" />
                    </svg>
                    Ngừng hoạt động
                  </button>
                )}

                <div className="border-t border-gray-200 dark:border-white/10 my-4"></div>

                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="w-full px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deleting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Đang xóa...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Xóa tài xế
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-black dark:text-white mb-4">Thống kê</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Tổng chuyến</span>
                  <span className="text-lg font-bold text-black dark:text-white">0</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Km đã đi</span>
                  <span className="text-lg font-bold text-black dark:text-white">0</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Thời gian làm việc</span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {driver.hire_date ? Math.floor((new Date().getTime() - new Date(driver.hire_date).getTime()) / (1000 * 60 * 60 * 24 * 30)) : 0} tháng
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
