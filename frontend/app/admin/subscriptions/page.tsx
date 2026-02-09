'use client'

import { useState, useEffect } from 'react'
import { getCompanySubscriptions, suspendSubscription, reactivateSubscription, type CompanySubscription } from '@/lib/api'
import { Loader2, Ban, CheckCircle, AlertCircle, Calendar, TrendingUp } from 'lucide-react'
import Link from 'next/link'

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<CompanySubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    loadSubscriptions()
  }, [filterStatus])

  const loadSubscriptions = async () => {
    try {
      setLoading(true)
      const params: any = {}
      if (filterStatus !== 'all') params.status = filterStatus
      
      const data = await getCompanySubscriptions(params)
      setSubscriptions(data)
    } catch (error) {
      console.error('Failed to load subscriptions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSuspend = async (id: string) => {
    if (!confirm('Bạn có chắc muốn suspend subscription này?')) return

    try {
      await suspendSubscription(id)
      loadSubscriptions()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to suspend')
    }
  }

  const handleReactivate = async (id: string) => {
    try {
      await reactivateSubscription(id)
      loadSubscriptions()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to reactivate')
    }
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      trial: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      active: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      past_due: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      cancelled: 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400',
      suspended: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || ''}`}>
        {status.toUpperCase()}
      </span>
    )
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency || 'VND'
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-black dark:text-white">Company Subscriptions</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Quản lý subscriptions của tất cả companies
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Status:
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
          >
            <option value="all">All</option>
            <option value="trial">Trial</option>
            <option value="active">Active</option>
            <option value="past_due">Past Due</option>
            <option value="cancelled">Cancelled</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-white/10">
            <thead className="bg-gray-50 dark:bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Company
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Plan
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Billing
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Period
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-white/10">
              {subscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-black dark:text-white">
                      Company ID: {sub.company_id.substring(0, 8)}...
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-black dark:text-white">
                      {sub.plan?.name || 'N/A'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {formatPrice(sub.price, sub.currency)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 text-xs rounded">
                      {sub.billing_cycle}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(sub.start_date)} - {formatDate(sub.end_date)}</span>
                    </div>
                    {sub.trial_end_date && (
                      <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                        Trial ends: {formatDate(sub.trial_end_date)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(sub.status)}
                    {!sub.auto_renew && (
                      <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                        No auto-renew
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      <Link
                        href={`/admin/subscriptions/${sub.company_id}/usage`}
                        className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-900/50 flex items-center gap-1 text-sm"
                      >
                        <TrendingUp className="w-4 h-4" />
                        Usage
                      </Link>
                      {sub.status === 'suspended' ? (
                        <button
                          onClick={() => handleReactivate(sub.id)}
                          className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 rounded hover:bg-green-200 dark:hover:bg-green-900/50 flex items-center gap-1 text-sm"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Reactivate
                        </button>
                      ) : sub.status === 'active' || sub.status === 'trial' ? (
                        <button
                          onClick={() => handleSuspend(sub.id)}
                          className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/50 flex items-center gap-1 text-sm"
                        >
                          <Ban className="w-4 h-4" />
                          Suspend
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {subscriptions.length === 0 && (
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Không có subscription nào</p>
        </div>
      )}
    </div>
  )
}
