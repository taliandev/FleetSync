import { Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/store/auth';
import { router } from 'expo-router';

export default function DriverTabs() {
	const colorScheme = useColorScheme();
	const { token, loading } = useAuth();

	useEffect(() => {
		if (!loading && !token) {
			router.replace('/login');
		}
	}, [loading, token]);

	return (
		<Tabs
			screenOptions={{
				tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
				headerShown: false,
				tabBarButton: HapticTab,
			}}>
			<Tabs.Screen
				name="home"
				options={{
					title: 'Home',
					tabBarIcon: ({ color }) => <IconSymbol size={26} name="home" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="trips/index"
				options={{
					title: 'Chuyến',
					tabBarIcon: ({ color }) => <IconSymbol size={26} name="trips" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="notifications"
				options={{
					title: 'Thông báo',
					tabBarIcon: ({ color }) => <IconSymbol size={26} name="notifications" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: 'Tài khoản',
					tabBarIcon: ({ color }) => <IconSymbol size={26} name="profile" color={color} />,
				}}
			/>
		</Tabs>
	);
}


