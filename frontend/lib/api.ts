import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || ''
const WS_URL = API_URL.replace(/^http/, 'ws')

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Enable sending cookies with requests
})

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear user data from store
      localStorage.removeItem('auth-storage')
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

// ========================================
// COMPANIES API (Super Admin)
// ========================================

export interface Company {
  id: string
  name: string
  code: string
  business_type: string
  address: string
  phone: string
  email: string
  website?: string
  subscription_plan?: string
  subscription_status?: string
  subscription_starts_at?: string
  subscription_expires_at?: string
  logo_url?: string
  tax_id?: string
  status: 'active' | 'inactive' | 'suspended'
  created_at: string
  updated_at: string
}

export interface CompanyStats {
  total_warehouses: number
  total_vehicles: number
  total_drivers: number
  total_users: number
  active_trips: number
}

export const getCompanies = async (params?: { status?: string }) => {
  const response = await api.get('/companies', { params })
  return response.data
}

export const getCompany = async (id: string) => {
  const response = await api.get(`/companies/${id}`)
  return response.data
}

export const createCompany = async (data: {
  name: string
  code: string
  business_type: string
  address: string
  phone: string
  email: string
  website?: string
}) => {
  const response = await api.post('/companies', data)
  return response.data
}

export const updateCompany = async (id: string, data: Partial<Company>) => {
  const response = await api.put(`/companies/${id}`, data)
  return response.data
}

export const deleteCompany = async (id: string) => {
  const response = await api.delete(`/companies/${id}`)
  return response.data
}

export const getCompanyStats = async (id: string): Promise<CompanyStats> => {
  const response = await api.get(`/companies/${id}/stats`)
  return response.data
}

// Get stats for current user's company (Company Admin)
export const getMyCompanyStats = async (): Promise<CompanyStats> => {
  const response = await api.get('/company/stats')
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

export const approveRejection = async (id: string, approved: boolean, note?: string) => {
  const response = await api.post(`/trips/${id}/approve-rejection`, { approved, note })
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
  role: 'admin' | 'manager' | 'driver' | 'warehouse_manager' | 'company_admin' | 'dispatcher'
  company_id?: string
  warehouse_id?: string
}) => {
  const response = await api.post('/users', data)
  return response.data
}

export const updateUser = async (id: string, data: {
  full_name?: string
  phone?: string
  role?: string
  status?: string
  warehouse_id?: string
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
  region?: string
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

export const getWarehouseStats = async (id: string) => {
  const response = await api.get(`/warehouses/${id}/stats`)
  return response.data
}

// Warehouse Zones API
export const getWarehouseZones = async (warehouseId: string, params?: { status?: string; zone_type?: string }) => {
  const response = await api.get(`/warehouses/${warehouseId}/zones`, { params })
  return response.data
}

export const getWarehouseZone = async (id: string) => {
  const response = await api.get(`/warehouse-zones/${id}`)
  return response.data
}

export const createWarehouseZone = async (warehouseId: string, data: {
  zone_name: string
  zone_code: string
  zone_type: string
  capacity?: number
  current_usage?: number
  status?: string
  notes?: string
}) => {
  const response = await api.post(`/warehouses/${warehouseId}/zones`, data)
  return response.data
}

export const updateWarehouseZone = async (id: string, data: {
  zone_name?: string
  zone_type?: string
  capacity?: number
  current_usage?: number
  status?: string
  notes?: string
}) => {
  const response = await api.put(`/warehouse-zones/${id}`, data)
  return response.data
}

export const deleteWarehouseZone = async (id: string) => {
  const response = await api.delete(`/warehouse-zones/${id}`)
  return response.data
}

export const getWarehouseZoneStats = async (id: string) => {
  const response = await api.get(`/warehouse-zones/${id}/stats`)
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

export const resolveIncident = async (id: string, data: {
  resolution_notes: string
  actual_delay_minutes?: number
  cost_impact?: number
  customer_notified?: boolean
  insurance_claimed?: boolean
}) => {
  const response = await api.post(`/incidents/${id}/resolve`, data)
  return response.data
}

// Incident Enhanced APIs
export const acknowledgeIncident = async (id: string, data: {
  assigned_to?: string
  estimated_delay_minutes?: number
  notes?: string
}) => {
  const response = await api.post(`/incidents/${id}/acknowledge`, data)
  return response.data
}

export const escalateIncident = async (id: string, data: {
  escalated_to: string
  escalation_level: number
  reason: string
}) => {
  const response = await api.post(`/incidents/${id}/escalate`, data)
  return response.data
}

export const getIncidentActions = async (id: string) => {
  const response = await api.get(`/incidents/${id}/actions`)
  return response.data
}

export const createIncidentAction = async (id: string, data: {
  action_type: string
  description: string
  metadata?: any
}) => {
  const response = await api.post(`/incidents/${id}/actions`, data)
  return response.data
}

export const getIncidentResources = async (id: string) => {
  const response = await api.get(`/incidents/${id}/resources`)
  return response.data
}

export const dispatchResource = async (id: string, data: {
  resource_type: string
  resource_name?: string
  provider?: string
  contact_phone?: string
  estimated_cost?: number
  notes?: string
}) => {
  const response = await api.post(`/incidents/${id}/resources`, data)
  return response.data
}

export const updateResource = async (id: string, resourceId: string, data: {
  status?: string
  arrived_at?: string
  completed_at?: string
  actual_cost?: number
  notes?: string
}) => {
  const response = await api.put(`/incidents/${id}/resources/${resourceId}`, data)
  return response.data
}

export const getIncidentCommunications = async (id: string) => {
  const response = await api.get(`/incidents/${id}/communications`)
  return response.data
}

export const logCommunication = async (id: string, data: {
  communication_type: string
  direction: string
  to_user_id?: string
  to_external?: string
  subject?: string
  message: string
  duration_seconds?: number
}) => {
  const response = await api.post(`/incidents/${id}/communications`, data)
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

// Settings API
export const getSettings = async (category?: string) => {
  const response = await api.get('/settings', { params: category ? { category } : {} })
  return response.data
}

export const getSettingByKey = async (key: string) => {
  const response = await api.get(`/settings/${key}`)
  return response.data
}

export const updateSetting = async (key: string, value: string) => {
  const response = await api.put(`/settings/${key}`, { setting_value: value })
  return response.data
}

export const updateSettings = async (settings: Record<string, string>) => {
  const response = await api.put('/settings', { settings })
  return response.data
}

export const resetSettings = async (category?: string) => {
  const response = await api.post('/settings/reset', null, { params: category ? { category } : {} })
  return response.data
}

// ============================================
// BACKUP API
// ============================================

export interface Backup {
  id: string
  backup_type: string
  backup_method: string
  file_path: string
  file_size_bytes?: number
  status: string
  started_at: string
  completed_at?: string
  duration_seconds?: number
  error_message?: string
  metadata?: string
  created_by?: string
  created_at: string
}

export const createBackup = async () => {
  const response = await api.post('/backups')
  return response.data
}

export const getBackups = async (params?: { limit?: number; offset?: number }) => {
  const response = await api.get('/backups', { params })
  return response.data
}

export const getLastBackup = async () => {
  const response = await api.get('/backups/last')
  return response.data
}

export const getBackupStats = async () => {
  const response = await api.get('/backups/stats')
  return response.data
}

export const restoreBackup = async (backupId: string) => {
  const response = await api.post(`/backups/${backupId}/restore`)
  return response.data
}

export const cleanupOldBackups = async (retentionDays?: number) => {
  const response = await api.post('/backups/cleanup', null, {
    params: retentionDays ? { retention_days: retentionDays } : {}
  })
  return response.data
}

// Products API
export const getProducts = async (params?: { status?: string; category?: string; search?: string }) => {
  const response = await api.get('/products', { params })
  return response.data
}

export const getProduct = async (id: string) => {
  const response = await api.get(`/products/${id}`)
  return response.data
}

export const createProduct = async (data: any) => {
  const response = await api.post('/products', data)
  return response.data
}

export const updateProduct = async (id: string, data: any) => {
  const response = await api.put(`/products/${id}`, data)
  return response.data
}

export const deleteProduct = async (id: string) => {
  const response = await api.delete(`/products/${id}`)
  return response.data
}

export const getProductCategories = async () => {
  const response = await api.get('/products/categories')
  return response.data
}

// Inventory API
export const getWarehouseInventory = async (warehouseId: string, params?: { low_stock?: boolean }) => {
  const response = await api.get(`/warehouses/${warehouseId}/inventory`, { params })
  return response.data
}

export const addInventoryItem = async (warehouseId: string, data: {
  product_id: string
  quantity: number
  min_stock_level: number
  max_stock_level?: number | null
  location?: string
}) => {
  const response = await api.post(`/warehouses/${warehouseId}/inventory`, data)
  return response.data
}

export const adjustStock = async (warehouseId: string, data: any) => {
  const response = await api.post(`/warehouses/${warehouseId}/inventory/adjust`, data)
  return response.data
}

export const cycleCount = async (warehouseId: string, data: any) => {
  const response = await api.post(`/warehouses/${warehouseId}/inventory/count`, data)
  return response.data
}

export const getStockMovements = async (params?: {
  warehouse_id?: string
  product_id?: string
  movement_type?: string
  start_date?: string
  end_date?: string
}) => {
  const response = await api.get('/inventory/movements', { params })
  return response.data
}

export const getLowStockItems = async () => {
  const response = await api.get('/inventory/low-stock')
  return response.data
}

export default api

export { API_URL, WS_URL }



// ============================================
// PRODUCT & INVENTORY TYPES
// ============================================

export interface Product {
  id: string
  name: string
  code: string
  description?: string
  category?: string
  unit: string
  unit_price?: number
  weight_per_unit?: number
  volume_per_unit?: number
  min_stock_level: number
  max_stock_level?: number
  status: string
  created_at: string
  updated_at: string
}

export interface InventoryItem {
  id: string
  warehouse_id: string
  product_id: string
  quantity: number
  reserved_quantity: number
  available_quantity: number
  location?: string
  product?: Product
}

// ============================================
// TRIP CARGO API (WMS + TMS Integration)
// ============================================

export interface CargoItem {
  product_id: string
  quantity: number
  notes?: string
}

export interface TripCargo {
  id: string
  trip_id: string
  product_id: string
  quantity: number
  unit: string
  weight?: number
  volume?: number
  status: 'planned' | 'loaded' | 'in_transit' | 'delivered' | 'cancelled'
  loaded_at?: string
  delivered_at?: string
  notes?: string
  product?: {
    id: string
    name: string
    code: string
    unit: string
    category?: string
    weight_per_unit?: number
    volume_per_unit?: number
  }
}

export interface LoadSummary {
  total_items: number
  total_weight: number // Legacy field (kg)
  total_weight_kg?: number // Weight in kg
  total_weight_tons?: number // Weight in tons
  total_volume: number
  vehicle_capacity: number // Legacy field (tons)
  vehicle_capacity_tons?: number // Capacity in tons
  vehicle_capacity_kg?: number // Capacity in kg
  load_percentage: number
}

// Get cargo items for a trip
export const getTripCargo = async (tripId: string): Promise<TripCargo[]> => {
  const response = await api.get(`/trips/${tripId}/cargo`)
  return response.data
}

// Add cargo items to a trip
export const addTripCargo = async (tripId: string, cargoItems: CargoItem[]) => {
  const response = await api.post(`/trips/${tripId}/cargo`, { cargo_items: cargoItems })
  return response.data
}

// Remove cargo item from trip
export const removeTripCargo = async (tripId: string, cargoId: string) => {
  const response = await api.delete(`/trips/${tripId}/cargo/${cargoId}`)
  return response.data
}

// Update cargo status
export const updateTripCargoStatus = async (tripId: string, cargoId: string, status: string) => {
  const response = await api.patch(`/trips/${tripId}/cargo/${cargoId}/status`, { status })
  return response.data
}

// Get trip load summary
export const getTripLoadSummary = async (tripId: string): Promise<LoadSummary> => {
  const response = await api.get(`/trips/${tripId}/load-summary`)
  return response.data
}

// Create trip with cargo (enhanced)
export const createTripWithCargo = async (data: {
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  scheduled_start_time: string
  scheduled_end_time: string
  notes?: string
  cargo_items?: CargoItem[]
}) => {
  const response = await api.post('/trips', data)
  return response.data
}

// Generic API methods
export const apiClient = {
  async get(url: string) {
    const response = await api.get(url);
    return response.data;
  },
  async post(url: string, data?: any) {
    const response = await api.post(url, data);
    return response.data;
  },
  async put(url: string, data?: any) {
    const response = await api.put(url, data);
    return response.data;
  },
  async delete(url: string) {
    const response = await api.delete(url);
    return response.data;
  },
};

// Reports API
export const getTripReportData = async (tripId: string) => {
  const response = await api.get(`/reports/trip/${tripId}/data`)
  return response.data
}

export const downloadTripReport = async (tripId: string) => {
  // Cookie will be sent automatically with credentials
  const url = `${API_URL}/reports/trip/${tripId}`
  window.open(url, '_blank')
}

export const listReports = async () => {
  const response = await api.get('/reports')
  return response.data
}

export const generateBatchReports = async (tripIds: string[]) => {
  const response = await api.post('/reports/batch', { trip_ids: tripIds })
  return response.data
}

// POD API
export const getPODByTrip = async (tripId: string) => {
  const response = await api.get(`/pod/trip/${tripId}`)
  return response.data
}

export const getPODById = async (podId: string) => {
  const response = await api.get(`/pod/${podId}`)
  return response.data
}

// Chat Templates API
export const getChatTemplates = async (params?: { 
  category?: string
  status?: string
  search?: string
  limit?: number
  offset?: number
}) => {
  const response = await api.get('/chat/templates', { params })
  return response.data
}

export const getChatTemplate = async (id: string) => {
  const response = await api.get(`/chat/templates/${id}`)
  return response.data
}

export const createChatTemplate = async (data: {
  name: string
  content: string
  category: string
}) => {
  const response = await api.post('/chat/templates', data)
  return response.data
}

export const updateChatTemplate = async (id: string, data: {
  name?: string
  content?: string
  category?: string
  is_active?: boolean
}) => {
  const response = await api.put(`/chat/templates/${id}`, data)
  return response.data
}

export const deleteChatTemplate = async (id: string) => {
  const response = await api.delete(`/chat/templates/${id}`)
  return response.data
}

export const useChatTemplate = async (id: string, variables?: Record<string, string>) => {
  const response = await api.post('/chat/templates/use', { 
    template_id: id,
    variables 
  })
  return response.data
}

// Export api for use in SOS pages
export { api };

// ============================================
// AUDIT LOGS API
// ============================================

export interface AuditLog {
  id: string
  user_id?: string
  user_email?: string
  action: string
  resource_type: string
  resource_id?: string
  details?: string
  ip_address?: string
  user_agent?: string
  status: string
  error_message?: string
  metadata?: string
  created_at: string
}

export interface AuditLogsResponse {
  logs: AuditLog[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export const getAuditLogs = async (params?: {
  action?: string
  resource_type?: string
  user_id?: string
  status?: string
  start_date?: string
  end_date?: string
  page?: number
  limit?: number
}): Promise<AuditLogsResponse> => {
  const response = await api.get('/audit-logs', { params })
  return response.data
}

export const getAuditLog = async (id: string): Promise<AuditLog> => {
  const response = await api.get(`/audit-logs/${id}`)
  return response.data
}

export const getAuditStats = async (params?: {
  start_date?: string
  end_date?: string
}) => {
  const response = await api.get('/audit-logs/stats', { params })
  return response.data
}

// ============================================
// BILLING & SUBSCRIPTION API
// ============================================

// Subscription Plans
export interface SubscriptionPlan {
  id: string
  name: string
  code: string
  description?: string
  price_monthly: number
  price_yearly: number
  max_trips_per_month: number
  max_drivers: number
  max_vehicles: number
  max_warehouses: number
  max_users: number
  storage_gb: number
  features?: string
  is_active: boolean
  is_public: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export const getSubscriptionPlans = async (params?: {
  public_only?: boolean
  active_only?: boolean
}) => {
  const response = await api.get('/subscription-plans', { params })
  return response.data
}

export const getSubscriptionPlan = async (id: string) => {
  const response = await api.get(`/subscription-plans/${id}`)
  return response.data
}

export const createSubscriptionPlan = async (data: any) => {
  const response = await api.post('/subscription-plans', data)
  return response.data
}

export const updateSubscriptionPlan = async (id: string, data: any) => {
  const response = await api.put(`/subscription-plans/${id}`, data)
  return response.data
}

export const deleteSubscriptionPlan = async (id: string) => {
  const response = await api.delete(`/subscription-plans/${id}`)
  return response.data
}

// Company Subscriptions
export interface CompanySubscription {
  id: string
  company_id: string
  plan_id: string
  billing_cycle: string
  start_date: string
  end_date: string
  trial_end_date?: string
  status: string
  price: number
  currency: string
  auto_renew: boolean
  cancelled_at?: string
  cancellation_reason?: string
  created_at: string
  updated_at: string
  plan?: SubscriptionPlan
}

export const getCompanySubscriptions = async (params?: {
  company_id?: string
  status?: string
}) => {
  const response = await api.get('/subscriptions', { params })
  return response.data
}

export const getCurrentSubscription = async (companyId: string) => {
  const response = await api.get(`/subscriptions/company/${companyId}`)
  return response.data
}

export const createSubscription = async (data: {
  company_id: string
  plan_id: string
  billing_cycle: string
  start_date?: string
  is_trial?: boolean
  trial_days?: number
}) => {
  const response = await api.post('/subscriptions', data)
  return response.data
}

export const cancelSubscription = async (id: string, reason?: string) => {
  const response = await api.post(`/subscriptions/${id}/cancel`, { reason })
  return response.data
}

export const suspendSubscription = async (id: string) => {
  const response = await api.post(`/subscriptions/${id}/suspend`)
  return response.data
}

export const reactivateSubscription = async (id: string) => {
  const response = await api.post(`/subscriptions/${id}/reactivate`)
  return response.data
}

// Usage & Quota
export interface CompanyUsage {
  id?: string
  company_id: string
  subscription_id?: string
  period_start: string
  period_end: string
  trips_count: number
  drivers_count: number
  vehicles_count: number
  warehouses_count: number
  users_count: number
  storage_used_gb: number
  api_calls: number
  created_at?: string
  updated_at?: string
}

export const getCompanyUsage = async (companyId: string, params?: {
  period_start?: string
  period_end?: string
}) => {
  const response = await api.get(`/usage/company/${companyId}`, { params })
  return response.data
}

export const getUsageWithQuota = async (companyId: string) => {
  const response = await api.get(`/usage/company/${companyId}/quota`)
  return response.data
}

export const checkQuota = async (companyId: string, resourceType: string) => {
  const response = await api.get(`/usage/company/${companyId}/check`, {
    params: { resource_type: resourceType }
  })
  return response.data
}

// Invoices
export interface Invoice {
  id: string
  invoice_number: string
  company_id: string
  subscription_id?: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  discount_amount: number
  total: number
  currency: string
  issue_date: string
  due_date: string
  paid_date?: string
  status: string
  payment_method?: string
  payment_reference?: string
  description?: string
  notes?: string
  pdf_url?: string
  created_at: string
  updated_at: string
  items?: InvoiceItem[]
}

export interface InvoiceItem {
  id: string
  invoice_id: string
  description: string
  quantity: number
  unit_price: number
  amount: number
  item_type?: string
  metadata?: string
  created_at: string
}

export const getInvoices = async (params?: {
  company_id?: string
  status?: string
}) => {
  const response = await api.get('/invoices', { params })
  return response.data
}

export const getInvoice = async (id: string) => {
  const response = await api.get(`/invoices/${id}`)
  return response.data
}

export const createInvoice = async (data: any) => {
  const response = await api.post('/invoices', data)
  return response.data
}

export const markInvoicePaid = async (id: string, data: {
  payment_method: string
  payment_reference: string
}) => {
  const response = await api.post(`/invoices/${id}/mark-paid`, data)
  return response.data
}
