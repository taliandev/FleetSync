import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { api, LoginResponse } from '@/lib/api';

interface AuthStore {
	// State
	token: string | null;
	user: LoginResponse['user'] | null;
	loading: boolean;
	
	// Actions
	signIn: (email: string, password: string) => Promise<void>;
	signOut: () => Promise<void>;
	initialize: () => Promise<void>;
	refreshProfile: () => Promise<void>;
	setToken: (token: string | null) => void;
	setUser: (user: LoginResponse['user'] | null) => void;
}

export const useAuth = create<AuthStore>((set, get) => ({
	// Initial state
	token: null,
	user: null,
	loading: true,
	
	// Initialize from AsyncStorage
	initialize: async () => {
		try {
			console.log('🔄 Initializing auth from AsyncStorage...');
			const stored = await AsyncStorage.getItem('auth_token');
			const userJson = await AsyncStorage.getItem('auth_user');
			
			if (stored) {
				console.log('✅ Token found in AsyncStorage');
				console.log('Token preview:', stored.substring(0, 50) + '...');
			} else {
				console.log('⚠️ No token found in AsyncStorage');
			}
			
			set({
				token: stored || null,
				user: userJson ? JSON.parse(userJson) : null,
				loading: false,
			});
		} catch (error) {
			console.error('❌ Failed to initialize auth:', error);
			set({ loading: false });
		}
	},
	
	// Sign in
	signIn: async (email: string, password: string) => {
		try {
			console.log('🔐 Signing in...');
			const res = await api.login(email, password);
			
			console.log('✅ Login successful, saving token...');
			console.log('Token preview:', res.token.substring(0, 50) + '...');
			console.log('User:', res.user.email, res.user.role);
			
			// Save to AsyncStorage
			await AsyncStorage.setItem('auth_token', res.token);
			await AsyncStorage.setItem('auth_user', JSON.stringify(res.user));
			
			console.log('✅ Token saved to AsyncStorage');
			
			// Update state
			set({
				token: res.token,
				user: res.user,
			});
			
			console.log('✅ Auth state updated');
		} catch (error) {
			console.error('❌ Sign in failed:', error);
			throw error;
		}
	},
	
	// Sign out
	signOut: async () => {
		try {
			// Clear AsyncStorage
			await AsyncStorage.multiRemove(['auth_token', 'auth_user']);
			
			// Clear state
			set({
				token: null,
				user: null,
			});
		} catch (error) {
			console.error('Sign out failed:', error);
			throw error;
		}
	},
	
	// Refresh profile from API
	refreshProfile: async () => {
		try {
			const profile = await api.getProfile();
			set({ user: profile });
			
			// Update AsyncStorage
			await AsyncStorage.setItem('auth_user', JSON.stringify(profile));
		} catch (error) {
			console.error('Failed to refresh profile:', error);
		}
	},
	
	// Setters (for manual updates if needed)
	setToken: (token: string | null) => set({ token }),
	setUser: (user: LoginResponse['user'] | null) => set({ user }),
}));


