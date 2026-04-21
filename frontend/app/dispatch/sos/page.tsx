'use client';

import { useEffect, useState } from 'react';
import { apiClient as api } from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ActiveSOS {
  id: string;
  driver_id: string;
  driver_name: string;
  driver_phone: string;
  driver_avatar?: string;
  trip_id?: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  sos_type: 'manual' | 'auto_crash' | 'auto_timeout';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'acknowledged' | 'responding' | 'resolved' | 'false_alarm';
  impact_g_force?: number;
  driver_note?: string;
  acknowledged_at?: string;
  acknowledged_by_name?: string;
  created_at: string;
  seconds_elapsed: number;
}

export default function SOSDashboard() {
  const router = useRouter();
  const [activeSOS, setActiveSOS] = useState<ActiveSOS[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');

  const loadActiveSOS = async () => {
    try {
      const data = await api.get('/sos/active');
      setActiveSOS(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load SOS alerts:', error);
      setActiveSOS([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActiveSOS();

    let interval: NodeJS.Timeout;
    if (autoRefresh) {
      interval = setInterval(loadActiveSOS, 5000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const handleAcknowledge = async (sosId: string) => {
    try {
      await api.post(`/sos/${sosId}/acknowledge`, {});
      loadActiveSOS();
    } catch (error) {
      console.error('Failed to acknowledge SOS:', error);
      alert('Failed to acknowledge SOS');
    }
  };

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      critical: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      medium: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      low: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
    };
    return colors[severity] || 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-red-500',
      acknowledged: 'bg-yellow-500',
      responding: 'bg-blue-500',
      resolved: 'bg-green-500',
      false_alarm: 'bg-gray-500',
    };
    return colors[status] || 'bg-gray-500';
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      manual: '🆘',
      auto_crash: '💥',
      auto_timeout: '⏱️',
    };
    return icons[type] || '🚨';
  };

  const formatElapsedTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    if (mins > 0) {
      return `${mins}m ${secs}s ago`;
    }
    return `${secs}s ago`;
  };

  const filteredSOS = filterStatus
    ? (activeSOS || []).filter(s => s.status === filterStatus)
    : (activeSOS || []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black dark:border-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">🚨 Emergency SOS</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Real-time emergency alerts from drivers</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-black dark:text-white">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            Auto-refresh (5s)
          </label>
          <button
            onClick={loadActiveSOS}
            className="px-4 py-2 bg-white dark:bg-white text-black rounded-xl hover:bg-gray-100 dark:hover:bg-gray-200 font-medium transition-colors shadow-md"
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="text-red-600 dark:text-red-400 text-sm font-semibold mb-2">Pending</div>
          <div className="text-3xl font-bold text-black dark:text-white">
            {(activeSOS || []).filter(s => s.status === 'pending').length}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="text-yellow-600 dark:text-yellow-400 text-sm font-semibold mb-2">Acknowledged</div>
          <div className="text-3xl font-bold text-black dark:text-white">
            {(activeSOS || []).filter(s => s.status === 'acknowledged').length}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="text-blue-600 dark:text-blue-400 text-sm font-semibold mb-2">Responding</div>
          <div className="text-3xl font-bold text-black dark:text-white">
            {(activeSOS || []).filter(s => s.status === 'responding').length}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
          <div className="text-purple-600 dark:text-purple-400 text-sm font-semibold mb-2">Total Active</div>
          <div className="text-3xl font-bold text-black dark:text-white">
            {(activeSOS || []).length}
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <label className="text-sm font-semibold text-black dark:text-white flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filter by status:
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-black border border-gray-300 dark:border-white/20 rounded-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="responding">Responding</option>
            <option value="resolved">Resolved</option>
            <option value="false_alarm">False Alarm</option>
          </select>
          {filterStatus && (
            <button
              onClick={() => setFilterStatus('')}
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
            >
              Clear filter
            </button>
          )}
        </div>
      </div>

      {/* SOS List */}
      {filteredSOS.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center shadow-sm">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-xl font-semibold text-black dark:text-white mb-2">No Active SOS Alerts</h3>
          <p className="text-gray-600 dark:text-gray-400">All drivers are safe. New alerts will appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSOS.map((sos) => (
            <div
              key={sos.id}
              className={`bg-white dark:bg-zinc-900 border-2 rounded-xl p-6 shadow-sm transition-all ${
                sos.status === 'pending' 
                  ? 'border-red-300 dark:border-red-500/50 shadow-lg' 
                  : 'border-gray-200 dark:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Left: Driver Info */}
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xl font-bold text-gray-600 dark:text-gray-300 flex-shrink-0">
                    {sos.driver_avatar ? (
                      <img src={sos.driver_avatar} alt={sos.driver_name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      sos.driver_name.charAt(0).toUpperCase()
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="text-lg font-bold text-black dark:text-white">{sos.driver_name}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getSeverityColor(sos.severity)}`}>
                        {sos.severity.toUpperCase()}
                      </span>
                      <span className="text-2xl">{getTypeIcon(sos.sos_type)}</span>
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(sos.status)} ${sos.status === 'pending' ? 'animate-pulse' : ''}`}></div>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3 flex-wrap">
                      <span>📞 {sos.driver_phone}</span>
                      <span>⏱️ {formatElapsedTime(sos.seconds_elapsed)}</span>
                      {sos.trip_id && (
                        <Link href={`/dispatch/trips/${sos.trip_id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                          🚛 View Trip
                        </Link>
                      )}
                    </div>

                    {/* Location */}
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 mb-2">
                      <span>📍</span>
                      <span className="font-mono">
                        {sos.latitude.toFixed(6)}, {sos.longitude.toFixed(6)}
                      </span>
                      {sos.accuracy && <span className="text-gray-500 dark:text-gray-500">(±{sos.accuracy.toFixed(0)}m)</span>}
                      {sos.speed && <span className="text-gray-500 dark:text-gray-500">• {sos.speed.toFixed(0)} km/h</span>}
                    </div>

                    {/* Crash Info */}
                    {sos.impact_g_force && (
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 rounded-lg p-2 text-sm text-red-800 dark:text-red-400 mb-2">
                        💥 Impact detected: <strong>{sos.impact_g_force.toFixed(2)}G</strong>
                      </div>
                    )}

                    {/* Driver Note */}
                    {sos.driver_note && (
                      <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300 mb-2">
                        <strong>Note:</strong> {sos.driver_note}
                      </div>
                    )}

                    {/* Acknowledged Info */}
                    {sos.acknowledged_at && (
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        ✓ Acknowledged by <strong>{sos.acknowledged_by_name}</strong>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  {sos.status === 'pending' && (
                    <button
                      onClick={() => handleAcknowledge(sos.id)}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm font-medium whitespace-nowrap transition-colors"
                    >
                      ✓ Acknowledge
                    </button>
                  )}

                  <button
                    onClick={() => window.open(`tel:${sos.driver_phone}`, '_self')}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    📞 Call
                  </button>

                  <button
                    onClick={() => router.push(`/dispatch/sos/${sos.id}`)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    📋 Details
                  </button>

                  <a
                    href={`https://www.google.com/maps?q=${sos.latitude},${sos.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm font-medium text-center whitespace-nowrap transition-colors"
                  >
                    🗺️ Map
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
