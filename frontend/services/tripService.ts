import api from '@/lib/api'

export interface CreateTripRequest {
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  scheduled_departure?: string
  scheduled_arrival?: string
  notes?: string
  transfer_request_id?: string
  cargo: Array<{
    product_id: string
    product_name: string
    sku: string
    quantity: number
    unit: string
  }>
}

export interface Trip {
  id: string
  trip_code: string
  status: string
  vehicle_id: string
  driver_id: string
  origin_warehouse_id: string
  destination_warehouse_id: string
  scheduled_departure?: string
  scheduled_arrival?: string
  actual_departure?: string
  actual_arrival?: string
  notes?: string
  created_at: string
  updated_at: string
}

class TripService {
  async createTrip(data: CreateTripRequest): Promise<{ trip_id: string; trip_code: string }> {
    const response = await api.post('/trips', data)
    return response.data
  }

  async getTrip(id: string): Promise<Trip> {
    const response = await api.get(`/trips/${id}`)
    return response.data
  }

  async getTrips(params?: {
    status?: string
    vehicle_id?: string
    driver_id?: string
    page?: number
    limit?: number
  }): Promise<{ trips: Trip[]; total: number }> {
    const response = await api.get('/trips', { params })
    return response.data
  }

  async updateTripStatus(id: string, status: string, notes?: string): Promise<void> {
    await api.patch(`/trips/${id}/status`, { status, notes })
  }

  async assignDriver(tripId: string, driverId: string): Promise<void> {
    await api.patch(`/trips/${tripId}/driver`, { driver_id: driverId })
  }

  async assignVehicle(tripId: string, vehicleId: string): Promise<void> {
    await api.patch(`/trips/${tripId}/vehicle`, { vehicle_id: vehicleId })
  }
}

export const tripService = new TripService()
