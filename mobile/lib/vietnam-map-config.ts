/**
 * Vietnam Map Configuration for React Native Maps
 * Restricts map display to Vietnam mainland territory
 */

export const VIETNAM_BOUNDS = {
  // Southwest corner (southernmost, westernmost point)
  southwest: {
    latitude: 8.5,
    longitude: 102.1,
  },
  // Northeast corner (northernmost, easternmost point)
  northeast: {
    latitude: 23.4,
    longitude: 109.5,
  },
}

export const VIETNAM_CENTER = {
  latitude: 16.0, // Near Da Nang
  longitude: 106.0,
}

export const ZOOM_LEVELS = {
  min: 5,
  max: 19,
  country: 6, // View entire Vietnam
  region: 8, // View region (North/Central/South)
  province: 10, // View province
  city: 12, // View city
  district: 14, // View district
  street: 16, // View street level
  building: 18, // View building level
}

/**
 * Default region for React Native Maps
 */
export const DEFAULT_REGION = {
  latitude: VIETNAM_CENTER.latitude,
  longitude: VIETNAM_CENTER.longitude,
  latitudeDelta: 15, // Covers entire Vietnam (north to south ~15 degrees)
  longitudeDelta: 8, // Covers entire Vietnam (west to east ~8 degrees)
}

/**
 * Check if coordinates are within Vietnam bounds
 */
export function isInVietnam(latitude: number, longitude: number): boolean {
  return (
    latitude >= VIETNAM_BOUNDS.southwest.latitude &&
    latitude <= VIETNAM_BOUNDS.northeast.latitude &&
    longitude >= VIETNAM_BOUNDS.southwest.longitude &&
    longitude <= VIETNAM_BOUNDS.northeast.longitude
  )
}

/**
 * Clamp coordinates to Vietnam bounds
 */
export function clampToVietnam(latitude: number, longitude: number): {
  latitude: number
  longitude: number
} {
  return {
    latitude: Math.max(
      VIETNAM_BOUNDS.southwest.latitude,
      Math.min(VIETNAM_BOUNDS.northeast.latitude, latitude)
    ),
    longitude: Math.max(
      VIETNAM_BOUNDS.southwest.longitude,
      Math.min(VIETNAM_BOUNDS.northeast.longitude, longitude)
    ),
  }
}

/**
 * Major cities in Vietnam for quick navigation
 */
export const MAJOR_CITIES = {
  hanoi: { latitude: 21.0285, longitude: 105.8542, name: 'Hà Nội' },
  hochiminh: { latitude: 10.8231, longitude: 106.6297, name: 'TP. Hồ Chí Minh' },
  danang: { latitude: 16.0544, longitude: 108.2022, name: 'Đà Nẵng' },
  haiphong: { latitude: 20.8449, longitude: 106.6881, name: 'Hải Phòng' },
  cantho: { latitude: 10.0452, longitude: 105.7469, name: 'Cần Thơ' },
  nhatrang: { latitude: 12.2388, longitude: 109.1967, name: 'Nha Trang' },
  hue: { latitude: 16.4637, longitude: 107.5909, name: 'Huế' },
  vungtau: { latitude: 10.3460, longitude: 107.0843, name: 'Vũng Tàu' },
}
