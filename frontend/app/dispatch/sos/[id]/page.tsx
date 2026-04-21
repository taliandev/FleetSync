'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient as api } from '@/lib/api';
import Link from 'next/link';

interface SOSDetail {
  id: string;
  driver_id: string;
  trip_id?: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  sos_type: string;
  severity: string;
  status: string;
  impact_g_force?: number;
  speed_change?: number;
  acknowledged_at?: string;
  acknowledged_by?: string;
  responded_at?: string;
  responded_by?: string;
  resolved_at?: string;
  resolved_by?: string;
  driver_note?: string;
  responder_note?: string;
  media_urls?: string[];
  created_at: string;
  updated_at: string;
}

interface SOSAction {
  id: string;
  sos_id: string;
  user_id?: string;
  user_name?: string;
  action_type: string;
  action_data?: any;
  note?: string;
  created_at: string;
}

export default function SOSDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sosId = params.id as string;

  const [sos, setSOS] = useState<SOSDetail | null>(null);
  const [actions, setActions] = useState<SOSAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');

  const loadSOSDetail = async () => {
    try {
      const [sosData, actionsData] = await Promise.all([
        api.get(`/sos/${sosId}`),
        api.get(`/sos/${sosId}/actions`),
      ]);
      setSOS(sosData);
      setActions(Array.isArray(actionsData) ? actionsData : []);
    } catch (error) {
      console.error('Failed to load SOS details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSOSDetail();
  }, [sosId]);

  const handleUpdateStatus = async (newStatus: string) => {
    if (!confirm(`Are you sure you want to change status to "${newStatus}"?`)) {
      return;
    }

    setUpdating(true);
    try {
      await api.put(`/sos/${sosId}/status`, {
        status: newStatus,
        responder_note: note || undefined,
      });
      setNote('');
      loadSOSDetail();
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddNote = async () => {
    if (!note.trim()) return;

    setUpdating(true);
    try {
      await api.post(`/sos/${sosId}/actions`, {
        action_type: 'note_added',
        note: note,
      });
      setNote('');
      loadSOSDetail();
    } catch (error) {
      console.error('Failed to add note:', error);
      alert('Failed to add note');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      acknowledged: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      responding: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      resolved: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      false_alarm: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    };
    return colors[status] || 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200';
  };

  const getSeverityBadge = (severity: string) => {
    const colors: Record<string, string> = {
      critical: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      high: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400',
      medium: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      low: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
    };
    return colors[severity] || 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black dark:border-white"></div>
      </div>
    );
  }

  if (!sos) {
    return (
      <div className="space-y-6">
        <Link href="/manager/sos" className="text-blue-600 dark:text-blue-400 hover:underline inline-block">
          ← Back to SOS Dashboard
        </Link>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-red-800 dark:text-red-400">
          SOS alert not found
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link href="/manager/sos" className="text-blue-600 dark:text-blue-400 hover:underline mb-2 inline-block">
            ← Back to SOS Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-black dark:text-white">SOS Alert Details</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Emergency alert #{sos.id.slice(0, 8)}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-4 py-2 rounded-xl text-sm font-semibold ${getSeverityBadge(sos.severity)}`}>
            {sos.severity.toUpperCase()}
          </span>
          <span className={`px-4 py-2 rounded-xl text-sm font-semibold ${getStatusBadge(sos.status)}`}>
            {sos.status.replace('_', ' ').toUpperCase()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status & Info Card */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Status & Information</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Type</div>
                <div className="text-lg font-semibold text-black dark:text-white capitalize">{sos.sos_type.replace('_', ' ')}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Created</div>
                <div className="text-lg font-semibold text-black dark:text-white">
                  {new Date(sos.created_at).toLocaleString()}
                </div>
              </div>
            </div>

            {sos.impact_g_force && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 rounded-lg p-4 mb-4">
                <div className="font-semibold text-red-800 dark:text-red-400">💥 Impact Detected</div>
                <div className="text-red-700 dark:text-red-300 mt-1">
                  G-Force: <strong>{sos.impact_g_force.toFixed(2)}G</strong>
                </div>
              </div>
            )}

            {sos.driver_note && (
              <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mb-4">
                <div className="font-semibold text-gray-800 dark:text-gray-200">Driver Note:</div>
                <div className="text-gray-700 dark:text-gray-300 mt-1">{sos.driver_note}</div>
              </div>
            )}

            {sos.responder_note && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4">
                <div className="font-semibold text-blue-800 dark:text-blue-400">Responder Note:</div>
                <div className="text-blue-700 dark:text-blue-300 mt-1">{sos.responder_note}</div>
              </div>
            )}
          </div>

          {/* Location Card */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Location</h2>
            
            <div className="space-y-3 mb-4">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Coordinates:</span>
                <span className="font-mono text-black dark:text-white">{sos.latitude.toFixed(6)}, {sos.longitude.toFixed(6)}</span>
              </div>
              {sos.accuracy && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Accuracy:</span>
                  <span className="text-black dark:text-white">±{sos.accuracy.toFixed(0)}m</span>
                </div>
              )}
              {sos.altitude && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Altitude:</span>
                  <span className="text-black dark:text-white">{sos.altitude.toFixed(0)}m</span>
                </div>
              )}
              {sos.speed && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Speed:</span>
                  <span className="text-black dark:text-white">{sos.speed.toFixed(0)} km/h</span>
                </div>
              )}
              {sos.heading && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Heading:</span>
                  <span className="text-black dark:text-white">{sos.heading.toFixed(0)}°</span>
                </div>
              )}
            </div>

            <a
              href={`https://www.google.com/maps?q=${sos.latitude},${sos.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-center font-medium transition-colors"
            >
              🗺️ Open in Google Maps
            </a>
          </div>

          {/* Timeline */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Action Timeline</h2>
            
            <div className="space-y-4">
              {actions.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">No actions yet</p>
              ) : (
                actions.map((action) => (
                  <div key={action.id} className="flex gap-4 border-l-2 border-gray-300 dark:border-gray-700 pl-4">
                    <div className="flex-1">
                      <div className="font-semibold text-black dark:text-white capitalize">{action.action_type.replace('_', ' ')}</div>
                      {action.user_name && (
                        <div className="text-sm text-gray-600 dark:text-gray-400">by {action.user_name}</div>
                      )}
                      {action.note && (
                        <div className="text-sm text-gray-700 dark:text-gray-300 mt-1 bg-gray-50 dark:bg-gray-800/50 p-2 rounded">{action.note}</div>
                      )}
                      <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        {new Date(action.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Actions Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Actions</h2>
            
            <div className="space-y-3">
              {sos.status === 'pending' && (
                <button
                  onClick={() => handleUpdateStatus('acknowledged')}
                  disabled={updating}
                  className="w-full px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 font-medium transition-colors"
                >
                  ✓ Acknowledge
                </button>
              )}

              {(sos.status === 'pending' || sos.status === 'acknowledged') && (
                <button
                  onClick={() => handleUpdateStatus('responding')}
                  disabled={updating}
                  className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
                >
                  🚗 Mark as Responding
                </button>
              )}

              {sos.status !== 'resolved' && sos.status !== 'false_alarm' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('resolved')}
                    disabled={updating}
                    className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium transition-colors"
                  >
                    ✅ Mark as Resolved
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('false_alarm')}
                    disabled={updating}
                    className="w-full px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 font-medium transition-colors"
                  >
                    ❌ False Alarm
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Add Note */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">Add Note</h2>
            
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note or update..."
              className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-black rounded-lg p-3 mb-3 min-h-[100px] text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              onClick={handleAddNote}
              disabled={updating || !note.trim()}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
            >
              💬 Add Note
            </button>
          </div>

          {/* Related Links */}
          {sos.trip_id && (
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-black dark:text-white mb-4">Related</h2>
              <Link
                href={`/dispatch/trips/${sos.trip_id}`}
                className="block px-4 py-3 bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 text-center font-medium transition-colors"
              >
                🚛 View Trip
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
