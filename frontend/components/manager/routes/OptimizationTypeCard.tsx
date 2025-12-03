'use client';

import { Zap, Minimize2, DollarSign, Scale } from 'lucide-react';

interface OptimizationTypeCardProps {
  type: 'fastest' | 'shortest' | 'cheapest' | 'balanced';
  selected: boolean;
  onClick: () => void;
}

export default function OptimizationTypeCard({ type, selected, onClick }: OptimizationTypeCardProps) {
  const config = {
    fastest: {
      icon: Zap,
      title: 'Nhanh nhất',
      description: 'Ưu tiên thời gian',
      color: 'blue',
      gradient: 'from-blue-500 to-cyan-500',
    },
    shortest: {
      icon: Minimize2,
      title: 'Ngắn nhất',
      description: 'Ưu tiên khoảng cách',
      color: 'green',
      gradient: 'from-green-500 to-emerald-500',
    },
    cheapest: {
      icon: DollarSign,
      title: 'Rẻ nhất',
      description: 'Ưu tiên chi phí',
      color: 'yellow',
      gradient: 'from-yellow-500 to-orange-500',
    },
    balanced: {
      icon: Scale,
      title: 'Cân bằng',
      description: 'Tối ưu tổng thể',
      color: 'purple',
      gradient: 'from-purple-500 to-pink-500',
    },
  };

  const cfg = config[type];
  const Icon = cfg.icon;

  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl p-6 transition-all ${
        selected
          ? `bg-gradient-to-br ${cfg.gradient} text-white shadow-lg scale-105 ring-4 ring-${cfg.color}-500/20`
          : 'bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 hover:shadow-md'
      }`}
    >
      {/* Background Pattern */}
      {selected && (
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}></div>
        </div>
      )}

      <div className="relative">
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${
          selected
            ? 'bg-white/20'
            : `bg-${cfg.color}-100 dark:bg-${cfg.color}-900/30`
        }`}>
          <Icon className={`w-6 h-6 ${
            selected
              ? 'text-white'
              : `text-${cfg.color}-600 dark:text-${cfg.color}-400`
          }`} />
        </div>

        <h3 className={`text-lg font-bold mb-1 ${
          selected
            ? 'text-white'
            : 'text-black dark:text-white'
        }`}>
          {cfg.title}
        </h3>

        <p className={`text-sm ${
          selected
            ? 'text-white/80'
            : 'text-gray-600 dark:text-gray-400'
        }`}>
          {cfg.description}
        </p>

        {selected && (
          <div className="absolute top-4 right-4">
            <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <svg className={`w-4 h-4 text-${cfg.color}-600`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>
    </button>
  );
}
