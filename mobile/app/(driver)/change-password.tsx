import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api } from '@/lib/api';

export default function ChangePasswordScreen() {
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [loading, setLoading] = useState(false);

	const handleChangePassword = async () => {
		// Validation
		if (!currentPassword || !newPassword || !confirmPassword) {
			Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
			return;
		}

		if (newPassword.length < 6) {
			Alert.alert('Lỗi', 'Mật khẩu mới phải có ít nhất 6 ký tự');
			return;
		}

		if (newPassword !== confirmPassword) {
			Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
			return;
		}

		setLoading(true);
		try {
			await api.changePassword({
				current_password: currentPassword,
				new_password: newPassword,
			});

			Alert.alert(
				'Thành công',
				'Đã đổi mật khẩu thành công',
				[
					{
						text: 'OK',
						onPress: () => router.back(),
					},
				]
			);
		} catch (error: any) {
			Alert.alert('Lỗi', error?.message || 'Không thể đổi mật khẩu');
		} finally {
			setLoading(false);
		}
	};

	return (
		<ThemedView style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
					<ThemedText style={styles.backText}>←</ThemedText>
				</TouchableOpacity>
				<ThemedText style={styles.headerTitle}>Đổi mật khẩu</ThemedText>
				<View style={{ width: 40 }} />
			</View>

			<View style={styles.content}>
				<View style={styles.form}>
					{/* Current Password */}
					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>MẬT KHẨU HIỆN TẠI</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="••••••••"
							placeholderTextColor="#6B7280"
							secureTextEntry
							value={currentPassword}
							onChangeText={setCurrentPassword}
							autoCapitalize="none"
						/>
					</View>

					{/* New Password */}
					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>MẬT KHẨU MỚI</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="••••••••"
							placeholderTextColor="#6B7280"
							secureTextEntry
							value={newPassword}
							onChangeText={setNewPassword}
							autoCapitalize="none"
						/>
						<ThemedText style={styles.helperText}>Tối thiểu 6 ký tự</ThemedText>
					</View>

					{/* Confirm Password */}
					<View style={styles.inputGroup}>
						<ThemedText style={styles.label}>XÁC NHẬN MẬT KHẨU</ThemedText>
						<TextInput
							style={styles.input}
							placeholder="••••••••"
							placeholderTextColor="#6B7280"
							secureTextEntry
							value={confirmPassword}
							onChangeText={setConfirmPassword}
							autoCapitalize="none"
						/>
					</View>

					{/* Security Tips */}
					<View style={styles.tipsCard}>
						<ThemedText style={styles.tipsTitle}>💡 Bảo mật</ThemedText>
						<ThemedText style={styles.tipsText}>
							• Sử dụng mật khẩu mạnh{'\n'}
							• Kết hợp chữ, số và ký tự đặc biệt{'\n'}
							• Không chia sẻ mật khẩu
						</ThemedText>
					</View>
				</View>

				{/* Submit Button */}
				<TouchableOpacity
					onPress={handleChangePassword}
					style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
					disabled={loading}
				>
					{loading ? (
						<ActivityIndicator color="#1A1A1A" />
					) : (
						<ThemedText style={styles.submitBtnText}>CẬP NHẬT MẬT KHẨU</ThemedText>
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
