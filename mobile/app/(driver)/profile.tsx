import React from 'react';
import { StyleSheet, TouchableOpacity, View, ScrollView } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/store/auth';
import { router } from 'expo-router';

export default function ProfileScreen() {
	const { user, signOut } = useAuth();

	const handleLogout = async () => {
		await signOut();
		router.replace('/login');
	};

	return (
		<ThemedView style={styles.container}>
			<ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
				{/* Header Section */}
				<View style={styles.header}>
					<View style={styles.avatarContainer}>
						<View style={styles.avatar}>
							<ThemedText style={styles.avatarText}>
								{user?.full_name?.charAt(0).toUpperCase() ?? 'D'}
							</ThemedText>
						</View>
					</View>
					<ThemedText style={styles.name}>{user?.full_name ?? 'Driver'}</ThemedText>
					<ThemedText style={styles.email}>{user?.email ?? ''}</ThemedText>
					<View style={styles.statusContainer}>
						<View style={styles.statusDot} />
						<ThemedText style={styles.statusText}>Đang hoạt động</ThemedText>
					</View>
				</View>

				{/* Account Info Section */}
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>Thông tin tài khoản</ThemedText>
					<View style={styles.card}>
						<View style={styles.infoItem}>
							<ThemedText style={styles.infoLabel}>Họ và tên</ThemedText>
							<ThemedText style={styles.infoValue}>{user?.full_name ?? '—'}</ThemedText>
						</View>
						<View style={styles.infoItem}>
							<ThemedText style={styles.infoLabel}>Email</ThemedText>
							<ThemedText style={styles.infoValue}>{user?.email ?? '—'}</ThemedText>
						</View>
						<View style={styles.infoItem}>
							<ThemedText style={styles.infoLabel}>Vai trò</ThemedText>
							<View style={styles.roleBadge}>
								<ThemedText style={styles.roleBadgeText}>Tài xế</ThemedText>
							</View>
						</View>
					</View>
				</View>

				{/* Actions Section */}
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>Cài đặt</ThemedText>
					<View style={styles.card}>
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/edit-profile')}>
							<ThemedText style={styles.actionText}>Thông tin cá nhân</ThemedText>
						</TouchableOpacity>
						<View style={styles.divider} />
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/change-password')}>
							<ThemedText style={styles.actionText}>Đổi mật khẩu</ThemedText>
						</TouchableOpacity>
						<View style={styles.divider} />
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/notifications')}>
							<ThemedText style={styles.actionText}>Thông báo</ThemedText>
						</TouchableOpacity>
					</View>
				</View>

				{/* Support Section */}
				<View style={styles.section}>
					<ThemedText style={styles.sectionTitle}>Hỗ trợ</ThemedText>
					<View style={styles.card}>
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/help')}>
							<ThemedText style={styles.actionText}>Trung tâm trợ giúp</ThemedText>
						</TouchableOpacity>
						<View style={styles.divider} />
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/terms')}>
							<ThemedText style={styles.actionText}>Điều khoản sử dụng</ThemedText>
						</TouchableOpacity>
						<View style={styles.divider} />
						<TouchableOpacity style={styles.actionItem} onPress={() => router.push('/(driver)/privacy')}>
							<ThemedText style={styles.actionText}>Chính sách bảo mật</ThemedText>
						</TouchableOpacity>
					</View>
				</View>

				{/* Logout Button */}
				<TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
					<ThemedText style={styles.logoutText}>Đăng xuất</ThemedText>
				</TouchableOpacity>

				{/* Version */}
				<ThemedText style={styles.version}>Version 1.0.0</ThemedText>
			</ScrollView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	scroll: {
		paddingTop: 20,
		paddingBottom: 40,
	},
	header: {
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingBottom: 32,
	},
	avatarContainer: {
		marginBottom: 16,
	},
	avatar: {
		width: 96,
		height: 96,
		borderRadius: 48,
		backgroundColor: '#F2C94C',
		alignItems: 'center',
		justifyContent: 'center',
	},
	avatarText: {
		fontSize: 40,
		fontWeight: '900',
		color: '#1A1A1A',
	},
	name: {
		fontSize: 28,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 4,
	},
	email: {
		fontSize: 15,
		color: '#9CA3AF',
		marginBottom: 12,
	},
	statusContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		paddingHorizontal: 12,
		paddingVertical: 6,
		backgroundColor: 'rgba(74, 222, 128, 0.1)',
		borderRadius: 20,
	},
	statusDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: '#4ADE80',
	},
	statusText: {
		fontSize: 13,
		fontWeight: '600',
		color: '#4ADE80',
	},
	section: {
		marginBottom: 24,
		paddingHorizontal: 20,
	},
	sectionTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: '#9CA3AF',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 12,
	},
	card: {
		backgroundColor: '#1A1A1A',
		borderRadius: 16,
		padding: 4,
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	infoItem: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingVertical: 16,
		paddingHorizontal: 16,
	},
	infoLabel: {
		fontSize: 15,
		color: '#9CA3AF',
	},
	infoValue: {
		fontSize: 15,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	roleBadge: {
		backgroundColor: '#F2C94C',
		paddingHorizontal: 12,
		paddingVertical: 4,
		borderRadius: 12,
	},
	roleBadgeText: {
		fontSize: 13,
		fontWeight: '700',
		color: '#1A1A1A',
	},
	actionItem: {
		paddingVertical: 16,
		paddingHorizontal: 16,
	},
	actionText: {
		fontSize: 15,
		fontWeight: '500',
		color: '#FFFFFF',
	},
	divider: {
		height: 1,
		backgroundColor: '#2D2D2D',
		marginHorizontal: 16,
	},
	logoutBtn: {
		marginHorizontal: 20,
		marginTop: 8,
		backgroundColor: '#DC2626',
		borderRadius: 12,
		paddingVertical: 16,
		alignItems: 'center',
	},
	logoutText: {
		fontSize: 15,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	version: {
		textAlign: 'center',
		fontSize: 13,
		color: '#6B7280',
		marginTop: 24,
	},
});
