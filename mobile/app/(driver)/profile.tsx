import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/store/auth';
import { router } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function ProfileScreen() {
	const { user, signOut } = useAuth();
	const scheme = useColorScheme() ?? 'light';
	return (
		<ThemedView style={{ flex: 1, padding: 16 }}>
			<ThemedText type="title">Tài khoản</ThemedText>
			<View style={{ height: 12 }} />
			<ThemedText>Họ tên: {user?.full_name}</ThemedText>
			<ThemedText>Email: {user?.email}</ThemedText>
			<ThemedText>Vai trò: {user?.role}</ThemedText>
			<View style={{ flex: 1 }} />
			<TouchableOpacity
				onPress={async () => {
					await signOut();
					router.replace('/login');
				}}
				style={[styles.btn, { backgroundColor: Colors[scheme].tint }]}
			>
				<ThemedText style={{ color: '#1A1A1A', fontWeight: '700' }}>Đăng xuất</ThemedText>
			</TouchableOpacity>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	btn: { padding: 14, borderRadius: 12, alignItems: 'center' },
});


