// Transfer Request Types (Production Ready)
export interface TransferRequest {
  id: string;
  request_number: string;
  company_id: string;
  from_warehouse_id?: string; // Optional - assigned by Dispatcher
  to_warehouse_id: string;
  requested_by: string;
  approved_by?: string;
  rejected_by?: string;
  cancelled_by?: string;
  status: TransferRequestStatus;
  priority: 'urgent' | 'normal' | 'low';
  requested_delivery_date?: string;
  approved_at?: string;
  rejected_at?: string;
  cancelled_at?: string;
  trip_created_at?: string;
  rejection_reason?: string;
  cancellation_reason?: string;
  notes?: string;
  
  // Production-Ready Fields
  picking_started_at?: string;
  picking_started_by?: string;
  picking_confirmed_at?: string;
  picking_confirmed_by?: string;
  partial_fulfillment: boolean;
  retry_count: number;
  rejection_history?: RejectionRecord[];
  
  created_at: string;
  updated_at: string;
  
  // Populated fields
  from_warehouse?: Warehouse;
  to_warehouse?: Warehouse;
  requester?: User;
  items?: TransferRequestItem[];
}

export type TransferRequestStatus = 
  | 'pending'          // WH-A created request
  | 'approved'         // Admin approved business need
  | 'allocated'        // ⭐ NEW: Inventory allocated (reserved) 100%
  | 'partial_allocated' // ⭐ Phase 1.5: Shortage (e.g., 50/80)
  | 'assigned'         // Dispatcher assigned source warehouse
  | 'partial_assigned' // ⭐ Phase 1.5: Multi-trip progress (e.g., 1/3 trips)
  | 'picking'          // WH-B started picking
  | 'ready_to_ship'    // WH-B confirmed ready (full)
  | 'partial_ready'    // WH-B confirmed ready (partial)
  | 'fulfilling'       // ⭐ NEW: Trip created, in execution (replaces in_transit)
  | 'fulfilled'        // ⭐ NEW: Trip completed
  | 'completed'        // Closed
  | 'rejected'         // Admin rejected
  | 'cancelled';       // Cancelled

export type FulfillmentStatus = 
  | 'pending'
  | 'full'
  | 'partial'
  | 'unfulfilled';

export interface TransferRequestItem {
  id: string;
  request_id: string;
  product_id: string;
  requested_quantity: number;
  fulfilled_quantity?: number; // Production-Ready: What WH-B can fulfill
  available_quantity_snapshot?: number;
  approved_quantity?: number;
  delivered_quantity?: number;
  damaged_quantity?: number;
  lost_quantity?: number;
  unit: string;
  fulfillment_status: FulfillmentStatus;
  rejection_reason?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Populated fields
  product?: Product;
}

export interface RejectionRecord {
  timestamp: string;
  rejected_by: string;
  warehouse_id: string;
  reason: string;
  available_qty?: AvailableQuantityInfo[];
}

export interface AvailableQuantityInfo {
  product_id: string;
  requested_quantity: number;
  available_quantity: number;
}

export interface Warehouse {
  id: string;
  name: string;
  address: string;
  warehouse_type?: 'physical' | 'in_transit' | 'quarantine';
  latitude?: number;
  longitude?: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  unit: string;
  category?: string;
  weight_per_unit?: number;
  volume_per_unit?: number;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

// Request DTOs
// REVISED: Warehouse Manager only specifies WHAT they need
export interface CreateTransferRequestDTO {
  from_warehouse_id?: string; // Optional: Only Admin can set
  to_warehouse_id?: string;   // Optional: Auto-filled from user's warehouse
  requested_delivery_date?: string;
  priority: 'urgent' | 'normal' | 'low';
  notes?: string;
  items: {
    product_id: string;
    requested_quantity: number;
    unit: string; // Required by backend
    notes?: string;
  }[];
}

// Admin assigns source warehouse
export interface AssignSourceWarehouseDTO {
  from_warehouse_id: string;
  assignment_notes?: string;
}

// Phase 1.5: Updated approve request with auto_allocate
export interface ApproveTransferRequestDTO {
  approval_notes?: string; // Backend expects "approval_notes"
  auto_allocate?: boolean; // ⭐ Phase 1.5: Auto-allocate after approve
  items: {
    product_id: string;
    requested_quantity: number;
    approved_quantity: number;
    reason?: string; // If approved < requested
  }[];
}

export interface RejectTransferRequestDTO {
  reason: string;
}

export interface CancelTransferRequestDTO {
  reason: string;
}

// Quarantine Types
export interface QuarantineItem {
  id: string;
  trip_id: string;
  product_id: string;
  quantity: number;
  reason: string;
  status: QuarantineStatus;
  resolution?: 'dispose' | 'return' | 'claim_insurance';
  resolution_notes?: string;
  photos?: string[];
  approved_by?: string;
  approved_at?: string;
  resolved_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  
  // Populated
  product?: Product;
  trip?: {
    trip_code: string;
    origin_warehouse_id: string;
    destination_warehouse_id: string;
  };
}

export type QuarantineStatus = 
  | 'pending'
  | 'pending_investigation'
  | 'approved'
  | 'resolved'
  | 'rejected';

export interface QuarantineStats {
  total_items: number;
  total_quantity: number;
  pending_count: number;
  pending_investigation_count: number;
  approved_count: number;
  resolved_count: number;
  by_warehouse: {
    warehouse_id: string;
    warehouse_name: string;
    quantity: number;
  }[];
}

// Transfer Request Stats
export interface TransferRequestStats {
  pending_count: number;
  approved_count: number;
  fulfilling_count: number;  // Phase 1 Fix: renamed from in_transit_count
  completed_count: number;
  rejected_count: number;
  cancelled_count: number;
  total_count: number;
}

// Partial Delivery Types (for POD)
export interface PartialDeliveryItem {
  product_id: string;
  delivered_qty: number;
  damaged_qty: number;
  lost_qty: number;
  damage_reason?: string;
  damage_photos?: string[];
  lost_reason?: string;
}

export interface CreateDeliveryPODWithPartialDTO {
  trip_id: string;
  delivery_photos: string[];
  recipient_name: string;
  recipient_position?: string;
  recipient_id_photo?: string;
  recipient_signature: string;
  delivery_notes?: string;
  location_lat: number;
  location_lng: number;
  scanned_barcodes?: string[];
  cargo_items?: PartialDeliveryItem[];
}


// =====================================================
// PHASE 1.5: ALLOCATION TYPES
// =====================================================

export interface TransferRequestAllocation {
  id: string;
  request_id: string;
  warehouse_id: string;
  warehouse_name?: string;
  warehouse_address?: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  allocated_quantity: number;
  status: 'pending' | 'trip_created' | 'allocated' | 'picked' | 'loaded' | 'departed' | 'delivered' | 'cancelled';
  trip_id?: string;
  created_at: string;
}

export interface AllocationSummary {
  total_allocations: number;
  pending_trips: number;
  created_trips: number;
}

export interface AllocateInventoryResponse {
  message: string;
  status: TransferRequestStatus;
  total_requested: number;
  total_allocated: number;
  allocation_rate: number;
  warehouse_count: number;
  allocations: TransferRequestAllocation[];
  warning?: string;
  shortages?: {
    product_id: string;
    requested: number;
    allocated: number;
    shortage: number;
  }[];
}

export interface GetAllocationsResponse {
  allocations: TransferRequestAllocation[];
  total_allocated: number;
  summary: AllocationSummary;
}

export interface CreateTripFromAllocationRequest {
  allocation_id: string;
  vehicle_id: string;
  driver_id: string;
  scheduled_pickup?: string;
  scheduled_delivery?: string;
  notes?: string;
}

export interface CreateTripFromAllocationResponse {
  message: string;
  trip_id: string;
  trip_code: string;
  allocation_progress: string;
}
