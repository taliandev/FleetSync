import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'http://192.168.1.207:8080/api';
const WS_URL_BASE = BASE_URL.replace(/^http/, 'ws');

export type LoginResponse = {
	token: string;
	user: {
		id: string;
		email: string;
		full_name: string;
		role: 'driver' | 'manager' | 'admin';
		status: string;
		avatar_url?: string | null;
	};
};

async function getAuthHeaders() {
	const token = await AsyncStorage.getItem('auth_token');
	if (!token) {
		console.warn('⚠️ No auth token found in AsyncStorage');
		return {};
	}
	console.log('🔑 Auth token found, length:', token.length);
	return { Authorization: `Bearer ${token}` };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
		...(options.headers as Record<string, string> | undefined),
	};
	const auth = await getAuthHeaders();
	Object.assign(headers, auth);

	console.log(`🌐 API Request: ${options.method || 'GET'} ${path}`);
	if (options.body) {
		console.log('📦 Request body:', options.body);
	}

	const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
	
	console.log(`📡 Response status: ${res.status}`);
	
	if (!res.ok) {
		// Try to parse error as JSON first
		try {
			const errorData = await res.json();
			console.error('❌ Error response:', errorData);
			const errorMessage = errorData.error || errorData.message || `Request failed: ${res.status}`;
			const error: any = new Error(errorMessage);
			error.response = { data: errorData, status: res.status };
			throw error;
		} catch (parseError) {
			// If JSON parse fails, use text
			const text = await res.text().catch(() => '');
			console.error('❌ Error text:', text);
			const error: any = new Error(text || `Request failed: ${res.status}`);
			error.response = { data: { error: text }, status: res.status };
			throw error;
		}
	}
	return (await res.json()) as T;
}

export const API_BASE_URL = BASE_URL;
export const WS_BASE_URL = WS_URL_BASE;

export const api = {
	async login(email: string, password: string) {
		return request<LoginResponse>('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password }),
		});
	},
	async getMyTrips(params?: { status?: string }) {
		const query = new URLSearchParams(params as any).toString();
		return request<any[]>(`/trips${query ? `?${query}` : ''}`, { method: 'GET' });
	},
	async getTrip(id: string) {
		return request<any>(`/trips/${id}`, { method: 'GET' });
	},
	async updateTripStatus(id: string, status: string) {
		return request<any>(`/trips/${id}/status`, {
			method: 'PATCH',
			body: JSON.stringify({ status }),
		});
	},
	async acceptTrip(id: string) {
		return request<any>(`/trips/${id}/accept`, {
			method: 'POST',
		});
	},
	async requestRejection(id: string, category: string, reason: string) {
		return request<any>(`/trips/${id}/request-rejection`, {
			method: 'POST',
			body: JSON.stringify({ category, reason }),
		});
	},
	async postGpsLocation(payload: {
		trip_id: string;
		latitude: number;
		longitude: number;
		speed?: number;
		heading?: number;
		accuracy?: number;
	}) {
		return request<unknown>('/gps/locations', { method: 'POST', body: JSON.stringify(payload) });
	},
	async reportIncident(payload: {
		trip_id: string;
		incident_type: string;
		severity?: string;
		description?: string;
		location: { lat: number; lng: number; address?: string };
		photo_urls?: string[];
	}) {
		return request<any>('/incidents', { method: 'POST', body: JSON.stringify(payload) });
	},
	async getIncidents(params?: { trip_id?: string; status?: string }) {
		const query = new URLSearchParams(params as any).toString();
		return request<any[]>(`/incidents${query ? `?${query}` : ''}`, { method: 'GET' });
	},
	async getIncident(id: string) {
		return request<any>(`/incidents/${id}`, { method: 'GET' });
	},
	async getIncidentActions(id: string) {
		return request<any[]>(`/incidents/${id}/actions`, { method: 'GET' });
	},
	async getIncidentResources(id: string) {
		return request<any[]>(`/incidents/${id}/resources`, { method: 'GET' });
	},
	async getIncidentCommunications(id: string) {
		return request<any[]>(`/incidents/${id}/communications`, { method: 'GET' });
	},
	async getTripLocations(tripId: string) {
		return request<{ latitude: number; longitude: number; speed?: number; created_at?: string }[]>(
			`/gps/trips/${tripId}/locations`,
			{ method: 'GET' }
		);
	},
	async getNotifications(params?: { unread?: boolean }) {
		const query = params?.unread ? '?unread=true' : '';
		return request<any[]>(`/notifications${query}`, { method: 'GET' });
	},
	async markNotificationAsRead(id: string) {
		return request<any>(`/notifications/${id}/read`, { method: 'PATCH' });
	},
	async markAllNotificationsAsRead() {
		return request<any>('/notifications/read-all', { method: 'POST' });
	},
	async changePassword(payload: { current_password: string; new_password: string }) {
		return request<{ message: string }>('/auth/change-password', { 
			method: 'POST', 
			body: JSON.stringify(payload) 
		});
	},
	// Fuel Tracking APIs
	async startTripFuel(tripId: string, payload: {
		fuel_start: number;
		photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) {
		return request<any>(`/trips/${tripId}/fuel-start`, {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},
	async refuelDuringTrip(tripId: string, payload: {
		fuel_amount: number;
		fuel_cost?: number;
		price_per_liter?: number;
		station_name?: string;
		station_location?: { lat: number; lng: number; address?: string };
		receipt_photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) {
		return request<any>(`/trips/${tripId}/refuel`, {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},
	async endTripFuel(tripId: string, payload: {
		fuel_end: number;
		photo_url?: string;
		odometer_reading?: number;
		notes?: string;
	}) {
		return request<any>(`/trips/${tripId}/fuel-end`, {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},
	async getTripFuelSummary(tripId: string) {
		return request<any>(`/trips/${tripId}/fuel-summary`, { method: 'GET' });
	},
	async getTripFuelRecords(tripId: string) {
		return request<any[]>(`/trips/${tripId}/fuel-records`, { method: 'GET' });
	},
	// POD (Proof of Delivery) APIs
	async createLoadingPOD(payload: {
		trip_id: string;
		loading_photos: string[];
		loading_notes?: string;
		// Sender (Warehouse Export Staff) Info
		sender_name: string;
		sender_position?: string;
		sender_id_photo?: string;
		sender_signature: string;
		// Driver (Receiving Cargo) Info
		driver_id_photo: string;
		driver_signature: string;
		// Location
		location_lat: number;
		location_lng: number;
		scanned_barcodes?: string[];
	}) {
		return request<any>('/pod/loading', {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},
	async createDeliveryPOD(payload: {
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
	}) {
		return request<any>('/pod/delivery', {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},
	async getPODByTrip(tripId: string) {
		return request<any>(`/pod/trip/${tripId}`, { method: 'GET' });
	},
	async getDriverStatistics(range?: 'all' | 'month' | 'week') {
		const query = range ? `?range=${range}` : '';
		return request<{
			statistics: {
				total_trips: number;
				completed_trips: number;
				in_progress_trips: number;
				total_distance: number;
				total_fuel_used: number;
				total_fuel_cost: number;
				avg_fuel_efficiency: number;
			};
			recent_trips: Array<{
				id: string;
				trip_code: string;
				status: string;
				origin: string;
				destination: string;
				start_time: string | null;
				end_time: string | null;
				fuel_consumed: number | null;
				distance: number | null;
				fuel_efficiency: number | null;
			}>;
			anomaly_count: number;
			time_range: string;
		}>(`/drivers/me/statistics${query}`, { method: 'GET' });
	},
	async uploadImage(imageUri: string) {
		const formData = new FormData();
		const filename = imageUri.split('/').pop() || 'image.jpg';
		const match = /\.(\w+)$/.exec(filename);
		const type = match ? `image/${match[1]}` : 'image/jpeg';

		formData.append('image', {
			uri: imageUri,
			name: filename,
			type,
		} as any);

		const token = await AsyncStorage.getItem('auth_token');
		const headers: Record<string, string> = {};
		if (token) {
			headers['Authorization'] = `Bearer ${token}`;
		}

		const res = await fetch(`${BASE_URL}/upload/image`, {
			method: 'POST',
			headers,
			body: formData,
		});

		if (!res.ok) {
			throw new Error('Upload failed');
		}

		return (await res.json()) as { url: string; filename: string; size: number };
	},
	async uploadInvoice(fuelRecordId: string, imageUri: string) {
		const formData = new FormData();
		const filename = imageUri.split('/').pop() || 'invoice.jpg';
		const match = /\.(\w+)$/.exec(filename);
		const type = match ? `image/${match[1]}` : 'image/jpeg';

		formData.append('image', {
			uri: imageUri,
			name: filename,
			type,
		} as any);

		formData.append('fuel_record_id', fuelRecordId);

		const token = await AsyncStorage.getItem('auth_token');
		const headers: Record<string, string> = {};
		if (token) {
			headers['Authorization'] = `Bearer ${token}`;
		}

		const res = await fetch(`${BASE_URL}/fuel-invoices/upload`, {
			method: 'POST',
			headers,
			body: formData,
		});

		if (!res.ok) {
			const errorText = await res.text();
			throw new Error(errorText || 'Invoice upload failed');
		}

		return (await res.json()) as {
			invoice_id: string;
			image_url: string;
			status: string;
		};
	},
	async getInvoice(invoiceId: string) {
		return request<{
			id: string;
			fuel_record_id: string;
			image_url: string;
			status: 'pending' | 'processing' | 'extracted' | 'failed';
			total_amount?: number;
			fuel_quantity?: number;
			unit_price?: number;
			invoice_number?: string;
			station_name?: string;
			raw_text?: string;
			ocr_confidence?: number;
			error_message?: string;
			created_at: string;
			updated_at: string;
		}>(`/fuel-invoices/${invoiceId}`, { method: 'GET' });
	},
	async getProfile() {
		return request<LoginResponse['user']>('/auth/profile', {
			method: 'GET',
		});
	},
	async updateProfile(data: { full_name?: string; phone?: string; avatar_url?: string }) {
		return request<LoginResponse['user']>('/auth/profile', {
			method: 'PUT',
			body: JSON.stringify(data),
		});
	},

	// Reports APIs
	async getTripReportData(tripId: string) {
		return request<any>(`/reports/trip/${tripId}/data`, {
			method: 'GET',
		});
	},
	async generateTripReport(tripId: string) {
		// Returns PDF file URL
		const token = await AsyncStorage.getItem('auth_token');
		return `${BASE_URL}/reports/trip/${tripId}?token=${token}`;
	},
	async listReports() {
		return request<{ reports: any[] }>('/reports', {
			method: 'GET',
		});
	},

	// Trip Cargo APIs (WMS Integration)
	async getTripCargo(tripId: string) {
		return request<Array<{
			id: string;
			product_id: string;
			product_name: string;
			product_code: string;
			quantity: number;
			unit: string;
			weight?: number;
			volume?: number;
			status: string;
		}>>(`/trips/${tripId}/cargo`, { method: 'GET' });
	},

	// Generic HTTP methods for SOS
	async get(url: string) {
		return request(url, { method: 'GET' });
	},
	async post(url: string, data: any) {
		return request(url, {
			method: 'POST',
			body: JSON.stringify(data),
		});
	},
	async put(url: string, data: any) {
		return request(url, {
			method: 'PUT',
			body: JSON.stringify(data),
		});
	},
	async delete(url: string) {
		return request(url, { method: 'DELETE' });
	},
};

// Emergency SOS APIs
export type SOSType = 'manual' | 'auto_crash' | 'auto_timeout';
export type SOSSeverity = 'low' | 'medium' | 'high' | 'critical';
export type SOSStatus = 'pending' | 'acknowledged' | 'responding' | 'resolved' | 'false_alarm';

export type EmergencySOS = {
	id: string;
	driver_id: string;
	trip_id?: string;
	latitude: number;
	longitude: number;
	accuracy?: number;
	altitude?: number;
	speed?: number;
	heading?: number;
	sos_type: SOSType;
	severity: SOSSeverity;
	status: SOSStatus;
	impact_g_force?: number;
	speed_change?: number;
	driver_note?: string;
	responder_note?: string;
	media_urls?: string[];
	acknowledged_at?: string;
	acknowledged_by?: string;
	responded_at?: string;
	responded_by?: string;
	resolved_at?: string;
	resolved_by?: string;
	created_at: string;
	updated_at: string;
};

export type EmergencyContact = {
	id: string;
	driver_id: string;
	contact_name: string;
	contact_phone: string;
	relationship?: string;
	priority: number;
	is_active: boolean;
	created_at: string;
	updated_at: string;
};

export const sosApi = {
	async createSOS(payload: {
		trip_id?: string;
		latitude: number;
		longitude: number;
		accuracy?: number;
		altitude?: number;
		speed?: number;
		heading?: number;
		sos_type: SOSType;
		impact_g_force?: number;
		speed_change?: number;
		driver_note?: string;
		media_urls?: string[];
	}) {
		return request<{ id: string; message: string }>('/sos', {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},

	async getSOSHistory(params?: { driver_id?: string; status?: string; limit?: number }) {
		const query = new URLSearchParams(params as any).toString();
		return request<EmergencySOS[]>(`/sos/history${query ? `?${query}` : ''}`, {
			method: 'GET',
		});
	},

	async getSOSDetail(id: string) {
		return request<EmergencySOS>(`/sos/${id}`, {
			method: 'GET',
		});
	},

	async getSOSActions(id: string) {
		return request<any[]>(`/sos/${id}/actions`, {
			method: 'GET',
		});
	},

	async getEmergencyContacts() {
		return request<EmergencyContact[]>('/emergency-contacts', {
			method: 'GET',
		});
	},

	async createEmergencyContact(payload: {
		contact_name: string;
		contact_phone: string;
		relationship?: string;
		priority: number;
	}) {
		return request<{ id: string; message: string }>('/emergency-contacts', {
			method: 'POST',
			body: JSON.stringify(payload),
		});
	},

	async deleteEmergencyContact(id: string) {
		return request<{ message: string }>(`/emergency-contacts/${id}`, {
			method: 'DELETE',
		});
	},
};
