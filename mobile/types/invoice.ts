export interface InvoiceData {
  id: string;
  fuel_record_id: string;
  trip_id?: string;
  
  // Image
  image_url: string;
  invoice_image_url?: string; // Alias for compatibility
  image_size?: number;
  
  // OCR extracted data
  invoice_number?: string;
  invoice_date?: string;
  tax_code?: string;
  total_amount?: number;
  fuel_quantity?: number;
  unit_price?: number;
  price_per_liter?: number; // Alias for unit_price
  station_name?: string;
  
  // OCR metadata
  ocr_confidence?: number;
  ocr_raw_text?: string;
  ocr_processed_at?: string;
  ocr_processing_time?: number;
  
  // Verification
  is_verified: boolean;
  verified_by?: string;
  verified_at?: string;
  verification_notes?: string;
  
  // Status
  status: 'pending' | 'processing' | 'extracted' | 'verified' | 'rejected' | 'failed';
  error_message?: string;
  
  created_at: string;
  updated_at: string;
}

export interface InvoiceUploadResponse {
  message: string;
  invoice_id: string;
  status: string;
}
