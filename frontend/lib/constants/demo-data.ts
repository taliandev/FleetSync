/**
 * Demo Data Constants
 * Centralized demo data for landing page components
 */

export const DEMO_VEHICLES = [
  { id: 1, lat: 21.0285, lng: 105.8542, name: 'Hà Nội', speed: 45, active: true },
  { id: 2, lat: 16.0544, lng: 108.2022, name: 'Đà Nẵng', speed: 60, active: true },
  { id: 3, lat: 10.8231, lng: 106.6297, name: 'TP.HCM', speed: 35, active: true },
  { id: 4, lat: 12.2388, lng: 109.1967, name: 'Nha Trang', speed: 0, active: false },
  { id: 5, lat: 20.8449, lng: 106.6881, name: 'Hải Phòng', speed: 50, active: true },
  { id: 6, lat: 11.9404, lng: 108.4583, name: 'Đà Lạt', speed: 40, active: true },
  { id: 7, lat: 15.8801, lng: 108.3380, name: 'Quảng Ngãi', speed: 0, active: false },
  { id: 8, lat: 13.7563, lng: 109.2177, name: 'Quy Nhơn', speed: 55, active: true },
] as const

export type DemoVehicle = typeof DEMO_VEHICLES[number]

// Stats for demo sections
export const DEMO_STATS = {
  activeVehicles: 6,
  idleVehicles: 2,
  totalVehicles: 8,
} as const

// Company stats for hero section
export const COMPANY_STATS = {
  vehiclesTracked: '500+',
  companies: '50+',
  uptime: '99.9%',
} as const
