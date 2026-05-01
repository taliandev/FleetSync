// Vehicle State Types

export type VehicleState = 
  | 'idle' 
  | 'assigned' 
  | 'moving' 
  | 'loading' 
  | 'unloading' 
  | 'offline';

export type GeofenceStatus = 'inside' | 'outside' | 'unknown';

export interface VehicleLocation {
  vehicle_id: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  accuracy: number;
  updated_at: string;
}

export interface VehicleStateData {
  vehicle_id: string;
  license_plate: string;
  current_state: VehicleState;
  state_changed_at: string;
  
  // Location
  lat?: number;
  lng?: number;
  speed?: number;
  heading?: number;
  
  // Status
  is_online: boolean;
  minutes_since_gps: number;
  last_gps_at?: string;
  
  // Geofence
  geofence_status: GeofenceStatus;
  current_warehouse_id?: string;
  current_warehouse?: {
    id: string;
    name: string;
    code: string;
  };
  
  // Trip
  current_trip_id?: string;
  current_trip_code?: string;
}

export interface NearestVehicle extends VehicleLocation {
  license_plate: string;
  current_state: VehicleState;
  distance: number; // km
  eta?: number; // minutes
  is_available: boolean;
}

export interface VehicleRecommendation {
  vehicle_id: string;
  license_plate: string;
  distance: number;
  eta: number;
  current_state: VehicleState;
  score: number;
  recommended: boolean;
  capacity?: number;
  current_load?: number;
}

export interface GPSUpdateRequest {
  vehicle_id: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  accuracy: number;
  timestamp: string;
}

export interface NearestVehiclesQuery {
  lat: number;
  lng: number;
  radius?: number; // km, default 10
  limit?: number; // default 10
  state_filter?: VehicleState[];
}

export interface VehicleStateResponse {
  vehicles: VehicleStateData[];
  count: number;
  online_count: number;
  offline_count: number;
}
