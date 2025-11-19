import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'http://192.168.1.119:8080/api';
const WS_URL_BASE = BASE_URL.replace(/^http/, 'ws');

export type LoginResponse = {
	token: string;
	user: {
		id: string;
		email: string;
		full_name: string;
		role: 'driver' | 'manager' | 'admin';
		status: string;
	};
};

async function getAuthHeaders() {
	const token = await AsyncStorage.getItem('auth_token');
	return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
		...(options.headers as Record<string, string> | undefined),
	};
	const auth = await getAuthHeaders();
	Object.assign(headers, auth);

	const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
	if (!res.ok) {
		const text = await res.text().catch(() => '');
		throw new Error(text || `Request failed: ${res.status}`);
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
		description?: string;
		image_urls?: string[];
		latitude?: number;
		longitude?: number;
	}) {
		return request<unknown>('/incidents', { method: 'POST', body: JSON.stringify(payload) });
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
};
