/**
 * Route Tracking Utilities
 * - Decode polyline
 * - Check if off-route
 * - Calculate ETA
 * - Find nearest point on route
 */

export interface Location {
  latitude: number;
  longitude: number;
}

/**
 * Decode Google's encoded polyline format
 */
export function decodePolyline(encoded: string): Location[] {
  const points: Location[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b: number;

    // Decode latitude
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    result = 0;
    shift = 0;

    // Decode longitude
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }

  return points;
}

/**
 * Calculate distance between two points (Haversine formula)
 * Returns distance in meters
 */
export function calculateDistance(
  point1: Location,
  point2: Location
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (point1.latitude * Math.PI) / 180;
  const φ2 = (point2.latitude * Math.PI) / 180;
  const Δφ = ((point2.latitude - point1.latitude) * Math.PI) / 180;
  const Δλ = ((point2.longitude - point1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Find nearest point on route to current location
 * Returns { point, index, distance }
 */
export function findNearestPointOnRoute(
  currentLocation: Location,
  routePoints: Location[]
): { point: Location; index: number; distance: number } {
  let minDistance = Infinity;
  let nearestPoint = routePoints[0];
  let nearestIndex = 0;

  for (let i = 0; i < routePoints.length; i++) {
    const distance = calculateDistance(currentLocation, routePoints[i]);
    if (distance < minDistance) {
      minDistance = distance;
      nearestPoint = routePoints[i];
      nearestIndex = i;
    }
  }

  return {
    point: nearestPoint,
    index: nearestIndex,
    distance: minDistance,
  };
}

/**
 * Check if driver is off-route
 * Returns { isOffRoute, distance, nearestPoint }
 */
export function checkOffRoute(
  currentLocation: Location,
  routePoints: Location[],
  threshold: number = 500 // meters
): {
  isOffRoute: boolean;
  distance: number;
  nearestPoint: Location;
  nearestIndex: number;
} {
  const nearest = findNearestPointOnRoute(currentLocation, routePoints);

  return {
    isOffRoute: nearest.distance > threshold,
    distance: nearest.distance,
    nearestPoint: nearest.point,
    nearestIndex: nearest.index,
  };
}

/**
 * Calculate remaining distance on route
 * Returns distance in meters
 */
export function calculateRemainingDistance(
  currentIndex: number,
  routePoints: Location[]
): number {
  let totalDistance = 0;

  for (let i = currentIndex; i < routePoints.length - 1; i++) {
    totalDistance += calculateDistance(routePoints[i], routePoints[i + 1]);
  }

  return totalDistance;
}

/**
 * Calculate ETA based on current position and average speed
 * Returns ETA in minutes
 */
export function calculateETA(
  currentLocation: Location,
  routePoints: Location[],
  averageSpeedKmh: number = 40
): {
  etaMinutes: number;
  remainingKm: number;
  arrivalTime: Date;
} {
  const nearest = findNearestPointOnRoute(currentLocation, routePoints);
  const remainingMeters = calculateRemainingDistance(
    nearest.index,
    routePoints
  );
  const remainingKm = remainingMeters / 1000;

  // Calculate ETA
  const etaHours = remainingKm / averageSpeedKmh;
  const etaMinutes = Math.round(etaHours * 60);

  // Calculate arrival time
  const arrivalTime = new Date();
  arrivalTime.setMinutes(arrivalTime.getMinutes() + etaMinutes);

  return {
    etaMinutes,
    remainingKm: Math.round(remainingKm * 10) / 10,
    arrivalTime,
  };
}

/**
 * Calculate path distance (sum of all segments)
 * Returns distance in kilometers
 */
export function calculatePathDistance(points: Location[]): number {
  let totalMeters = 0;

  for (let i = 0; i < points.length - 1; i++) {
    totalMeters += calculateDistance(points[i], points[i + 1]);
  }

  return totalMeters / 1000; // Convert to km
}

/**
 * Format distance for display
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Format duration for display
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Get off-route severity level
 */
export function getOffRouteSeverity(
  distance: number
): 'none' | 'warning' | 'danger' {
  if (distance < 500) return 'none';
  if (distance < 1000) return 'warning';
  return 'danger';
}

/**
 * Calculate average speed from GPS points
 * Returns speed in km/h
 */
export function calculateAverageSpeed(
  gpsPoints: Array<Location & { timestamp: string }>
): number {
  if (gpsPoints.length < 2) return 0;

  const totalDistance = calculatePathDistance(gpsPoints);
  const firstTime = new Date(gpsPoints[0].timestamp).getTime();
  const lastTime = new Date(gpsPoints[gpsPoints.length - 1].timestamp).getTime();
  const durationHours = (lastTime - firstTime) / (1000 * 60 * 60);

  if (durationHours === 0) return 0;

  return totalDistance / durationHours;
}
