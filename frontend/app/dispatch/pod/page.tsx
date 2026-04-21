'use client';

import { useState, useEffect } from 'react';
import { podService } from '@/services/podService';
import { ProofOfDelivery } from '@/types/pod';
import { PODListTable, PODDetailModal } from '@/components/manager/pod';
import { FileText, RefreshCw, Filter } from 'lucide-react';

export default function PODManagementPage() {
  const [pods, setPods] = useState<ProofOfDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPOD, setSelectedPOD] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'all' | 'completed' | 'in_transit' | 'pending'>('all');

  useEffect(() => {
    loadPODs();
  }, [page]);

  const loadPODs = async () => {
    try {
      setLoading(true);
      const data = await podService.listPODs(page, 20);
      setPods(data || []);
    } catch (error) {
      console.error('Failed to load PODs:', error);
      setPods([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredPods = pods.filter(pod => {
    if (filter === 'all') return true;
    if (filter === 'completed') return !!pod.delivery_timestamp;
    if (filter === 'in_transit') return !!pod.loading_timestamp && !pod.delivery_timestamp;
    if (filter === 'pending') return !pod.loading_timestamp;
    return true;
  });

  const stats = {
    total: pods.length,
    completed: pods.filter(p => p.delivery_timestamp).length,
    in_transit: pods.filter(p => p.loading_timestamp && !p.delivery_timestamp).length,
    pending: pods.filter(p => !p.loading_timestamp).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            Chứng từ giao hàng (POD)
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Quản lý và theo dõi chứng từ giao hàng của tất cả các chuyến
          </p>
        </div>
        <button
          onClick={loadPODs}
          disabled={loading}
          className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span className="text-black dark:text-white font-medium">Làm mới</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button
          onClick={() => setFilter('all')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filter === 'all'
              ? 'border-blue-500 ring-2 ring-blue-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Tổng số</p>
              <p className="text-3xl font-bold text-black dark:text-white mt-1">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilter('completed')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filter === 'completed'
              ? 'border-green-500 ring-2 ring-green-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Hoàn thành</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">{stats.completed}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilter('in_transit')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filter === 'in_transit'
              ? 'border-yellow-500 ring-2 ring-yellow-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Đang vận chuyển</p>
              <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">{stats.in_transit}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </button>

        <button
          onClick={() => setFilter('pending')}
          className={`bg-white dark:bg-zinc-900 border rounded-xl p-6 transition-all ${
            filter === 'pending'
              ? 'border-gray-500 ring-2 ring-gray-500/20'
              : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Chờ xử lý</p>
              <p className="text-3xl font-bold text-gray-600 dark:text-gray-400 mt-1">{stats.pending}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </button>
      </div>

      {/* Filter Info */}
      {filter !== 'all' && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm text-blue-900 dark:text-blue-300">
              Đang lọc: <span className="font-semibold">
                {filter === 'completed' && 'Hoàn thành'}
                {filter === 'in_transit' && 'Đang vận chuyển'}
                {filter === 'pending' && 'Chờ xử lý'}
              </span>
            </span>
          </div>
          <button
            onClick={() => setFilter('all')}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}

      {/* POD List */}
      <PODListTable
        pods={filteredPods}
        loading={loading}
        onViewDetails={(podId) => setSelectedPOD(podId)}
        onRefresh={loadPODs}
      />

      {/* Detail Modal */}
      {selectedPOD && (
        <PODDetailModal
          podId={selectedPOD}
          onClose={() => setSelectedPOD(null)}
        />
      )}
    </div>
  );
}
