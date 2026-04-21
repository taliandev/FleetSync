'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { routeOptimizationService } from '@/services/routeOptimizationService';
import { RouteComparisonResponse } from '@/types/route-optimization';
import OptimizationTypeCard from '@/components/manager/routes/OptimizationTypeCard';
import RouteMetricsCard from '@/components/manager/routes/RouteMetricsCard';
import { 
  ArrowLeft,
  RefreshCw,
  CheckCircle,
  XCircle,
  Star,
  Map,
  List as ListIcon
} from 'lucide-react';
import RouteOptimizationMap from '@/components/manager/routes/RouteOptimizationMap';

export default function RouteOptimizePage() {
  const params = useParams();
  const router = useRouter();
  const routeId = params.id as string;

  const [comparison, setComparison] = useState<RouteComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [selectedOptType, setSelectedOptType] = useState<'fastest' | 'shortest' | 'cheapest' | 'balanced'>('fastest');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('list');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    loadComparison();
  }, [routeId]);

  const loadComparison = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading comparison for route:', routeId);
      const data = await routeOptimizationService.compareRoutes(routeId);
      console.log('✅ Received data:', data);
      setComparison(data);
      if (data.original) {
        setSelectedRoute(data.original.id);
      }
    } catch (error) {
      console.error('❌ Failed to load route comparison:', error);
      console.error('Error details:', error);
      // Show error message to user
      alert('Không thể tải dữ liệu tối ưu hóa. Vui lòng kiểm tra:\n1. Route có tồn tại không?\n2. Backend đang chạy?\n3. Route có distance và estimated_time?');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    // Confirm before refreshing
    if (!confirm('Bạn có muốn tính toán lại tuyến đường tối ưu?\n\nDữ liệu hiện tại sẽ được cập nhật với kết quả mới nhất.')) {
      return;
    }

    await loadComparison();
    
    // Show success message
    if (comparison) {
      alert('✅ Đã cập nhật dữ liệu tối ưu hóa thành công!');
    }
  };

  const handleApplyOptimization = async () => {
    if (!selectedRoute || !comparison) return;

    // If original route is selected, no need to apply
    if (selectedRoute === comparison.original.id) {
      alert('Bạn đang chọn tuyến gốc. Không cần thay đổi.');
      return;
    }

    // Find selected alternative
    const selectedAlt = comparison.alternatives.find(a => a.id === selectedRoute) || comparison.recommended;
    
    if (!selectedAlt) {
      alert('Không tìm thấy tuyến đã chọn');
      return;
    }

    // Confirm before applying
    const confirmMessage = `Bạn có chắc muốn áp dụng tuyến "${selectedAlt.route_name}"?\n\n` +
      `Thay đổi:\n` +
      `• Khoảng cách: ${comparison.original.total_distance}km → ${selectedAlt.distance}km\n` +
      `• Thời gian: ${Math.floor(comparison.original.total_duration/60)}h ${comparison.original.total_duration%60}m → ${Math.floor(selectedAlt.duration/60)}h ${selectedAlt.duration%60}m\n` +
      `• Chi phí: ${comparison.original.total_cost?.toLocaleString()}đ → ${selectedAlt.estimated_cost?.toLocaleString()}đ`;

    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      setApplying(true);
      
      await routeOptimizationService.applyOptimization(
        routeId,
        selectedAlt.id,
        selectedAlt.distance,
        selectedAlt.duration,
        selectedAlt.estimated_cost || 0
      );

      alert('✅ Đã áp dụng tuyến đường tối ưu thành công!\n\nTuyến đường đã được cập nhật với thông tin mới.');
      router.push('/manager/routes');
    } catch (error) {
      console.error('Failed to apply optimization:', error);
      alert('❌ Không thể áp dụng tối ưu hóa. Vui lòng thử lại.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-black dark:text-white mb-2">
            Đang tính toán tuyến đường tối ưu
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Vui lòng đợi trong giây lát...
          </p>
        </div>
      </div>
    );
  }

  if (!comparison) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Không tìm thấy dữ liệu</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 mb-3 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Quay lại</span>
          </button>
          <h1 className="text-2xl md:text-3xl font-bold text-black dark:text-white">
            Tối ưu hóa tuyến đường
          </h1>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-2">
            So sánh và chọn phương án tối ưu nhất
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-black/50 rounded-lg">
            <button
              onClick={() => setViewMode('list')}
              title="Xem dạng danh sách"
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <ListIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('map')}
              title="Xem trên bản đồ"
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'map'
                  ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Map className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading}
            title="Tính toán lại tuyến đường tối ưu"
            className="px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="text-black dark:text-white font-medium hidden sm:inline">
              {loading ? 'Đang tính...' : 'Tính lại'}
            </span>
          </button>
        </div>
      </div>

      {/* Optimization Type Selector */}
      <div>
        <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
          Chọn loại tối ưu hóa
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <OptimizationTypeCard
            type="fastest"
            selected={selectedOptType === 'fastest'}
            onClick={() => setSelectedOptType('fastest')}
          />
          <OptimizationTypeCard
            type="shortest"
            selected={selectedOptType === 'shortest'}
            onClick={() => setSelectedOptType('shortest')}
          />
          <OptimizationTypeCard
            type="cheapest"
            selected={selectedOptType === 'cheapest'}
            onClick={() => setSelectedOptType('cheapest')}
          />
          <OptimizationTypeCard
            type="balanced"
            selected={selectedOptType === 'balanced'}
            onClick={() => setSelectedOptType('balanced')}
          />
        </div>
      </div>

      {/* Recommended Route - List View */}
      {viewMode === 'list' && comparison.recommended && (
        <div className="bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-green-900/20 dark:via-emerald-900/20 dark:to-teal-900/20 border-2 border-green-500 dark:border-green-400 rounded-xl p-4 md:p-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
            <div className="flex items-start gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-14 md:h-14 bg-green-500 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <Star className="w-6 h-6 md:w-7 md:h-7 text-white fill-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h2 className="text-xl md:text-2xl font-bold text-green-900 dark:text-green-100">
                    Tuyến được đề xuất
                  </h2>
                  <span className="px-2 md:px-3 py-0.5 md:py-1 bg-green-600 text-white text-xs font-bold rounded-full">
                    BEST
                  </span>
                </div>
                <p className="text-sm md:text-base text-green-700 dark:text-green-300 font-medium truncate">
                  {comparison.recommended.route_name}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs md:text-sm text-green-600 dark:text-green-400">
                    Điểm đánh giá:
                  </span>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 md:w-4 md:h-4 transition-all ${
                          i < Math.floor((comparison.recommended?.score || 0) / 20)
                            ? 'text-yellow-500 fill-yellow-500'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-xs md:text-sm font-bold text-green-900 dark:text-green-100">
                      {comparison.recommended.score}/100
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setSelectedRoute(comparison.recommended!.id)}
              className={`w-full md:w-auto px-4 md:px-6 py-2.5 md:py-3 rounded-xl font-bold transition-all text-sm md:text-base ${
                selectedRoute === comparison.recommended.id
                  ? 'bg-green-600 text-white shadow-lg'
                  : 'bg-white dark:bg-zinc-900 text-green-600 dark:text-green-400 border-2 border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20'
              }`}
            >
              {selectedRoute === comparison.recommended.id ? '✓ Đã chọn' : 'Chọn tuyến này'}
            </button>
          </div>

          <RouteMetricsCard
            distance={comparison.recommended.distance}
            duration={comparison.recommended.duration}
            cost={comparison.recommended.estimated_cost}
            distanceDiff={comparison.recommended.distance_difference}
            durationDiff={comparison.recommended.duration_difference}
            costDiff={comparison.recommended.cost_difference}
            showComparison={true}
          />

          {/* Pros & Cons */}
          {(comparison.recommended.advantages?.length > 0 || comparison.recommended.disadvantages?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {comparison.recommended.advantages && comparison.recommended.advantages.length > 0 && (
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-4">
                  <h4 className="text-sm font-bold text-green-600 dark:text-green-400 mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Ưu điểm
                  </h4>
                  <ul className="space-y-2">
                    {comparison.recommended.advantages.map((adv, i) => (
                      <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                        <span className="text-green-500 font-bold mt-0.5">✓</span>
                        <span>{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {comparison.recommended.disadvantages && comparison.recommended.disadvantages.length > 0 && (
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-4">
                  <h4 className="text-sm font-bold text-red-600 dark:text-red-400 mb-3 flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Nhược điểm
                  </h4>
                  <ul className="space-y-2">
                    {comparison.recommended.disadvantages.map((dis, i) => (
                      <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                        <span className="text-red-500 font-bold mt-0.5">✗</span>
                        <span>{dis}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Original Route - List View */}
      {viewMode === 'list' && (
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-4 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg md:text-xl font-bold text-black dark:text-white mb-1 truncate">
              Tuyến gốc - {comparison.original.optimization_type.toUpperCase()}
            </h3>
            <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400">
              Tuyến đường hiện tại đang sử dụng
            </p>
          </div>
          <button
            onClick={() => setSelectedRoute(comparison.original.id)}
            className={`w-full md:w-auto px-4 md:px-6 py-2.5 md:py-3 rounded-xl font-bold transition-all text-sm md:text-base ${
              selectedRoute === comparison.original.id
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            {selectedRoute === comparison.original.id ? '✓ Đã chọn' : 'Chọn tuyến này'}
          </button>
        </div>

        <RouteMetricsCard
          distance={comparison.original.total_distance}
          duration={comparison.original.total_duration}
          cost={comparison.original.total_cost}
          trafficLevel={comparison.original.traffic_level}
          trafficDelay={comparison.original.traffic_delay_minutes}
        />
      </div>
      )}

      {/* Alternative Routes - List View */}
      {viewMode === 'list' && comparison.alternatives.length > 0 && (
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="text-lg md:text-xl font-bold text-black dark:text-white">
              Tuyến đường thay thế ({comparison.alternatives.length})
            </h2>
            <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400">
              Sắp xếp theo điểm đánh giá
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {comparison.alternatives.map((alt) => (
            <div
              key={alt.id}
              className={`bg-white dark:bg-zinc-900 border rounded-xl p-4 md:p-6 transition-all ${
                selectedRoute === alt.id
                  ? 'border-blue-500 ring-4 ring-blue-500/20 shadow-lg'
                  : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 hover:shadow-md'
              }`}
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {alt.rank && (
                    <div className={`w-9 h-9 md:w-10 md:h-10 rounded-lg flex items-center justify-center font-bold text-base md:text-lg flex-shrink-0 ${
                      alt.rank === 1
                        ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'
                        : alt.rank === 2
                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                        : 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                    }`}>
                      #{alt.rank}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base md:text-lg font-bold text-black dark:text-white truncate">
                      {alt.route_name}
                    </h3>
                    {alt.description && (
                      <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                        {alt.description}
                      </p>
                    )}
                    {alt.score && (
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
                            style={{ width: `${alt.score}%` }}
                          ></div>
                        </div>
                        <span className="text-xs md:text-sm font-bold text-black dark:text-white">
                          {alt.score}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRoute(alt.id)}
                  className={`w-full sm:w-auto px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all ${
                    selectedRoute === alt.id
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {selectedRoute === alt.id ? '✓ Chọn' : 'Chọn'}
                </button>
              </div>

              {/* Metrics */}
              <RouteMetricsCard
                distance={alt.distance}
                duration={alt.duration}
                cost={alt.estimated_cost}
                distanceDiff={alt.distance_difference}
                durationDiff={alt.duration_difference}
                costDiff={alt.cost_difference}
                showComparison={true}
              />

              {/* Pros & Cons */}
              {(alt.advantages?.length > 0 || alt.disadvantages?.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  {alt.advantages && alt.advantages.length > 0 && (
                    <div className="bg-green-50 dark:bg-green-900/10 rounded-lg p-3">
                      <p className="text-xs font-bold text-green-600 dark:text-green-400 mb-2 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Ưu điểm
                      </p>
                      <ul className="space-y-1">
                        {alt.advantages.slice(0, 3).map((adv, i) => (
                          <li key={i} className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-1">
                            <span className="text-green-500 font-bold">•</span>
                            <span className="line-clamp-1">{adv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {alt.disadvantages && alt.disadvantages.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/10 rounded-lg p-3">
                      <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-2 flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        Nhược điểm
                      </p>
                      <ul className="space-y-1">
                        {alt.disadvantages.slice(0, 3).map((dis, i) => (
                          <li key={i} className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-1">
                            <span className="text-red-500 font-bold">•</span>
                            <span className="line-clamp-1">{dis}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          </div>
        </div>
      )}

      {/* Empty State for Alternatives - List View */}
      {viewMode === 'list' && comparison.alternatives.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Map className="w-8 h-8 text-gray-400 dark:text-gray-600" />
            </div>
            <h3 className="text-lg font-semibold text-black dark:text-white mb-2">
              Không có tuyến thay thế
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Hệ thống chưa tìm thấy tuyến đường thay thế phù hợp
            </p>
          </div>
        </div>
      )}

      {/* Map View */}
      {viewMode === 'map' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
          <RouteOptimizationMap
            original={comparison.original}
            alternatives={comparison.alternatives}
            recommended={comparison.recommended}
            selectedRouteId={selectedRoute || undefined}
            onRouteSelect={setSelectedRoute}
          />
        </div>
      )}

      {/* Action Buttons */}
      <div className="sticky bottom-0 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-white/10 p-4 md:p-6 -mx-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="text-xs md:text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
          {selectedRoute && (
            <span>
              Đã chọn:{' '}
              <span className="font-semibold text-black dark:text-white">
                {selectedRoute === comparison.original.id
                  ? 'Tuyến gốc'
                  : comparison.alternatives.find(a => a.id === selectedRoute)?.route_name || 'Tuyến đề xuất'}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex-1 sm:flex-none px-4 md:px-6 py-2.5 md:py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition text-sm md:text-base"
          >
            Hủy
          </button>
          <button
            onClick={handleApplyOptimization}
            disabled={!selectedRoute || applying || selectedRoute === comparison.original.id}
            className="flex-1 sm:flex-none px-4 md:px-6 py-2.5 md:py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-bold transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base flex items-center justify-center gap-2"
          >
            {applying ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Đang áp dụng...
              </>
            ) : selectedRoute === comparison.original.id ? (
              'Đang dùng tuyến này'
            ) : (
              'Áp dụng tuyến đã chọn'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
