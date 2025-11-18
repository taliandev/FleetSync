import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'
const WS_URL = API_URL.replace(/^http/, 'ws')

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests
api.interceptors.request.use((config) => {
  let token = ''
  try {
    token = localStorage.getItem('token') || ''
    if (!token) {
      const stored = localStorage.getItem('auth-storage')
      if (stored) {
        const parsed = JSON.parse(stored)
        token = parsed?.state?.token || ''
      }
    }
  } catch {}

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const login = async (credentials: { email: string; password: string }) => {
  const response = await api.post('/auth/login', credentials)
  return response.data
}

export const getProfile = async () => {
  const response = await api.get('/auth/profile')
  return response.data
}

// Trips API
export const getTrips = async (params?: { status?: string; driver_id?: string }) => {
  const response = await api.get('/trips', { params })
  return response.data
}

export const getTrip = async (id: string) => {
  const response = await api.get(`/trips/${id}`)
  return response.data
}

export const createTrip = async (data: any) => {
  const response = await api.post('/trips', data)
  return response.data
}

export const updateTripStatus = async (id: string, status: string) => {
  const response = await api.patch(`/trips/${id}/status`, { status })
  return response.data
}

export const cancelTrip = async (id: string) => {
  const response = await api.patch(`/trips/${id}/status`, { status: 'cancelled' })
  return response.data
}

export const updateTrip = async (id: string, data: any) => {
  const response = await api.put(`/trips/${id}`, data)
  return response.data
}

export const deleteTrip = async (id: string) => {
  const response = await api.delete(`/trips/${id}`)
  return response.data
}

// GPS API
export const createGPSLocation = async (data: any) => {
  const response = await api.post('/gps/locations', data)
  return response.data
}

export const getTripLocations = async (tripId: string) => {
  const response = await api.get(`/gps/trips/${tripId}/locations`)
  return response.data
}

export const getTripLastLocation = async (tripId: string) => {
  const response = await api.get(`/trips/${tripId}/last-location`)
  return response.data
}

// Users API
export const getUsers = async (params?: { role?: string; status?: string }) => {
  const response = await api.get('/users', { params })
  return response.data
}

export const getUser = async (id: string) => {
  const response = await api.get(`/users/${id}`)
  return response.data
}

export const createUser = async (data: {
  email: string
  password: string
  full_name: string
  phone?: string
  role: 'admin' | 'manager' | 'driver'
}) => {
  const response = await api.post('/users', data)
  return response.data
}

export const updateUser = async (id: string, data: {
  full_name?: string
  phone?: string
  role?: string
  status?: string
}) => {
  const response = await api.put(`/users/${id}`, data)
  return response.data
}

export const deleteUser = async (id: string) => {
  const response = await api.delete(`/users/${id}`)
  return response.data
}

// Vehicles API
export const getVehicles = async (params?: { status?: string }) => {
  const response = await api.get('/vehicles', { params })
  return response.data
}

export const getVehicle = async (id: string) => {
  const response = await api.get(`/vehicles/${id}`)
  return response.data
}

export const createVehicle = async (data: {
  license_plate: string
  vehicle_type: string
  payload_capacity: number
}) => {
  const response = await api.post('/vehicles', data)
  return response.data
}

export const updateVehicle = async (id: string, data: {
  license_plate?: string
  vehicle_type?: string
  payload_capacity?: number
  status?: string
}) => {
  const response = await api.put(`/vehicles/${id}`, data)
  return response.data
}

export const deleteVehicle = async (id: string) => {
  const response = await api.delete(`/vehicles/${id}`)
  return response.data
}

export const getVehicleDrivers = async (vehicleId: string) => {
  const response = await api.get(`/vehicles/${vehicleId}/drivers`)
  return response.data
}

export const assignDriverToVehicle = async (vehicleId: string, data: {
  driver_id: string
  role: string
}) => {
  const response = await api.post(`/vehicles/${vehicleId}/drivers`, data)
  return response.data
}

export const unassignDriverFromVehicle = async (vehicleId: string, driverId: string) => {
  const response = await api.delete(`/vehicles/${vehicleId}/drivers/${driverId}`)
  return response.data
}

// Drivers API
export const getDrivers = async (params?: { status?: string; license_type?: string }) => {
  const response = await api.get('/drivers', { params })
  return response.data
}

export const getDriver = async (id: string) => {
  const response = await api.get(`/drivers/${id}`)
  return response.data
}

export const createDriver = async (data: {
  full_name: string
  phone: string
  license_number: string
  license_type: string
  date_of_birth?: string
  address?: string
  emergency_contact?: string
  hire_date?: string
}) => {
  const response = await api.post('/drivers', data)
  return response.data
}

export const updateDriver = async (id: string, data: {
  full_name?: string
  phone?: string
  license_number?: string
  license_type?: string
  status?: string
  date_of_birth?: string
  address?: string
  emergency_contact?: string
}) => {
  const response = await api.put(`/drivers/${id}`, data)
  return response.data
}

export const deleteDriver = async (id: string) => {
  const response = await api.delete(`/drivers/${id}`)
  return response.data
}

// Fuel Management API
export const getFuelRecords = async (params?: {
  vehicle_id?: string
  driver_id?: string
  record_type?: string
  start_date?: string
  end_date?: string
}) => {
  const response = await api.get('/fuel/records', { params })
  return response.data
}

export const createRefuel = async (data: {
  vehicle_id: string
  driver_id?: string
  trip_id?: string
  fuel_amount: number
  fuel_cost: number
  station_name?: string
  station_location?: string
  receipt_url?: string
  odometer_reading: number
  notes?: string
  recorded_at?: string
}) => {
  const response = await api.post('/fuel/refuel', data)
  return response.data
}

export const deleteFuelRecord = async (id: string) => {
  const response = await api.delete(`/fuel/records/${id}`)
  return response.data
}

export const getFuelStatistics = async (params?: {
  vehicle_id?: string
  start_date?: string
  end_date?: string
}) => {
  const response = await api.get('/fuel/statistics', { params })
  return response.data
}

export const getVehicleFuelStatus = async (vehicleId: string) => {
  const response = await api.get(`/vehicles/${vehicleId}/fuel-status`)
  return response.data
}


// Warehouses API
export const getWarehouses = async (params?: { status?: string }) => {
  const response = await api.get('/warehouses', { params })
  return response.data
}

export const getWarehouse = async (id: string) => {
  const response = await api.get(`/warehouses/${id}`)
  return response.data
}

export const createWarehouse = async (data: {
  name: string
  code: string
  address: string
  latitude: number
  longitude: number
  contact_person?: string
  contact_phone?: string
}) => {
  const response = await api.post('/warehouses', data)
  return response.data
}

export const updateWarehouse = async (id: string, data: {
  name?: string
  address?: string
  latitude?: number
  longitude?: number
  contact_person?: string
  contact_phone?: string
  status?: string
}) => {
  const response = await api.put(`/warehouses/${id}`, data)
  return response.data
}

export const deleteWarehouse = async (id: string) => {
  const response = await api.delete(`/warehouses/${id}`)
  return response.data
}

// Routes API
export const getRoutes = async (params?: { status?: string; route_type?: string }) => {
  const response = await api.get('/routes', { params })
  return response.data
}

export const getRoute = async (id: string) => {
  const response = await api.get(`/routes/${id}`)
  return response.data
}

export const createRoute = async (data: {
  name: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  waypoints?: any[]
  polyline?: string
  estimated_time?: number
  distance?: number
  route_type: string
  notes?: string
}) => {
  const response = await api.post('/routes', data)
  return response.data
}

export const updateRoute = async (id: string, data: {
  name?: string
  status?: string
  notes?: string
}) => {
  const response = await api.put(`/routes/${id}`, data)
  return response.data
}

export const deleteRoute = async (id: string) => {
  const response = await api.delete(`/routes/${id}`)
  return response.data
}

// Incidents API
export const getIncidents = async (params?: { trip_id?: string; status?: string }) => {
  const response = await api.get('/incidents', { params })
  return response.data
}

export const getIncident = async (id: string) => {
  const response = await api.get(`/incidents/${id}`)
  return response.data
}

export const createIncident = async (data: {
  trip_id?: string
  incident_type: string
  severity?: string
  location: { lat: number; lng: number; address?: string }
  description?: string
  photo_urls?: string[]
}) => {
  const response = await api.post('/incidents', data)
  return response.data
}

export const updateIncident = async (
  id: string,
  data: {
    status?: string
    severity?: string
    description?: string
    resolution_notes?: string
  }
) => {
  const response = await api.put(`/incidents/${id}`, data)
  return response.data
}

export const resolveIncident = async (id: string, resolution_notes: string) => {
  const response = await api.post(`/incidents/${id}/resolve`, { resolution_notes })
  return response.data
}

// Notifications API
export const getNotifications = async (params?: { unread?: boolean }) => {
  const response = await api.get('/notifications', { params: params?.unread ? { unread: 'true' } : {} })
  return response.data
}

export const markNotificationAsRead = async (id: string) => {
  const response = await api.patch(`/notifications/${id}/read`)
  return response.data
}

export const markAllNotificationsAsRead = async () => {
  const response = await api.post('/notifications/read-all')
  return response.data
}

export default api

export { API_URL, WS_URL }

