'use client';

import { Navigation, Clock, DollarSign, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

interface RouteMetricsCardProps {
  distance: number;
  duration: number;
  cost?: number;
  trafficLevel?: string;
  trafficDelay?: number;
  distanceDiff?: number;
  durationDiff?: number;
  costDiff?: number;
  showComparison?: boolean;
}

export default function RouteMetricsCard({
  distance,
  duration,
  cost,
  trafficLevel,
  trafficDelay = 0,
  distanceDiff,
  durationDiff,
  costDiff,
  showComparison = false,
}: RouteMetricsCardProps) {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatCurrency = (amount?: number) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getTrafficColor = (level?: string) => {
    switch (level) {
      case 'severe':
        return 'text-red-600 dark:text-red-400';
      case 'high':
        return 'text-orange-600 dark:text-orange-400';
      case 'medium':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'low':
        return 'text-green-600 dark:text-green-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  const DiffIndicator = ({ value, unit }: { value?: number; unit: string }) => {
    if (value === undefined || value === 0) return null;
    
    const isPositive = value > 0;
    return (
      <div className={`flex items-center gap-1 text-xs font-medium ${
        isPositive ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
      }`}>
        {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {Math.abs(value)}{unit}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-4 gap-4">
      {/* Distance */}
      <div className="bg-gray-50 dark:bg-black/50 rounded-xl p-4 border border-gray-200 dark:border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
            <Navigation className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Khoảng cách</span>
        </div>
        <p className="text-2xl font-bold text-black dark:text-white mb-1">
          {distance} km
        </p>
        {showComparison && <DiffIndicator value={distanceDiff} unit="km" />}
      </div>

      {/* Duration */}
      <div className="bg-gray-50 dark:bg-black/50 rounded-xl p-4 border border-gray-200 dark:border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
            <Clock className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Thời gian</span>
        </div>
        <p className="text-2xl font-bold text-black dark:text-white mb-1">
          {formatDuration(duration)}
        </p>
        {showComparison && <DiffIndicator value={durationDiff} unit="m" />}
      </div>

      {/* Cost */}
      <div className="bg-gray-50 dark:bg-black/50 rounded-xl p-4 border border-gray-200 dark:border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
            <DollarSign className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Chi phí</span>
        </div>
        <p className="text-lg font-bold text-black dark:text-white mb-1">
          {formatCurrency(cost)}
        </p>
        {showComparison && costDiff !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${
            costDiff > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
          }`}>
            {costDiff > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {formatCurrency(Math.abs(costDiff))}
          </div>
        )}
      </div>

      {/* Traffic */}
      <div className="bg-gray-50 dark:bg-black/50 rounded-xl p-4 border border-gray-200 dark:border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
            <AlertCircle className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Giao thông</span>
        </div>
        <p className={`text-lg font-bold mb-1 ${getTrafficColor(trafficLevel)}`}>
          {trafficLevel ? trafficLevel.charAt(0).toUpperCase() + trafficLevel.slice(1) : 'Bình thường'}
        </p>
        {trafficDelay > 0 && (
          <p className="text-xs text-gray-600 dark:text-gray-400">
            +{trafficDelay}m delay
          </p>
        )}
      </div>
    </div>
  );
}
