export interface RouteWaypoint {
  id: string
  route_id: string
  sequence_order: number
  location_name: string
  latitude: number
  longitude: number
  stop_type: 'pickup' | 'delivery' | 'rest' | 'fuel' | 'checkpoint'
  estimated_duration?: number
  notes?: string
  arrival_time_window_start?: string
  arrival_time_window_end?: string
  created_at: string
  updated_at: string
}

export interface RouteOptimization {
  id: string
  route_id: string
  optimization_type: 'fastest' | 'shortest' | 'cheapest' | 'balanced'
  total_distance: number
  total_duration: number
  estimated_fuel_cost?: number
  estimated_toll_cost?: number
  total_cost?: number
  polyline: string
  waypoints_order: string[]
  traffic_level?: 'low' | 'medium' | 'high' | 'severe'
  traffic_delay_minutes: number
  calculated_at: string
  is_active: boolean
  created_at: string
}

export interface AlternativeRoute {
  id: string
  original_route_id: string
  optimization_id?: string
  route_name: string
  description?: string
  distance: number
  duration: number
  estimated_cost?: number
  distance_difference?: number
  duration_difference?: number
  cost_difference?: number
  polyline: string
  waypoints: string[]
  advantages: string[]
  disadvantages: string[]
  rank?: number
  score?: number
  created_at: string
}

export interface TrafficIncident {
  id: string
  latitude: number
  longitude: number
  location_description?: string
  incident_type: 'accident' | 'construction' | 'road_closure' | 'heavy_traffic' | 'weather' | 'event' | 'other'
  severity: 'low' | 'medium' | 'high' | 'critical'
  affected_routes: string[]
  estimated_delay_minutes?: number
  status: 'active' | 'resolved' | 'expired'
  start_time: string
  end_time?: string
  source?: string
  reported_by?: string
  created_at: string
  updated_at: string
}

export interface RouteReroutingHistory {
  id: string
  trip_id: string
  original_route_id?: string
  new_route_id?: string
  reason: 'traffic' | 'incident' | 'driver_request' | 'optimization' | 'emergency' | 'customer_request' | 'other'
  reason_details?: string
  incident_id?: string
  original_distance?: number
  new_distance?: number
  original_duration?: number
  new_duration?: number
  time_saved?: number
  decided_by?: string
  auto_rerouted: boolean
  created_at: string
}

// Request types
export interface OptimizeRouteRequest {
  route_id: string
  optimization_type: 'fastest' | 'shortest' | 'cheapest' | 'balanced'
  waypoints?: WaypointInput[]
  constraints?: RouteConstraints
}

export interface WaypointInput {
  location_name: string
  latitude: number
  longitude: number
  stop_type: 'pickup' | 'delivery' | 'rest' | 'fuel' | 'checkpoint'
  estimated_duration?: number
  notes?: string
  arrival_time_window_start?: string
  arrival_time_window_end?: string
}

export interface RouteConstraints {
  max_distance?: number
  max_duration?: number
  avoid_tolls: boolean
  avoid_highways: boolean
  preferred_arrival?: string
}

export interface RerouteRequest {
  trip_id: string
  reason: string
  reason_details?: string
  incident_id?: string
}

// Response types
export interface RouteOptimizationResponse {
  optimization: RouteOptimization
  waypoints: RouteWaypoint[]
  alternative_count: number
}

export interface RouteComparisonResponse {
  original: RouteOptimization
  alternatives: AlternativeRoute[]
  recommended?: AlternativeRoute
}
