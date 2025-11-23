import axios from 'axios';
import { ProofOfDelivery, PODResponse } from '@/types/pod';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  let token = '';
  try {
    token = localStorage.getItem('token') || '';
    if (!token) {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        token = parsed?.state?.token || '';
      }
    }
  } catch {}

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const podService = {
  // Get POD by trip ID
  getPODByTrip: async (tripId: string): Promise<PODResponse> => {
    const response = await api.get(`/pod/trip/${tripId}`);
    return response.data;
  },

  // Get POD by ID
  getPODById: async (podId: string): Promise<ProofOfDelivery> => {
    const response = await api.get(`/pod/${podId}`);
    return response.data;
  },

  // List all PODs
  listPODs: async (page = 1, limit = 20): Promise<ProofOfDelivery[]> => {
    const response = await api.get('/pod', { params: { page, limit } });
    return response.data;
  },

  // Download POD PDF
  downloadPDF: (podId: string): string => {
    return `${api.defaults.baseURL}/pod/${podId}/pdf`;
  },
};
