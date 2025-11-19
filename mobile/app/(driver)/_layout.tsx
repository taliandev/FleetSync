import { Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/store/auth';
import { router } from 'expo-router';

export default function DriverTabs() {
	const { token, loading } = useAuth();

	useEffect(() => {
		if (!loading && !token) {
			router.replace('/login');
		}
	}, [loading, token]);

	return (
		<Tabs
			screenOptions={{
				tabBarActiveTintColor: '#F2C94C',
				tabBarInactiveTintColor: '#666666',
				headerShown: false,
				tabBarButton: HapticTab,
				tabBarStyle: {
					backgroundColor: '#0A0A0A',
					borderTopColor: '#1A1A1A',
					borderTopWidth: 1,
					height: 60,
					paddingBottom: 8,
					paddingTop: 8,
				},
				tabBarLabelStyle: {
					fontSize: 11,
					fontWeight: '700',
					textTransform: 'uppercase',
					letterSpacing: 0.5,
				},
			}}>
			{/* Main Tabs - Visible in Tab Bar */}
			<Tabs.Screen
				name="home"
				options={{
					title: 'Home',
					tabBarIcon: ({ color }) => <IconSymbol size={24} name="home" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="track/index"
				options={{
					title: 'Track',
					tabBarIcon: ({ color }) => <IconSymbol size={24} name="trips" color={color}/>,
				}}
			/>
			<Tabs.Screen
				name="notifications"
				options={{
					title: 'Thông báo',
					tabBarIcon: ({ color }) => <IconSymbol size={24} name="notifications" color={color} />,
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: 'Profile',
					tabBarIcon: ({ color }) => <IconSymbol size={24} name="profile" color={color} />,
				}}
			/>

			{/* Hidden Routes - Not shown in tab bar but still accessible */}
			<Tabs.Screen
				name="trips/index"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="change-password"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="help"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="edit-profile"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="privacy"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="terms"
				options={{
					href: null,
				}}
			/>

			<Tabs.Screen
				name="trips/[id]"
				options={{
					href: null,
				}}
			/>
			<Tabs.Screen
				name="incidents/new"
				options={{
					href: null,
				}}
			/>
		</Tabs>
	);
}


