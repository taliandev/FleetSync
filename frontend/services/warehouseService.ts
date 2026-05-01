import api from '@/lib/api'

export interface Warehouse {
  id: string
  name: string
  address: string
  city?: string
  province?: string
  postal_code?: string
  country?: string
  warehouse_type?: string
  capacity?: number
  manager_id?: string
  company_id: string
  created_at: string
  updated_at: string
}

export interface WarehouseStats {
  total_products: number
  total_quantity: number
  low_stock_items: number
  out_of_stock_items: number
}

export const warehouseService = {
  // Get all warehouses
  async getWarehouses(params?: {
    company_id?: string
    warehouse_type?: string
    manager_id?: string
  }): Promise<Warehouse[]> {
    const response = await api.get('/warehouses', { params })
    return response.data // Backend returns array directly, not { data: [...] }
  },

  // Get single warehouse
  async getWarehouse(id: string): Promise<Warehouse> {
    const response = await api.get(`/warehouses/${id}`)
    return response.data
  },

  // Get warehouse stats
  async getWarehouseStats(id: string): Promise<WarehouseStats> {
    const response = await api.get(`/warehouses/${id}/stats`)
    return response.data
  },

  // Create warehouse
  async createWarehouse(data: Partial<Warehouse>): Promise<Warehouse> {
    const response = await api.post('/warehouses', data)
    return response.data
  },

  // Update warehouse
  async updateWarehouse(id: string, data: Partial<Warehouse>): Promise<Warehouse> {
    const response = await api.put(`/warehouses/${id}`, data)
    return response.data
  },

  // Delete warehouse
  async deleteWarehouse(id: string): Promise<void> {
    await api.delete(`/warehouses/${id}`)
  },
}
