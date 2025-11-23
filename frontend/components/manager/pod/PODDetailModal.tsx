'use client';

import { useState, useEffect } from 'react';
import { podService } from '@/services/podService';
import { PODResponse } from '@/types/pod';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { X, MapPin, Package, Image as ImageIcon, Download, Clock, User, FileText, CheckCircle } from 'lucide-react';

interface PODDetailModalProps {
  podId: string;
  onClose: () => void;
}

export default function PODDetailModal({ podId, onClose }: PODDetailModalProps) {
  const [data, setData] = useState<PODResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'loading' | 'delivery'>('loading');

  useEffect(() => {
    loadPODDetails();
  }, [podId]);

  const loadPODDetails = async () => {
    try {
      setLoading(true);
      const response = await podService.getPODById(podId);
      setData({ pod: response, cargo_verifications: [] });
    } catch (error) {
      console.error('Failed to load POD details:', error);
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

  const { pod } = data;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-gray-200 dark:border-white/10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-200 dark:border-white/10 bg-gradient-to-r from-blue-50 to-transparent dark:from-blue-900/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-black dark:text-white">
                  Chi tiết chứng từ giao hàng
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                  Proof of Delivery Details
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/50">
          <div className="flex px-6">
            <button
              onClick={() => setActiveTab('loading')}
              className={`relative px-6 py-4 text-sm font-semibold transition ${
                activeTab === 'loading'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                Trước khi lấy hàng
              </div>
              {activeTab === 'loading' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab('delivery')}
              className={`relative px-6 py-4 text-sm font-semibold transition ${
                activeTab === 'delivery'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Sau khi giao hàng
              </div>
              {activeTab === 'delivery' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400"></div>
              )}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'loading' ? (
            <div className="space-y-6">
              {/* Loading Info Card */}
              <div className="bg-gradient-to-br from-blue-50 to-transparent dark:from-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">
                    Thông tin lấy hàng
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Thời gian</p>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <p className="text-sm font-semibold text-black dark:text-white">
                        {pod.loading_timestamp
                          ? format(new Date(pod.loading_timestamp), 'PPpp', { locale: vi })
                          : 'Chưa có dữ liệu'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Vị trí GPS</p>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <p className="text-sm font-mono text-black dark:text-white">
                        {pod.loading_location_lat && pod.loading_location_lng
                          ? `${pod.loading_location_lat.toFixed(6)}, ${pod.loading_location_lng.toFixed(6)}`
                          : 'Chưa có dữ liệu'}
                      </p>
                    </div>
                  </div>
                </div>
                {pod.loading_notes && (
                  <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-2">Ghi chú</p>
                    <p className="text-sm text-gray-900 dark:text-gray-100 leading-relaxed">
                      {pod.loading_notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Loading Photos */}
              {pod.loading_photos && pod.loading_photos.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <ImageIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <h3 className="text-lg font-semibold text-black dark:text-white">
                      Hình ảnh lấy hàng
                    </h3>
                    <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs font-semibold rounded-full">
                      {pod.loading_photos.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {pod.loading_photos.map((photo, index) => (
                      <a
                        key={index}
                        href={photo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 transition-all hover:shadow-lg"
                      >
                        <img
                          src={photo}
                          alt={`Ảnh lấy hàng ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center">
                              <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Delivery Info Card */}
              <div className="bg-gradient-to-br from-green-50 to-transparent dark:from-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">
                    Thông tin giao hàng
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Thời gian</p>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <p className="text-sm font-semibold text-black dark:text-white">
                        {pod.delivery_timestamp
                          ? format(new Date(pod.delivery_timestamp), 'PPpp', { locale: vi })
                          : 'Chưa có dữ liệu'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Vị trí GPS</p>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <p className="text-sm font-mono text-black dark:text-white">
                        {pod.delivery_location_lat && pod.delivery_location_lng
                          ? `${pod.delivery_location_lat.toFixed(6)}, ${pod.delivery_location_lng.toFixed(6)}`
                          : 'Chưa có dữ liệu'}
                      </p>
                    </div>
                  </div>
                </div>
                {pod.delivery_notes && (
                  <div className="mt-4 pt-4 border-t border-green-200 dark:border-green-800">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-2">Ghi chú</p>
                    <p className="text-sm text-gray-900 dark:text-gray-100 leading-relaxed">
                      {pod.delivery_notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Recipient Info */}
              <div className="bg-gradient-to-br from-purple-50 to-transparent dark:from-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <User className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">
                    Thông tin người nhận
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Họ và tên</p>
                    <p className="text-sm font-semibold text-black dark:text-white">
                      {pod.recipient_name || 'Chưa có dữ liệu'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">Chức vụ</p>
                    <p className="text-sm font-semibold text-black dark:text-white">
                      {pod.recipient_position || 'Chưa có dữ liệu'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Signature & ID */}
              <div className="grid grid-cols-2 gap-4">
                {pod.recipient_signature && (
                  <div>
                    <h4 className="text-sm font-semibold text-black dark:text-white mb-3 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                      Chữ ký người nhận
                    </h4>
                    <div className="border-2 border-gray-200 dark:border-white/10 rounded-xl p-4 bg-white dark:bg-black/50">
                      <img
                        src={pod.recipient_signature}
                        alt="Chữ ký"
                        className="w-full h-32 object-contain"
                      />
                    </div>
                  </div>
                )}
                {pod.recipient_id_photo && (
                  <div>
                    <h4 className="text-sm font-semibold text-black dark:text-white mb-3 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                      </svg>
                      Ảnh CCCD
                    </h4>
                    <a
                      href={pod.recipient_id_photo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block border-2 border-gray-200 dark:border-white/10 rounded-xl overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-all hover:shadow-lg group"
                    >
                      <img
                        src={pod.recipient_id_photo}
                        alt="CCCD"
                        className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </a>
                  </div>
                )}
              </div>

              {/* Delivery Photos */}
              {pod.delivery_photos && pod.delivery_photos.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <ImageIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <h3 className="text-lg font-semibold text-black dark:text-white">
                      Hình ảnh giao hàng
                    </h3>
                    <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs font-semibold rounded-full">
                      {pod.delivery_photos.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {pod.delivery_photos.map((photo, index) => (
                      <a
                        key={index}
                        href={photo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200 dark:border-white/10 hover:border-green-500 dark:hover:border-green-400 transition-all hover:shadow-lg"
                      >
                        <img
                          src={photo}
                          alt={`Ảnh giao hàng ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center">
                              <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/50 flex justify-between items-center">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">Tạo lúc:</span> {format(new Date(pod.created_at), 'PPpp', { locale: vi })}
          </div>
          <div className="flex gap-3">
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
    </div>
  );
}
