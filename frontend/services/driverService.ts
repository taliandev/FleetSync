import api from '@/lib/api'

export interface Driver {
  id: string
  full_name: string
  phone: string
  email?: string
  license_number?: string
  license_type?: string
  status: string
  company_id: string
  created_at: string
}

class DriverService {
  async getDrivers(params?: {
    status?: string
    page?: number
    limit?: number
  }): Promise<{ drivers: Driver[]; total: number }> {
    const response = await api.get('/drivers', { params })
    return response.data
  }

  async getAvailableDrivers(): Promise<Driver[]> {
    const response = await api.get('/drivers', {
      params: { status: 'available' }
    })
    return response.data.drivers || []
  }

  async getDriver(id: string): Promise<Driver> {
    const response = await api.get(`/drivers/${id}`)
    return response.data
  }

  async createDriver(data: Partial<Driver>): Promise<Driver> {
    const response = await api.post('/drivers', data)
    return response.data
  }

  async updateDriver(id: string, data: Partial<Driver>): Promise<Driver> {
    const response = await api.put(`/drivers/${id}`, data)
    return response.data
  }

  async deleteDriver(id: string): Promise<void> {
    await api.delete(`/drivers/${id}`)
  }
}

export const driverService = new DriverService()
