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

// Incidents API
export const getIncidents = async (params?: { trip_id?: string; status?: string }) => {
  const response = await api.get('/incidents', { params })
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

