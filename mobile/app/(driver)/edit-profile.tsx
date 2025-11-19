import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/store/auth';

export default function EditProfileScreen() {
	const { user } = useAuth();
	const [fullName, setFullName] = useState(user?.full_name || '');
	const [email, setEmail] = useState(user?.email || '');
	const [phone, setPhone] = useState('');
	const [loading, setLoading] = useState(false);

	const handleSave = async () => {
		if (!fullName.trim()) {
			Alert.alert('Lỗi', 'Vui lòng nhập họ tên');
			return;
		}

		if (!email.trim()) {
			Alert.alert('Lỗi', 'Vui lòng nhập email');
			return;
		}

		setLoading(true);
		try {
			// TODO: Call API to update profile
			// await api.updateProfile({ full_name: fullName, email, phone });
			
			Alert.alert(
				'Thành công',
				'Đã cập nhật thông tin thành công',
				[{ text: 'OK', onPress: () => router.back() }]
			);
		} catch (error: any) {
			Alert.alert('Lỗi', error?.message || 'Không thể cập nhật thông tin');
		} finally {
			setLoading(false);
		}
	};

	return (
		<ThemedView style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>← Quay lại</ThemedText>
				</TouchableOpacity>
				<ThemedText type="title">Thông tin cá nhân</ThemedText>
			</View>

			<View style={styles.content}>
				<View style={styles.form}>
					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>Họ và tên</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="Nhập họ và tên"
							placeholderTextColor="#6B7280"
							value={fullName}
							onChangeText={setFullName}
							autoCapitalize="words"
						/>
					</View>

					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>Email</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="Nhập email"
							placeholderTextColor="#6B7280"
							value={email}
							onChangeText={setEmail}
							keyboardType="email-address"
							autoCapitalize="none"
						/>
					</View>

					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>Số điện thoại</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="Nhập số điện thoại"
							placeholderTextColor="#6B7280"
							value={phone}
							onChangeText={setPhone}
							keyboardType="phone-pad"
						/>
					</View>

					<View style={styles.hint}>
						<ThemedText style={styles.hintText}>
							Thông tin này sẽ được sử dụng để liên hệ và xác thực tài khoản của bạn.
						</ThemedText>
					</View>
				</View>

				<TouchableOpacity
					onPress={handleSave}
					style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
					disabled={loading}
				>
					{loading ? (
						<ActivityIndicator color="#1A1A1A" />
					) : (
						<ThemedText style={styles.submitBtnText}>Lưu thay đổi</ThemedText>
					)}
				</TouchableOpacity>
			</View>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	header: {
		padding: 20,
		paddingTop: 60,
		gap: 16,
	},
	backBtn: {
		alignSelf: 'flex-start',
	},
	backText: {
		fontSize: 15,
		color: '#F2C94C',
		fontWeight: '600',
	},
	content: {
		flex: 1,
		padding: 20,
		justifyContent: 'space-between',
	},
	form: {
		gap: 24,
	},
	inputGroup: {
		gap: 8,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#D1D5DB',
	},
	input: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 16,
		fontSize: 15,
		color: '#FFFFFF',
	},
	hint: {
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
		borderRadius: 12,
		padding: 16,
	},
	hintText: {
		fontSize: 13,
		color: '#9CA3AF',
		lineHeight: 20,
	},
	submitBtn: {
		backgroundColor: '#F2C94C',
		borderRadius: 12,
		padding: 16,
		alignItems: 'center',
		minHeight: 52,
		justifyContent: 'center',
	},
	submitBtnDisabled: {
		opacity: 0.6,
	},
	submitBtnText: {
		fontSize: 15,
		fontWeight: '700',
		color: '#1A1A1A',
	},
});
