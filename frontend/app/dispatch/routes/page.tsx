'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getRoutes } from '@/lib/api';
import { 
  Navigation, 
  Plus, 
  Search, 
  RefreshCw,
  MapPin,
  Clock,
  Zap,
  Eye,
  Settings
} from 'lucide-react';

interface Route {
  id: string;
  route_code: string;
  name: string;
  origin_warehouse_id: string;
  destination_warehouse_id: string;
  origin_warehouse?: { name: string };
  destination_warehouse?: { name: string };
  distance?: number;
  estimated_time?: number;
  status: string;
  route_type: string;
  created_at: string;
}

export default function RoutesPage() {
  const router = useRouter();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadRoutes();
  }, []);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      const data = await getRoutes();
      setRoutes(data);
    } catch (error) {
      console.error('Failed to load routes:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRoutes = routes.filter(route => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      route.route_code.toLowerCase().includes(query) ||
      route.name.toLowerCase().includes(query) ||
      route.origin_warehouse?.name.toLowerCase().includes(query) ||
      route.destination_warehouse?.name.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
              <Navigation className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            Quản lý tuyến đường
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Tạo và tối ưu hóa tuyến đường vận chuyển
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadRoutes}
            disabled={loading}
            className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="text-black dark:text-white font-medium">Làm mới</span>
          </button>
          <button
            onClick={() => router.push('/dispatch/routes/create')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Tạo tuyến mới
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm theo mã tuyến, tên, điểm đi/đến..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Routes List */}
      {loading ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải...</p>
        </div>
      ) : filteredRoutes.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-12 text-center">
          <Navigation className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-black dark:text-white mb-2">
            {searchQuery ? 'Không tìm thấy tuyến đường' : 'Chưa có tuyến đường'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {searchQuery ? 'Thử tìm kiếm với từ khóa khác' : 'Tạo tuyến đường mới để bắt đầu'}
          </p>
          {!searchQuery && (
            <button
              onClick={() => router.push('/dispatch/routes/create')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tạo tuyến mới
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredRoutes.map((route) => (
            <div
              key={route.id}
              className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4 md:p-6 hover:border-indigo-500 dark:hover:border-indigo-400 hover:shadow-lg transition-all group"
            >
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="flex-1">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex items-center justify-center">
                      <Navigation className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-black dark:text-white">
                        {route.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Mã: {route.route_code}
                      </p>
                    </div>
                  </div>

                  {/* Route Info */}
                  <div className="flex items-center gap-6 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium text-black dark:text-white">
                        {route.origin_warehouse?.name || 'Điểm đi'}
                      </span>
                    </div>
                    <div className="flex-1 border-t-2 border-dashed border-gray-300 dark:border-gray-700"></div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm font-medium text-black dark:text-white">
                        {route.destination_warehouse?.name || 'Điểm đến'}
                      </span>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="flex items-center gap-6">
                    {route.distance && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <MapPin className="w-4 h-4" />
                        <span>{route.distance} km</span>
                      </div>
                    )}
                    {route.estimated_time && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Clock className="w-4 h-4" />
                        <span>{Math.floor(route.estimated_time / 60)}h {route.estimated_time % 60}m</span>
                      </div>
                    )}
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      route.status === 'active'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-400'
                    }`}>
                      {route.status === 'active' ? 'Đang dùng' : 'Không dùng'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {/* Mobile: Always visible, Desktop: Show on hover */}
                  <div className="flex sm:hidden items-center gap-2">
                    <button
                      onClick={() => router.push(`/dispatch/routes/${route.id}`)}
                      className="flex-1 px-3 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Chi tiết
                    </button>
                    <button
                      onClick={() => router.push(`/dispatch/routes/${route.id}/optimize`)}
                      className="flex-1 px-3 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white rounded-lg transition text-xs font-bold flex items-center justify-center gap-1 shadow-md"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Tối ưu
                    </button>
                  </div>
                  
                  {/* Desktop: Show on hover */}
                  <div className="hidden sm:flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => router.push(`/dispatch/routes/${route.id}`)}
                      className="p-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition"
                      title="Xem chi tiết"
                    >
                      <Eye className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button
                      onClick={() => router.push(`/dispatch/routes/${route.id}/optimize`)}
                      className="p-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 rounded-lg transition shadow-md"
                      title="Tối ưu hóa"
                    >
                      <Zap className="w-4 h-4 text-white" />
                    </button>
                    <button
                      onClick={() => router.push(`/dispatch/routes/${route.id}/edit`)}
                      className="p-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition"
                      title="Chỉnh sửa"
                    >
                      <Settings className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
