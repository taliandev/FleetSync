import api from '@/lib/api'

export interface Vehicle {
  id: string
  license_plate: string
  vehicle_type: string
  status: string
  current_driver_id?: string // ⭐ Driver assigned to this vehicle
  company_id: string
  created_at: string
}

class VehicleService {
  async getVehicles(params?: {
    status?: string
    warehouse_id?: string // ⭐ NEW: Filter by current warehouse location
    page?: number
    limit?: number
  }): Promise<{ vehicles: Vehicle[]; total: number }> {
    const response = await api.get('/vehicles', { params })
    return response.data
  }

  async getAvailableVehicles(): Promise<Vehicle[]> {
    const response = await api.get('/vehicles', {
      params: { status: 'idle' }
    })
    return response.data.vehicles || []
  }

  async getVehicle(id: string): Promise<Vehicle> {
    const response = await api.get(`/vehicles/${id}`)
    return response.data
  }

  async createVehicle(data: Partial<Vehicle>): Promise<Vehicle> {
    const response = await api.post('/vehicles', data)
    return response.data
  }

  async updateVehicle(id: string, data: Partial<Vehicle>): Promise<Vehicle> {
    const response = await api.put(`/vehicles/${id}`, data)
    return response.data
  }

  async deleteVehicle(id: string): Promise<void> {
    await api.delete(`/vehicles/${id}`)
  }
}

export const vehicleService = new VehicleService()
