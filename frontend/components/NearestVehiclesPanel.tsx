'use client';

import React, { useState, useEffect } from 'react';
import VehicleStateBadge from './VehicleStateBadge';
import { findNearestVehicles } from '@/services/vehicleStateService';
import type { NearestVehicle } from '@/types/vehicle-state';

interface NearestVehiclesPanelProps {
  warehouseLat: number;
  warehouseLng: number;
  warehouseName: string;
  radius?: number;
  limit?: number;
  onSelectVehicle?: (vehicleId: string) => void;
}

export default function NearestVehiclesPanel({
  warehouseLat,
  warehouseLng,
  warehouseName,
  radius = 10,
  limit = 10,
  onSelectVehicle,
}: NearestVehiclesPanelProps) {
  const [vehicles, setVehicles] = useState<NearestVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNearestVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await findNearestVehicles({
        lat: warehouseLat,
        lng: warehouseLng,
        radius,
        limit,
      });
      
      setVehicles(result.vehicles || []);
    } catch (err: any) {
      console.error('Failed to load nearest vehicles:', err);
      setError(err.response?.data?.error || 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNearestVehicles();
  }, [warehouseLat, warehouseLng, radius, limit]);

  // Calculate ETA (simple estimation: distance / 30 km/h average speed)
  const calculateETA = (distanceKm: number): number => {
    const avgSpeedKmh = 30;
    return Math.round((distanceKm / avgSpeedKmh) * 60); // minutes
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Nearest Vehicles
        </h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Nearest Vehicles
        </h3>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Nearest Vehicles
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Within {radius} km of {warehouseName}
            </p>
          </div>
          <button
            onClick={loadNearestVehicles}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {vehicles.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No vehicles found within {radius} km</p>
          </div>
        ) : (
          vehicles.map((vehicle, index) => {
            const eta = calculateETA(vehicle.distance);
            const isRecommended = index === 0 && vehicle.current_state === 'idle';
            
            return (
              <div
                key={vehicle.vehicle_id}
                className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  isRecommended ? 'bg-blue-50 dark:bg-blue-900/10' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-lg font-semibold text-gray-900 dark:text-white">
                        {vehicle.license_plate}
                      </span>
                      <VehicleStateBadge state={vehicle.current_state} size="sm" />
                      {isRecommended && (
                        <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 text-xs font-medium rounded-full flex items-center gap-1">
                          ⭐ Recommended
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{vehicle.distance.toFixed(1)} km away</span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>ETA: ~{eta} min</span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        <span>{vehicle.speed.toFixed(0)} km/h</span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                        <span>Heading: {vehicle.heading.toFixed(0)}°</span>
                      </div>
                    </div>
                  </div>
                  
                  {onSelectVehicle && vehicle.is_available && (
                    <button
                      onClick={() => onSelectVehicle(vehicle.vehicle_id)}
                      className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                    >
                      Select
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {vehicles.length > 0 && (
        <div className="p-4 bg-gray-50 dark:bg-gray-700/50 text-sm text-gray-600 dark:text-gray-400 text-center">
          Showing {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} • 
          Updated {new Date().toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}
