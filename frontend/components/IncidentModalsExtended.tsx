'use client'

import { useState } from 'react'

interface LogCommModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
  users: any[]
}

export function LogCommModal({ show, onClose, onSubmit, users }: LogCommModalProps) {
  const [commType, setCommType] = useState('call')
  const [direction, setDirection] = useState('outbound')
  const [toUserId, setToUserId] = useState('')
  const [toExternal, setToExternal] = useState('')
  const [message, setMessage] = useState('')
  const [duration, setDuration] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) {
      alert('Vui lòng nhập nội dung')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        communication_type: commType,
        direction,
        to_user_id: toUserId || undefined,
        to_external: toExternal || undefined,
        message: message.trim(),
        duration_seconds: duration ? parseInt(duration) : undefined,
      })
      onClose()
      setCommType('call')
      setDirection('outbound')
      setToUserId('')
      setToExternal('')
      setMessage('')
      setDuration('')
    } catch (error) {
      alert('Không thể ghi nhận liên lạc')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Ghi nhận liên lạc</h3>
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Loại liên lạc
            </label>
            <select
              value={commType}
              onChange={(e) => setCommType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="call">📞 Cuộc gọi</option>
              <option value="sms">💬 SMS</option>
              <option value="email">📧 Email</option>
              <option value="chat">💭 Chat</option>
              <option value="internal_note">📝 Ghi chú nội bộ</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Hướng
            </label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="outbound">↗️ Gọi đi</option>
              <option value="inbound">↙️ Gọi đến</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Người nhận (User)
            </label>
            <select
              value={toUserId}
              onChange={(e) => setToUserId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="">-- Chọn user --</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Hoặc số điện thoại/email bên ngoài
            </label>
            <input
              type="text"
              value={toExternal}
              onChange={(e) => setToExternal(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="0901234567 hoặc email@example.com"
            />
          </div>

          {commType === 'call' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Thời lượng (giây)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
                placeholder="120"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Nội dung *
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Đã gọi tài xế xác nhận tình hình..."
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
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface EscalateModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
  users: any[]
}

export function EscalateModal({ show, onClose, onSubmit, users }: EscalateModalProps) {
  const [escalatedTo, setEscalatedTo] = useState('')
  const [level, setLevel] = useState('1')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!escalatedTo || !reason.trim()) {
      alert('Vui lòng điền đầy đủ thông tin')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        escalated_to: escalatedTo,
        escalation_level: parseInt(level),
        reason: reason.trim(),
      })
      onClose()
      setEscalatedTo('')
      setLevel('1')
      setReason('')
    } catch (error) {
      alert('Không thể leo thang sự cố')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Leo thang sự cố</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Leo thang đến *
            </label>
            <select
              value={escalatedTo}
              onChange={(e) => setEscalatedTo(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="">-- Chọn người --</option>
              {users.filter(u => u.role === 'admin' || u.role === 'manager').map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name} ({user.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Cấp độ leo thang
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
            >
              <option value="1">Level 1 - Manager</option>
              <option value="2">Level 2 - Senior Manager</option>
              <option value="3">Level 3 - Director/Admin</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Lý do leo thang *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Sự cố nghiêm trọng, cần quyết định cấp cao..."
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
              className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Leo thang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface ResolveModalProps {
  show: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
}

export function ResolveModal({ show, onClose, onSubmit }: ResolveModalProps) {
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [actualDelay, setActualDelay] = useState('')
  const [costImpact, setCostImpact] = useState('')
  const [customerNotified, setCustomerNotified] = useState(false)
  const [insuranceClaimed, setInsuranceClaimed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!show) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolutionNotes.trim()) {
      alert('Vui lòng nhập ghi chú giải quyết')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        resolution_notes: resolutionNotes.trim(),
        actual_delay_minutes: actualDelay ? parseInt(actualDelay) : undefined,
        cost_impact: costImpact ? parseFloat(costImpact) : undefined,
        customer_notified: customerNotified,
        insurance_claimed: insuranceClaimed,
      })
      onClose()
      setResolutionNotes('')
      setActualDelay('')
      setCostImpact('')
      setCustomerNotified(false)
      setInsuranceClaimed(false)
    } catch (error) {
      alert('Không thể giải quyết sự cố')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-black dark:text-white mb-4">Giải quyết sự cố</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Ghi chú giải quyết *
            </label>
            <textarea
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              rows={4}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="Đã thay lốp, xe tiếp tục hành trình..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Delay thực tế (phút)
            </label>
            <input
              type="number"
              value={actualDelay}
              onChange={(e) => setActualDelay(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="120"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Chi phí phát sinh (VND)
            </label>
            <input
              type="number"
              value={costImpact}
              onChange={(e) => setCostImpact(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white"
              placeholder="500000"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="customerNotified"
              checked={customerNotified}
              onChange={(e) => setCustomerNotified(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300"
            />
            <label htmlFor="customerNotified" className="text-sm text-gray-700 dark:text-gray-300">
              Đã thông báo khách hàng
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="insuranceClaimed"
              checked={insuranceClaimed}
              onChange={(e) => setInsuranceClaimed(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300"
            />
            <label htmlFor="insuranceClaimed" className="text-sm text-gray-700 dark:text-gray-300">
              Đã báo bảo hiểm
            </label>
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
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Giải quyết'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
