// Vietnam map configuration for Leaflet

export const VIETNAM_CENTER: [number, number] = [16.0544, 108.2022] // Central Vietnam

export const VIETNAM_BOUNDS: [[number, number], [number, number]] = [
  [8.1790665, 102.14441], // Southwest corner
  [23.393395, 109.46925]  // Northeast corner
]

export const ZOOM_LEVELS = {
  min: 5,        // Minimum zoom (wider view)
  max: 18,       // Maximum zoom (closest view)
  country: 6,    // View entire Vietnam
  region: 8,     // View region (North/Central/South)
  city: 10,      // View city
  district: 12,  // View district
  street: 15,    // View street level
  building: 18   // View building level
}

export const DEFAULT_ZOOM = ZOOM_LEVELS.country
