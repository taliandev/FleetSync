'use client';

import { useState, useEffect } from 'react';
import { getPODById, API_URL } from '@/lib/api';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { X, MapPin, Package, Image as ImageIcon, Download, Clock, User, FileText, CheckCircle, Signature, IdCard } from 'lucide-react';

interface PODDetailModalProps {
  podId: string;
  onClose: () => void;
}

// Helper function to get full image URL
const getImageUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) return `${API_URL.replace('/api', '')}${url}`;
  return `${API_URL.replace('/api', '')}/uploads/${url}`;
};

export default function PODDetailModal({ podId, onClose }: PODDetailModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'loading' | 'delivery'>('loading');

  useEffect(() => {
    loadPODDetails();
  }, [podId]);

  const loadPODDetails = async () => {
    try {
      setLoading(true);
      const response = await getPODById(podId);
      console.log('📦 POD Data:', response);
      setData(response);
    } catch (error) {
      console.error('Failed to load POD:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-zinc-900 rounded-xl p-8 shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400 text-center">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const pod = data;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-gray-200 dark:border-white/10">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  Chứng từ giao hàng (POD)
                </h2>
                <p className="text-sm text-blue-100 mt-0.5">
                  Proof of Delivery • {format(new Date(pod.created_at), 'dd/MM/yyyy HH:mm', { locale: vi })}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 transition text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/30">
          <div className="flex px-6">
            <button
              onClick={() => setActiveTab('loading')}
              className={`relative px-6 py-3 text-sm font-semibold transition ${
                activeTab === 'loading'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                <span>Lấy hàng</span>
              </div>
              {activeTab === 'loading' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab('delivery')}
              className={`relative px-6 py-3 text-sm font-semibold transition ${
                activeTab === 'delivery'
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                <span>Giao hàng</span>
              </div>
              {activeTab === 'delivery' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-600 dark:bg-green-400"></div>
              )}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'loading' ? (
            <div className="p-6 space-y-6">
              {/* Time & Location */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase">Thời gian</span>
                  </div>
                  <p className="text-sm font-semibold text-black dark:text-white">
                    {pod.loading_timestamp
                      ? format(new Date(pod.loading_timestamp), 'PPpp', { locale: vi })
                      : 'Chưa có dữ liệu'}
                  </p>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 mb-2">
                    <MapPin className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase">Vị trí GPS</span>
                  </div>
                  <p className="text-xs font-mono text-black dark:text-white">
                    {pod.loading_location_lat && pod.loading_location_lng
                      ? `${pod.loading_location_lat.toFixed(6)}, ${pod.loading_location_lng.toFixed(6)}`
                      : 'Chưa có dữ liệu'}
                  </p>
                </div>
              </div>

              {/* People Involved */}
              <div className="grid grid-cols-2 gap-4">
                {/* Sender (Warehouse Manager) */}
                <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                      <User className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    </div>
                    <h4 className="text-sm font-bold text-black dark:text-white">Quản lý kho xuất</h4>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Họ tên</p>
                      <p className="text-sm font-medium text-black dark:text-white">{pod.sender_name || '—'}</p>
                    </div>
                    {pod.sender_position && (
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Chức vụ</p>
                        <p className="text-sm font-medium text-black dark:text-white">{pod.sender_position}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Driver */}
                <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                      <User className="w-4 h-4 text-green-600 dark:text-green-400" />
                    </div>
                    <h4 className="text-sm font-bold text-black dark:text-white">Tài xế nhận hàng</h4>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Đã xác nhận nhận hàng
                  </div>
                </div>
              </div>

              {/* Signatures & IDs */}
              <div>
                <h3 className="text-sm font-bold text-black dark:text-white mb-3 flex items-center gap-2">
                  <Signature className="w-4 h-4" />
                  Chữ ký & Giấy tờ
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {/* Sender Signature */}
                  {pod.sender_signature && getImageUrl(pod.sender_signature) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Chữ ký quản lý kho</p>
                      <div className="bg-gray-50 dark:bg-black/30 rounded-lg p-3 h-24 flex items-center justify-center">
                        <img
                          src={getImageUrl(pod.sender_signature)!}
                          alt="Chữ ký quản lý kho"
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => e.currentTarget.style.display = 'none'}
                        />
                      </div>
                    </div>
                  )}

                  {/* Sender ID */}
                  {pod.sender_id_photo && getImageUrl(pod.sender_id_photo) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">CCCD quản lý kho</p>
                      <a href={getImageUrl(pod.sender_id_photo)!} target="_blank" rel="noopener noreferrer" className="block">
                        <div className="bg-gray-50 dark:bg-black/30 rounded-lg overflow-hidden h-24 hover:ring-2 hover:ring-orange-500 transition">
                          <img
                            src={getImageUrl(pod.sender_id_photo)!}
                            alt="CCCD"
                            className="w-full h-full object-cover"
                            onError={(e) => e.currentTarget.style.display = 'none'}
                          />
                        </div>
                      </a>
                    </div>
                  )}

                  {/* Driver Signature */}
                  {pod.driver_signature && getImageUrl(pod.driver_signature) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Chữ ký tài xế</p>
                      <div className="bg-gray-50 dark:bg-black/30 rounded-lg p-3 h-24 flex items-center justify-center">
                        <img
                          src={getImageUrl(pod.driver_signature)!}
                          alt="Chữ ký tài xế"
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => e.currentTarget.style.display = 'none'}
                        />
                      </div>
                    </div>
                  )}

                  {/* Driver ID */}
                  {pod.driver_id_photo && getImageUrl(pod.driver_id_photo) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">CCCD tài xế</p>
                      <a href={getImageUrl(pod.driver_id_photo)!} target="_blank" rel="noopener noreferrer" className="block">
                        <div className="bg-gray-50 dark:bg-black/30 rounded-lg overflow-hidden h-24 hover:ring-2 hover:ring-green-500 transition">
                          <img
                            src={getImageUrl(pod.driver_id_photo)!}
                            alt="CCCD tài xế"
                            className="w-full h-full object-cover"
                            onError={(e) => e.currentTarget.style.display = 'none'}
                          />
                        </div>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Loading Photos */}
              {pod.loading_photos && pod.loading_photos.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ImageIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    <h3 className="text-sm font-bold text-black dark:text-white">
                      Hình ảnh lấy hàng
                    </h3>
                    <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-semibold rounded-full">
                      {pod.loading_photos.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {pod.loading_photos.map((photo: string, index: number) => {
                      const fullUrl = getImageUrl(photo);
                      if (!fullUrl) return null;
                      return (
                        <a
                          key={index}
                          href={fullUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 transition hover:shadow-lg"
                        >
                          <img
                            src={fullUrl}
                            alt={`Ảnh ${index + 1}`}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ELỗi%3C/text%3E%3C/svg%3E';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                            <div className="opacity-0 group-hover:opacity-100 transition">
                              <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                                <svg className="w-4 h-4 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Notes */}
              {pod.loading_notes && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">Ghi chú</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{pod.loading_notes}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 space-y-6">
              {/* Time & Location */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-2">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase">Thời gian</span>
                  </div>
                  <p className="text-sm font-semibold text-black dark:text-white">
                    {pod.delivery_timestamp
                      ? format(new Date(pod.delivery_timestamp), 'PPpp', { locale: vi })
                      : 'Chưa có dữ liệu'}
                  </p>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 mb-2">
                    <MapPin className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase">Vị trí GPS</span>
                  </div>
                  <p className="text-xs font-mono text-black dark:text-white">
                    {pod.delivery_location_lat && pod.delivery_location_lng
                      ? `${pod.delivery_location_lat.toFixed(6)}, ${pod.delivery_location_lng.toFixed(6)}`
                      : 'Chưa có dữ liệu'}
                  </p>
                </div>
              </div>

              {/* Recipient Info */}
              <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h4 className="text-sm font-bold text-black dark:text-white">Người nhận hàng</h4>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Họ tên</p>
                    <p className="text-sm font-medium text-black dark:text-white">{pod.recipient_name || '—'}</p>
                  </div>
                  {pod.recipient_position && (
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Chức vụ</p>
                      <p className="text-sm font-medium text-black dark:text-white">{pod.recipient_position}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Signatures & IDs */}
              <div>
                <h3 className="text-sm font-bold text-black dark:text-white mb-3 flex items-center gap-2">
                  <Signature className="w-4 h-4" />
                  Chữ ký & Giấy tờ
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {/* Recipient Signature */}
                  {pod.recipient_signature && getImageUrl(pod.recipient_signature) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Chữ ký người nhận</p>
                      <div className="bg-gray-50 dark:bg-black/30 rounded-lg p-3 h-24 flex items-center justify-center">
                        <img
                          src={getImageUrl(pod.recipient_signature)!}
                          alt="Chữ ký"
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => e.currentTarget.style.display = 'none'}
                        />
                      </div>
                    </div>
                  )}

                  {/* Recipient ID */}
                  {pod.recipient_id_photo && getImageUrl(pod.recipient_id_photo) && (
                    <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">CCCD người nhận</p>
                      <a href={getImageUrl(pod.recipient_id_photo)!} target="_blank" rel="noopener noreferrer" className="block">
                        <div className="bg-gray-50 dark:bg-black/30 rounded-lg overflow-hidden h-24 hover:ring-2 hover:ring-purple-500 transition">
                          <img
                            src={getImageUrl(pod.recipient_id_photo)!}
                            alt="CCCD"
                            className="w-full h-full object-cover"
                            onError={(e) => e.currentTarget.style.display = 'none'}
                          />
                        </div>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Delivery Photos */}
              {pod.delivery_photos && pod.delivery_photos.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ImageIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    <h3 className="text-sm font-bold text-black dark:text-white">
                      Hình ảnh giao hàng
                    </h3>
                    <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold rounded-full">
                      {pod.delivery_photos.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {pod.delivery_photos.map((photo: string, index: number) => {
                      const fullUrl = getImageUrl(photo);
                      if (!fullUrl) return null;
                      return (
                        <a
                          key={index}
                          href={fullUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 dark:border-white/10 hover:border-green-500 dark:hover:border-green-400 transition hover:shadow-lg"
                        >
                          <img
                            src={fullUrl}
                            alt={`Ảnh ${index + 1}`}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ELỗi%3C/text%3E%3C/svg%3E';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                            <div className="opacity-0 group-hover:opacity-100 transition">
                              <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                                <svg className="w-4 h-4 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Notes */}
              {pod.delivery_notes && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">Ghi chú</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{pod.delivery_notes}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/30 flex justify-end items-center gap-3">
          {pod.pod_pdf_url && (
            <a
              href={pod.pod_pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition font-medium shadow-sm"
            >
              <Download className="w-4 h-4" />
              Tải PDF
            </a>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-medium"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
