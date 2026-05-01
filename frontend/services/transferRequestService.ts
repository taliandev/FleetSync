import api from '@/lib/api';
import {
  TransferRequest,
  CreateTransferRequestDTO,
  ApproveTransferRequestDTO,
  RejectTransferRequestDTO,
  CancelTransferRequestDTO,
  TransferRequestStats,
  QuarantineItem,
  QuarantineStats,
} from '@/types/transfer-request';

export const transferRequestService = {
  // Transfer Requests
  async getTransferRequests(params?: {
    status?: string;
    from_warehouse_id?: string;
    to_warehouse_id?: string;
    priority?: string;
    page?: number;
    limit?: number;
  }): Promise<TransferRequest[]> {
    const response = await api.get('/transfer-requests', { params });
    return response.data;
  },

  async getTransferRequest(id: string): Promise<TransferRequest> {
    const response = await api.get(`/transfer-requests/${id}`);
    return response.data;
  },

  async createTransferRequest(data: CreateTransferRequestDTO): Promise<TransferRequest> {
    const response = await api.post('/transfer-requests', data);
    return response.data;
  },

  // REVISED: Admin assigns source warehouse
  async assignSourceWarehouse(
    id: string,
    data: { 
      from_warehouse_id: string; 
      assignment_notes?: string;
      create_trip?: boolean;
      trip_data?: {
        driver_id: string;
        vehicle_id: string;
        scheduled_pickup?: string;
        scheduled_delivery?: string;
        notes?: string;
      };
    }
  ): Promise<TransferRequest> {
    const response = await api.post(`/transfer-requests/${id}/assign-source`, data);
    return response.data;
  },

  // PRODUCTION-READY: Approve business need only (no reserve)
  async approveBusinessOnly(id: string, data?: { notes?: string }): Promise<TransferRequest> {
    const response = await api.post(`/transfer-requests/${id}/approve-business`, data);
    return response.data;
  },

  // PRODUCTION-READY: Start picking (reserve inventory atomically)
  async startPick(
    id: string,
    data: {
      idempotency_key: string;
      items: { product_id: string; quantity: number }[];
    }
  ): Promise<{ message: string; request: TransferRequest }> {
    const response = await api.post(`/transfer-requests/${id}/start-pick`, data);
    return response.data;
  },

  // PRODUCTION-READY: Confirm ready to ship (supports partial fulfillment)
  async confirmReady(
    id: string,
    data: {
      items: {
        product_id: string;
        requested_quantity: number;
        fulfilled_quantity: number;
        reason?: string;
      }[];
    }
  ): Promise<TransferRequest> {
    const response = await api.post(`/transfer-requests/${id}/confirm-ready`, data);
    return response.data;
  },

  // PRODUCTION-READY: Reject outbound (unreserve + back to approved)
  async rejectOutbound(
    id: string,
    data: {
      rejection_reason: string;
      available_quantities?: { product_id: string; requested_quantity: number; available_quantity: number }[];
    }
  ): Promise<{ message: string; retry_count: number; request: TransferRequest }> {
    const response = await api.post(`/transfer-requests/${id}/reject-outbound`, data);
    return response.data;
  },

  // LEGACY: Keep for backward compatibility
  async approveTransferRequest(id: string, data?: ApproveTransferRequestDTO): Promise<void> {
    await api.post(`/transfer-requests/${id}/approve`, data);
  },

  // ⭐ Phase 1.5: Allocate Inventory V2 (with partial allocation support)
  async allocateInventoryV2(id: string): Promise<any> {
    const response = await api.post(`/transfer-requests/${id}/allocate-v2`);
    return response.data;
  },

  // ⭐ Phase 1.5: Get Allocations V2
  async getAllocationsV2(id: string): Promise<any> {
    const response = await api.get(`/transfer-requests/${id}/allocations-v2`);
    return response.data;
  },

  // ⭐ Phase 1.5: Create Trip from Allocation
  async createTripFromAllocation(
    allocationId: string,
    data: {
      allocation_id: string;
      vehicle_id: string;
      driver_id: string;
      scheduled_pickup?: string;
      scheduled_delivery?: string;
      notes?: string;
    }
  ): Promise<any> {
    const response = await api.post(
      `/transfer-requests/allocations/${allocationId}/create-trip`,
      data
    );
    return response.data;
  },

  async rejectTransferRequest(id: string, data: RejectTransferRequestDTO): Promise<void> {
    await api.post(`/transfer-requests/${id}/reject`, data);
  },

  async cancelTransferRequest(id: string, data: CancelTransferRequestDTO): Promise<void> {
    await api.post(`/transfer-requests/${id}/cancel`, data);
  },

  async createTripFromRequest(id: string): Promise<{ trip_id: string; trip_code: string }> {
    const response = await api.post(`/transfer-requests/${id}/create-trip`);
    return response.data;
  },

  async getTransferRequestStats(warehouseId?: string): Promise<TransferRequestStats> {
    const response = await api.get('/transfer-requests/stats', {
      params: warehouseId ? { warehouse_id: warehouseId } : undefined,
    });
    return response.data;
  },

  // Quarantine Management
  async getQuarantineItems(params?: {
    status?: string;
    warehouse_id?: string;
    trip_id?: string;
    page?: number;
    limit?: number;
  }): Promise<QuarantineItem[]> {
    const response = await api.get('/quarantine', { params });
    return response.data;
  },

  async getQuarantineItem(id: string): Promise<QuarantineItem> {
    const response = await api.get(`/quarantine/${id}`);
    return response.data;
  },

  async approveQuarantine(
    id: string,
    data: {
      resolution: 'dispose' | 'return' | 'claim_insurance';
      resolution_notes?: string;
    }
  ): Promise<void> {
    await api.post(`/quarantine/${id}/approve`, data);
  },

  async updateQuarantineItem(
    id: string,
    data: {
      status?: string;
      notes?: string;
    }
  ): Promise<void> {
    await api.put(`/quarantine/${id}`, data);
  },

  async getQuarantineStats(warehouseId?: string): Promise<QuarantineStats> {
    const response = await api.get('/quarantine/stats', {
      params: warehouseId ? { warehouse_id: warehouseId } : undefined,
    });
    return response.data;
  },

  // Trip Outbound
  async outboundConfirmation(
    tripId: string,
    data: {
      confirmed_by_name: string;
      confirmed_by_position?: string;
      notes?: string;
    }
  ): Promise<void> {
    await api.post(`/trips/${tripId}/outbound-confirm`, data);
  },

  async rollbackOutbound(tripId: string, data: { reason: string }): Promise<void> {
    await api.post(`/trips/${tripId}/rollback-outbound`, data);
  },

  async getPendingOutboundTrips(warehouseId?: string): Promise<any[]> {
    const response = await api.get('/trips/pending-outbound', {
      params: warehouseId ? { warehouse_id: warehouseId } : undefined,
    });
    return response.data;
  },
};
