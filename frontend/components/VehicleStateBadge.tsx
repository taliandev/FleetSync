import React from 'react';
import type { VehicleState } from '@/types/vehicle-state';

interface VehicleStateBadgeProps {
  state: VehicleState;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const stateConfig: Record<VehicleState, {
  label: string;
  color: string;
  bgColor: string;
  icon: string;
}> = {
  idle: {
    label: 'Idle',
    color: 'text-green-700 dark:text-green-400',
    bgColor: 'bg-green-100 dark:bg-green-900/30',
    icon: '🟢',
  },
  assigned: {
    label: 'Assigned',
    color: 'text-blue-700 dark:text-blue-400',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    icon: '🔵',
  },
  moving: {
    label: 'Moving',
    color: 'text-purple-700 dark:text-purple-400',
    bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    icon: '🟣',
  },
  loading: {
    label: 'Loading',
    color: 'text-amber-700 dark:text-amber-400',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    icon: '🟠',
  },
  unloading: {
    label: 'Unloading',
    color: 'text-orange-700 dark:text-orange-400',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    icon: '🟠',
  },
  offline: {
    label: 'Offline',
    color: 'text-red-700 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    icon: '🔴',
  },
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

export default function VehicleStateBadge({ 
  state, 
  size = 'md',
  showIcon = true 
}: VehicleStateBadgeProps) {
  const config = stateConfig[state];
  
  return (
    <span
      className={`
        inline-flex items-center gap-1 rounded-full font-medium
        ${config.color} ${config.bgColor} ${sizeClasses[size]}
      `}
    >
      {showIcon && <span>{config.icon}</span>}
      <span>{config.label}</span>
    </span>
  );
}

// Export helper function to get state color for map markers
export function getVehicleStateColor(state: VehicleState): string {
  const colors: Record<VehicleState, string> = {
    idle: '#10B981',      // green
    assigned: '#3B82F6',  // blue
    moving: '#8B5CF6',    // purple
    loading: '#F59E0B',   // amber
    unloading: '#F59E0B', // amber
    offline: '#EF4444',   // red
  };
  return colors[state];
}
