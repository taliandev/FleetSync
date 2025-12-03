export interface ProofOfDelivery {
  id: string;
  trip_id: string;
  
  // Loading Info
  loading_photos?: string[];
  loading_timestamp?: string;
  loading_location_lat?: number;
  loading_location_lng?: number;
  loading_notes?: string;
  
  // Sender (Warehouse Export Staff) Info
  sender_name?: string;
  sender_position?: string;
  sender_id_photo?: string;
  sender_signature?: string;
  
  // Driver (Receiving Cargo) Info
  driver_id_photo?: string;
  driver_signature?: string;
  
  // Delivery Info
  delivery_photos?: string[];
  delivery_timestamp?: string;
  delivery_location_lat?: number;
  delivery_location_lng?: number;
  delivery_notes?: string;
  
  // Recipient (Warehouse Import Staff) Info
  recipient_name?: string;
  recipient_position?: string;
  recipient_id_photo?: string;
  recipient_signature?: string;
  
  // Metadata
  driver_id: string;
  created_at: string;
  updated_at: string;
  pod_pdf_url?: string;
  pdf_generated_at?: string;
}

export interface PODCargoVerification {
  id: string;
  pod_id: string;
  cargo_id?: string;
  scan_type: 'loading' | 'delivery';
  barcode: string;
  scanned_at: string;
  scanned_location_lat?: number;
  scanned_location_lng?: number;
  is_verified: boolean;
  verification_notes?: string;
}

export interface PODResponse {
  pod: ProofOfDelivery;
  cargo_verifications: PODCargoVerification[];
}
