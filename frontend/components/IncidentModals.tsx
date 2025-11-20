'use client'

import { useState } from 'react'

interface AcknowledgeModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
  users: any[]
}

export function AcknowledgeModal({ show, onClose, onSubmit, users }: AcknowledgeModalProps) {
  const [assignedTo, setAssignedTo] = useState('')
  const [estimatedDelay, setEstimatedDelay] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await onSubmit({
        assigned_to: assignedTo || undefined,
        estimated_delay_minutes: estimatedDelay ? parseInt(estimatedDelay) : undefined,
        notes: notes || undefined,
      })
      onClose()
      setAssignedTo('')
      setEstimatedDelay('')
      setNotes('')
    } catch (error) {
      alert('Không thể xác nhận sự cố')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Xác nhận tiếp nhận sự cố</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Gán cho (tùy chọn)
            </label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="">-- Chọn người xử lý --</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Delay ước tính (phút)
            </label>
            <input
              type="number"
              value={estimatedDelay}
              onChange={(e) => setEstimatedDelay(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ghi chú
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Đã liên hệ tài xế, đang điều xe cứu hộ..."
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface DispatchModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
}

export function DispatchModal({ show, onClose, onSubmit }: DispatchModalProps) {
  const [resourceType, setResourceType] = useState('')
  const [resourceName, setResourceName] = useState('')
  const [provider, setProvider] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resourceType) {
      alert('Vui lòng chọn loại tài nguyên')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        resource_type: resourceType,
        resource_name: resourceName || undefined,
        provider: provider || undefined,
        contact_phone: contactPhone || undefined,
        estimated_cost: estimatedCost ? parseFloat(estimatedCost) : undefined,
        notes: notes || undefined,
      })
      onClose()
      setResourceType('')
      setResourceName('')
      setProvider('')
      setContactPhone('')
      setEstimatedCost('')
      setNotes('')
    } catch (error) {
      alert('Không thể điều phối tài nguyên')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Điều phối tài nguyên</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Loại tài nguyên *
            </label>
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="">-- Chọn loại --</option>
              <option value="tow_truck">🚛 Xe cứu hộ</option>
              <option value="replacement_vehicle">🚐 Xe thay thế</option>
              <option value="mechanic">🔧 Thợ sửa xe</option>
              <option value="medical">🏥 Y tế</option>
              <option value="police">👮 Công an</option>
              <option value="other">📦 Khác</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Tên/Biển số
            </label>
            <input
              type="text"
              value={resourceName}
              onChange={(e) => setResourceName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Xe cứu hộ ABC"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Nhà cung cấp
            </label>
            <input
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Công ty XYZ"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Số điện thoại
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="0901234567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Chi phí ước tính (VND)
            </label>
            <input
              type="number"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="500000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ghi chú
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="ETA 30 phút"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Điều phối'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface CommentModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
}

export function CommentModal({ show, onClose, onSubmit }: CommentModalProps) {
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!description.trim()) {
      alert('Vui lòng nhập ghi chú')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        action_type: 'comment',
        description: description.trim(),
      })
      onClose()
      setDescription('')
    } catch (error) {
      alert('Không thể thêm ghi chú')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Thêm ghi chú</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Nhập ghi chú về tiến độ xử lý..."
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Export all modals
export { AcknowledgeModal as default }
