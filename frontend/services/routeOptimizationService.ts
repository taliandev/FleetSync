import axios from 'axios';
import {
  RouteOptimization,
  AlternativeRoute,
  TrafficIncident,
  RouteWaypoint,
  OptimizeRouteRequest,
  RerouteRequest,
  RouteOptimizationResponse,
  RouteComparisonResponse,
} from '@/types/route-optimization';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  let token = '';
  try {
    token = localStorage.getItem('token') || '';
    if (!token) {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        token = parsed?.state?.token || '';
      }
    }
  } catch {}

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const routeOptimizationService = {
  // Optimize route
  optimizeRoute: async (request: OptimizeRouteRequest): Promise<RouteOptimizationResponse> => {
    const response = await api.post('/routes/optimize', request);
    return response.data;
  },

  // Get alternative routes
  getAlternativeRoutes: async (routeId: string): Promise<AlternativeRoute[]> => {
    const response = await api.get(`/routes/${routeId}/alternatives`);
    return response.data;
  },

  // Compare routes
  compareRoutes: async (routeId: string): Promise<RouteComparisonResponse> => {
    const response = await api.post('/routes/compare', { route_id: routeId });
    return response.data;
  },

  // Get waypoints
  getWaypoints: async (routeId: string): Promise<RouteWaypoint[]> => {
    const response = await api.get(`/routes/${routeId}/waypoints`);
    return response.data;
  },

  // Traffic incidents
  getTrafficIncidents: async (status?: string): Promise<TrafficIncident[]> => {
    const response = await api.get('/traffic/incidents', {
      params: { status },
    });
    return response.data;
  },

  reportIncident: async (incident: Partial<TrafficIncident>): Promise<TrafficIncident> => {
    const response = await api.post('/traffic/incidents', incident);
    return response.data;
  },

  // Apply optimization
  applyOptimization: async (
    routeId: string,
    alternativeId: string,
    distance: number,
    duration: number,
    cost: number
  ): Promise<any> => {
    const response = await api.post(`/routes/${routeId}/apply-optimization`, {
      alternative_id: alternativeId,
      distance: distance,
      duration: duration,
      cost: cost,
    });
    return response.data;
  },

  // Re-routing
  rerouteTrip: async (request: RerouteRequest): Promise<any> => {
    const response = await api.post(`/trips/${request.trip_id}/reroute`, request);
    return response.data;
  },

  getReroutingHistory: async (tripId: string): Promise<any[]> => {
    const response = await api.get(`/trips/${tripId}/rerouting-history`);
    return response.data;
  },
};
