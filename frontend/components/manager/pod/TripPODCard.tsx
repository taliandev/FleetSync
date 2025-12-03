'use client';

import { useState, useEffect } from 'react';
import { getPODByTrip } from '@/lib/api';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CheckCircle, Clock, Package, FileText, Image, MapPin, User, Eye } from 'lucide-react';

interface TripPODCardProps {
  tripId: string;
  onViewDetails?: () => void;
}

export default function TripPODCard({ tripId, onViewDetails }: TripPODCardProps) {
  const [podData, setPodData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadPOD();
  }, [tripId]);

  const loadPOD = async () => {
    try {
      setLoading(true);
      setError(false);
      const data = await getPODByTrip(tripId);
      setPodData(data);
    } catch (err: any) {
      if (err.response?.status !== 404) {
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            <div className="flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-red-900 dark:text-red-300">Không thể tải dữ liệu POD</p>
            <p className="text-xs text-red-700 dark:text-red-400 mt-1">Vui lòng thử lại sau</p>
          </div>
        </div>
      </div>
    );
  }

  if (!podData) {
    return (
      <div className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl p-6">
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-8 h-8 text-gray-400 dark:text-gray-600" />
          </div>
          <h3 className="text-sm font-semibold text-black dark:text-white mb-1">
            Chưa có chứng từ giao hàng
          </h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            POD sẽ được tạo khi tài xế bắt đầu lấy hàng
          </p>
        </div>
      </div>
    );
  }

  const { pod, cargo_verifications } = podData;
  const isCompleted = !!pod.delivery_timestamp;
  const isInTransit = !!pod.loading_timestamp && !pod.delivery_timestamp;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gradient-to-r from-blue-50 to-transparent dark:from-blue-900/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-black dark:text-white">
                Chứng từ giao hàng
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Proof of Delivery
              </p>
            </div>
          </div>
          {isCompleted ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400">
              <CheckCircle className="w-3 h-3" />
              Hoàn thành
            </span>
          ) : isInTransit ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400">
              <Clock className="w-3 h-3 animate-pulse" />
              Đang vận chuyển
            </span>
          ) : null}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Loading Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${pod.loading_timestamp ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-700'}`}></div>
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Lấy hàng
            </h4>
          </div>
          {pod.loading_timestamp ? (
            <div className="pl-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-gray-400" />
                <span className="text-black dark:text-white font-medium">
                  {format(new Date(pod.loading_timestamp), 'PPp', { locale: vi })}
                </span>
              </div>
              {pod.loading_location_lat && pod.loading_location_lng && (
                <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <MapPin className="w-3 h-3" />
                  <span>{pod.loading_location_lat.toFixed(6)}, {pod.loading_location_lng.toFixed(6)}</span>
                </div>
              )}
              {pod.sender_name && (
                <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <User className="w-3 h-3" />
                  <span>Quản lý kho: {pod.sender_name}</span>
                  {pod.sender_position && <span className="text-gray-400">• {pod.sender_position}</span>}
                </div>
              )}
              <div className="flex items-center gap-3 text-xs">
                {pod.loading_photos && pod.loading_photos.length > 0 && (
                  <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                    <Image className="w-3 h-3" />
                    <span>{pod.loading_photos.length} ảnh</span>
                  </div>
                )}
                {cargo_verifications && cargo_verifications.filter((v: any) => v.scan_type === 'loading').length > 0 && (
                  <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                    <Package className="w-3 h-3" />
                    <span>{cargo_verifications.filter((v: any) => v.scan_type === 'loading').length} đã quét</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="pl-4 text-sm text-gray-400 dark:text-gray-600">Chưa bắt đầu</p>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200 dark:border-white/10"></div>

        {/* Delivery Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${pod.delivery_timestamp ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-700'}`}></div>
            <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
              Giao hàng
            </h4>
          </div>
          {pod.delivery_timestamp ? (
            <div className="pl-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-black dark:text-white font-medium">
                  {format(new Date(pod.delivery_timestamp), 'PPp', { locale: vi })}
                </span>
              </div>
              {pod.recipient_name && (
                <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <User className="w-3 h-3" />
                  <span>Người nhận: {pod.recipient_name}</span>
                  {pod.recipient_position && <span className="text-gray-400">• {pod.recipient_position}</span>}
                </div>
              )}
              <div className="flex items-center gap-3 text-xs">
                {pod.delivery_photos && pod.delivery_photos.length > 0 && (
                  <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                    <Image className="w-3 h-3" />
                    <span>{pod.delivery_photos.length} ảnh</span>
                  </div>
                )}
                {pod.recipient_signature && (
                  <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <CheckCircle className="w-3 h-3" />
                    <span>Đã ký</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="pl-4 text-sm text-gray-400 dark:text-gray-600">Chờ xử lý</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-50 dark:bg-black/50 border-t border-gray-200 dark:border-white/10 flex justify-between items-center">
        <div className="text-xs text-gray-600 dark:text-gray-400">
          Tạo lúc: {format(new Date(pod.created_at), 'dd/MM/yyyy HH:mm', { locale: vi })}
        </div>
        {onViewDetails && (
          <button
            onClick={onViewDetails}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
            Xem chi tiết
          </button>
        )}
      </div>
    </div>
  );
}
