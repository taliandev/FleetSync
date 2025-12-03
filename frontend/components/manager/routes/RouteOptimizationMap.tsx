'use client';

import { useEffect, useRef, useState } from 'react';
import { RouteOptimization, AlternativeRoute } from '@/types/route-optimization';
import dynamic from 'next/dynamic';

interface RouteOptimizationMapProps {
  original: RouteOptimization;
  alternatives: AlternativeRoute[];
  recommended?: AlternativeRoute;
  selectedRouteId?: string;
  onRouteSelect?: (routeId: string) => void;
}

export default function RouteOptimizationMap({
  original,
  alternatives,
  recommended,
  selectedRouteId,
  onRouteSelect,
}: RouteOptimizationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !mapRef.current || mapInstanceRef.current) return;

    // Dynamic import to avoid SSR issues
    import('leaflet').then((L) => {

      try {
        // Initialize map centered on Vietnam
        const map = L.map(mapRef.current!).setView([16.0544, 108.2022], 6);

        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        mapInstanceRef.current = map;
        setLoading(false);

        // Demo coordinates (HCM to Da Nang)
        const origin = [10.8231, 106.6297] as [number, number]; // Ho Chi Minh City
        const destination = [16.0544, 108.2022] as [number, number]; // Da Nang

        // Add markers
        const startIcon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="background: #10B981; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">A</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const endIcon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="background: #EF4444; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">B</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        L.marker(origin, { icon: startIcon })
          .addTo(map)
          .bindPopup('<b>Điểm đi</b><br>TP. Hồ Chí Minh');

        L.marker(destination, { icon: endIcon })
          .addTo(map)
          .bindPopup('<b>Điểm đến</b><br>Đà Nẵng');

        // Draw original route (gray)
        const originalPath = [origin, destination];
        const originalPolyline = L.polyline(originalPath, {
          color: '#9CA3AF',
          weight: selectedRouteId === original.id ? 6 : 4,
          opacity: selectedRouteId === original.id ? 1 : 0.5,
        }).addTo(map);

        originalPolyline.on('click', () => {
          if (onRouteSelect) {
            onRouteSelect(original.id);
          }
        });

        originalPolyline.bindPopup(`
          <div style="min-width: 200px;">
            <b>Tuyến gốc</b><br>
            Khoảng cách: ${original.total_distance} km<br>
            Thời gian: ${Math.floor(original.total_duration / 60)}h ${original.total_duration % 60}m<br>
            Chi phí: ${original.total_cost?.toLocaleString()} VND
          </div>
        `);

        // Draw alternative routes with different colors and paths
        const colors = [
          { color: '#10B981', name: 'Fastest' },    // Green
          { color: '#3B82F6', name: 'Shortest' },   // Blue
          { color: '#F59E0B', name: 'Cheapest' },   // Orange
        ];

        alternatives.forEach((alt, index) => {
          const isSelected = selectedRouteId === alt.id;
          const isRecommended = recommended?.id === alt.id;
          const color = isRecommended ? '#10B981' : colors[index % colors.length].color;

          // Create slightly different paths for visual distinction
          const offset = (index + 1) * 0.3;
          const midLat = (origin[0] + destination[0]) / 2;
          const midLng = (origin[1] + destination[1]) / 2;
          
          const waypoint: [number, number] = [
            midLat + (index % 2 === 0 ? offset : -offset),
            midLng + (index % 2 === 0 ? -offset : offset)
          ];

          const altPath = [origin, waypoint, destination];
          const altPolyline = L.polyline(altPath, {
            color: color,
            weight: isSelected ? 6 : 4,
            opacity: isSelected ? 1 : 0.7,
          }).addTo(map);

          altPolyline.on('click', () => {
            if (onRouteSelect) {
              onRouteSelect(alt.id);
            }
          });

          altPolyline.bindPopup(`
            <div style="min-width: 200px;">
              <b>${alt.route_name}</b>
              ${isRecommended ? '<br><span style="color: #10B981;">⭐ Đề xuất</span>' : ''}
              <br>Khoảng cách: ${alt.distance} km
              <br>Thời gian: ${Math.floor(alt.duration / 60)}h ${alt.duration % 60}m
              <br>Chi phí: ${alt.estimated_cost?.toLocaleString()} VND
              ${alt.score ? `<br>Điểm: ${alt.score}/100` : ''}
            </div>
          `);
        });

        // Fit bounds to show all routes
        const bounds = L.latLngBounds([origin, destination]);
        map.fitBounds(bounds, { padding: [50, 50] });

      } catch (error) {
        console.error('Error initializing map:', error);
        setLoading(false);
      }
    }).catch((error) => {
      console.error('Failed to load Leaflet:', error);
      setLoading(false);
    });

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mounted, original, alternatives, recommended, selectedRouteId, onRouteSelect]);

  if (!mounted || loading) {
    return (
      <div className="w-full h-[600px] bg-gray-100 dark:bg-black/50 rounded-xl flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Đang tải bản đồ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div ref={mapRef} className="w-full h-[600px] rounded-xl overflow-hidden shadow-lg z-0" />
      
      {/* Map Legend */}
      <div className="absolute top-4 right-4 bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-4 max-w-xs z-[1000]">
        <h4 className="text-sm font-bold text-black dark:text-white mb-3">Chú thích</h4>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-1 bg-gray-400 rounded"></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">Tuyến gốc</span>
          </div>
          {recommended && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 bg-green-500 rounded"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">⭐ Đề xuất</span>
            </div>
          )}
          {alternatives.slice(0, 3).map((alt, index) => {
            const colors = ['#3B82F6', '#F59E0B', '#8B5CF6'];
            if (alt.id === recommended?.id) return null;
            return (
              <div key={alt.id} className="flex items-center gap-2">
                <div 
                  className="w-8 h-1 rounded" 
                  style={{ backgroundColor: colors[index % colors.length] }}
                ></div>
                <span className="text-xs text-gray-600 dark:text-gray-400 truncate">
                  {alt.route_name}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-white/10">
          <p className="text-xs text-gray-500 dark:text-gray-500">
            💡 Click vào tuyến đường để chọn
          </p>
        </div>
      </div>
    </div>
  );
}
