import axios from 'axios';
import type {
  VehicleStateData,
  NearestVehicle,
  VehicleRecommendation,
  GPSUpdateRequest,
  NearestVehiclesQuery,
  VehicleStateResponse,
} from '@/types/vehicle-state';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

// Create axios instance with cookie support
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Enable sending cookies (httpOnly token)
});

// Get all vehicle states
export async function getAllVehicleStates(): Promise<VehicleStateResponse> {
  const response = await api.get('/vehicles/states');
  return response.data;
}

// Get vehicle state by ID
export async function getVehicleState(vehicleId: string): Promise<VehicleStateData> {
  const response = await api.get(`/vehicles/${vehicleId}/state`);
  return response.data;
}

// Find nearest vehicles to a location
export async function findNearestVehicles(
  query: NearestVehiclesQuery
): Promise<{ vehicles: NearestVehicle[]; count: number; source: string }> {
  const params = new URLSearchParams();
  params.append('lat', query.lat.toString());
  params.append('lng', query.lng.toString());
  if (query.radius) params.append('radius', query.radius.toString());
  if (query.limit) params.append('limit', query.limit.toString());
  
  const response = await api.get(`/vehicles/nearest?${params.toString()}`);
  return response.data;
}

// Get recommended vehicles for a warehouse/request
export async function getRecommendedVehicles(
  warehouseId: string,
  requestId?: string
): Promise<{ vehicles: VehicleRecommendation[] }> {
  const params = new URLSearchParams();
  params.append('warehouse_id', warehouseId);
  if (requestId) params.append('request_id', requestId);
  
  const response = await api.get(`/vehicles/recommend?${params.toString()}`);
  return response.data;
}

// Update GPS location (for testing)
export async function updateGPS(data: GPSUpdateRequest): Promise<void> {
  await api.post('/vehicles/gps', data);
}

// Get vehicle statistics
export async function getVehicleStatistics(): Promise<{
  total: number;
  online: number;
  offline: number;
  by_state: Record<string, number>;
}> {
  const response = await api.get('/vehicles/statistics');
  return response.data;
}
