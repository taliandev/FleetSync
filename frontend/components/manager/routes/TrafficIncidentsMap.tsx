'use client';

import { useState, useEffect } from 'react';
import { routeOptimizationService } from '@/services/routeOptimizationService';
import { TrafficIncident } from '@/types/route-optimization';
import { 
  AlertTriangle, 
  Construction, 
  XOctagon, 
  Car, 
  Cloud, 
  Calendar,
  MapPin,
  Clock,
  RefreshCw
} from 'lucide-react';

export default function TrafficIncidentsMap() {
  const [incidents, setIncidents] = useState<TrafficIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('active');

  useEffect(() => {
    loadIncidents();
  }, [filter]);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const data = await routeOptimizationService.getTrafficIncidents(filter);
      setIncidents(data);
    } catch (error) {
      console.error('Failed to load incidents:', error);
    } finally {
      setLoading(false);
    }
  };

  const getIncidentIcon = (type: string) => {
    switch (type) {
      case 'accident':
        return <AlertTriangle className="w-5 h-5" />;
      case 'construction':
        return <Construction className="w-5 h-5" />;
      case 'road_closure':
        return <XOctagon className="w-5 h-5" />;
      case 'heavy_traffic':
        return <Car className="w-5 h-5" />;
      case 'weather':
        return <Cloud className="w-5 h-5" />;
      default:
        return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 border-red-500';
      case 'high':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400 border-orange-500';
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 border-yellow-500';
      case 'low':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 border-blue-500';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-400 border-gray-500';
    }
  };

  const getIncidentLabel = (type: string) => {
    const labels: Record<string, string> = {
      accident: 'Tai nạn',
      construction: 'Sửa đường',
      road_closure: 'Đóng đường',
      heavy_traffic: 'Tắc đường',
      weather: 'Thời tiết xấu',
      event: 'Sự kiện',
      other: 'Khác',
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-black dark:text-white">
          Sự cố giao thông ({incidents.length})
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg text-sm text-black dark:text-white"
          >
            <option value="active">Đang xảy ra</option>
            <option value="resolved">Đã giải quyết</option>
            <option value="">Tất cả</option>
          </select>
          <button
            onClick={loadIncidents}
            disabled={loading}
            className="p-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Incidents List */}
      {loading ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Đang tải...</p>
        </div>
      ) : incidents.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-gray-400 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-600 dark:text-gray-400">Không có sự cố nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((incident) => (
            <div
              key={incident.id}
              className={`bg-white dark:bg-zinc-900 border-l-4 rounded-xl p-4 ${getSeverityColor(incident.severity)}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getSeverityColor(incident.severity)}`}>
                  {getIncidentIcon(incident.incident_type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <h3 className="font-semibold text-black dark:text-white">
                        {getIncidentLabel(incident.incident_type)}
                      </h3>
                      {incident.location_description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {incident.location_description}
                        </p>
                      )}
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      incident.status === 'active'
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
                        : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                    }`}>
                      {incident.status === 'active' ? 'Đang xảy ra' : 'Đã giải quyết'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">
                        {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
                      </span>
                    </div>

                    {incident.estimated_delay_minutes && (
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <Clock className="w-4 h-4" />
                        <span>Chậm ~{incident.estimated_delay_minutes} phút</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(incident.start_time).toLocaleString('vi-VN')}</span>
                    </div>
                  </div>

                  {incident.affected_routes && incident.affected_routes.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-white/10">
                      <p className="text-xs text-gray-500 dark:text-gray-500 mb-1">
                        Ảnh hưởng {incident.affected_routes.length} tuyến đường
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
