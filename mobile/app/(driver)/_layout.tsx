import { Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/store/auth';
import { useNotifications } from '@/store/notifications';
import { router } from 'expo-router';
import { api } from '@/lib/api';

export default function DriverTabs() {
	const { token, loading } = useAuth();
	const { unreadCount, setUnreadCount } = useNotifications();

	useEffect(() => {
		if (!loading && !token) {
			router.replace('/login');
		}
	}, [loading, token]);

	// Poll for unread notifications count
	useEffect(() => {
		if (!token) return;

		const fetchUnreadCount = async () => {
			try {
				const notifications = await api.getNotifications();
				const count = notifications.filter((n: any) => !n.read).length;
				setUnreadCount(count);
			} catch (error) {
				console.error('Failed to fetch unread count:', error);
			}
		};

		// Initial fetch
		fetchUnreadCount();

		// Poll every 30 seconds
		const interval = setInterval(fetchUnreadCount, 30000);

		return () => clearInterval(interval);
	}, [token]);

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
					tabBarIcon: ({ color }) => (
						<View style={{ position: 'relative' }}>
							<IconSymbol size={24} name="notifications" color={color} />
							{unreadCount > 0 && (
								<View
									style={{
										position: 'absolute',
										top: -4,
										right: -8,
										backgroundColor: '#F55555',
										borderRadius: 10,
										minWidth: 18,
										height: 18,
										alignItems: 'center',
										justifyContent: 'center',
										paddingHorizontal: 4,
										borderWidth: 2,
										borderColor: '#0A0A0A',
									}}
								>
									<Text
										style={{
											color: '#FFFFFF',
											fontSize: 10,
											fontWeight: '700',
										}}
									>
										{unreadCount > 99 ? '99+' : unreadCount}
									</Text>
								</View>
							)}
						</View>
					),
				}}
			/>
			<Tabs.Screen
				name="chat"
				options={{
					title: 'Chat',
					tabBarIcon: ({ color }) => <IconSymbol size={24} name="send" color={color} />,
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
				name="incidents/[id]"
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
				name="statistics"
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
				name="emergency-contacts"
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
				name="trips/pod-delivery"
				options={{
					href: null,
				}}
			/>
			
			<Tabs.Screen
				name="trips/pod-loading"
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
				name="dev-tools"
				options={{
					href: null,
				}}
			/>

			<Tabs.Screen
				name="fuel/invoice"
				options={{
					href: null,
				}}
			/>

			
			<Tabs.Screen
				name="chat/index"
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


