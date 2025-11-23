export interface ProofOfDelivery {
  id: string;
  trip_id: string;
  loading_photos?: string[];
  loading_timestamp?: string;
  loading_location_lat?: number;
  loading_location_lng?: number;
  loading_notes?: string;
  delivery_photos?: string[];
  delivery_timestamp?: string;
  delivery_location_lat?: number;
  delivery_location_lng?: number;
  recipient_name?: string;
  recipient_position?: string;
  recipient_id_photo?: string;
  recipient_signature?: string;
  delivery_notes?: string;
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
