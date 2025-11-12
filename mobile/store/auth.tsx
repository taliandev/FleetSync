import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, LoginResponse } from '@/lib/api';

type AuthContextType = {
	token: string | null;
	user: LoginResponse['user'] | null;
	signIn: (email: string, password: string) => Promise<void>;
	signOut: () => Promise<void>;
	loading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [token, setToken] = useState<string | null>(null);
	const [user, setUser] = useState<LoginResponse['user'] | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		(async () => {
			const stored = await AsyncStorage.getItem('auth_token');
			const userJson = await AsyncStorage.getItem('auth_user');
			if (stored) setToken(stored);
			if (userJson) setUser(JSON.parse(userJson));
			setLoading(false);
		})();
	}, []);

	const signIn = async (email: string, password: string) => {
		const res = await api.login(email, password);
		await AsyncStorage.setItem('auth_token', res.token);
		await AsyncStorage.setItem('auth_user', JSON.stringify(res.user));
		setToken(res.token);
		setUser(res.user);
	};

	const signOut = async () => {
		await AsyncStorage.multiRemove(['auth_token', 'auth_user']);
		setToken(null);
		setUser(null);
	};

	const value = useMemo(() => ({ token, user, signIn, signOut, loading }), [token, user, loading]);
	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error('useAuth must be used within AuthProvider');
	return ctx;
}


