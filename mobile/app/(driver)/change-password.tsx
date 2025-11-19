import React, { useState } from 'react';
import { 
	ActivityIndicator, 
	Alert, 
	KeyboardAvoidingView, 
	Platform, 
	ScrollView, 
	StyleSheet, 
	TextInput, 
	TouchableOpacity, 
	View 
} from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api } from '@/lib/api';

export default function ChangePasswordScreen() {
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [showCurrent, setShowCurrent] = useState(false);
	const [showNew, setShowNew] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);

	const handleChangePassword = async () => {
		// Validation
		if (!currentPassword.trim()) {
			Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu hiện tại');
			return;
		}

		if (!newPassword.trim()) {
			Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu mới');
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

		if (currentPassword === newPassword) {
			Alert.alert('Lỗi', 'Mật khẩu mới phải khác mật khẩu hiện tại');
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
				'Mật khẩu đã được thay đổi',
				[
					{
						text: 'OK',
						onPress: () => router.back(),
					},
				]
			);
		} catch (error: any) {
			Alert.alert(
				'Lỗi',
				error?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.'
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<ThemedView style={styles.container}>
			<KeyboardAvoidingView 
				behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
				style={{ flex: 1 }}
			>
				<ScrollView 
					contentContainerStyle={styles.scroll}
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
				>
					<View style={styles.header}>
						<ThemedText style={styles.title}>Đổi mật khẩu</ThemedText>
						<ThemedText style={styles.subtitle}>
							Nhập mật khẩu hiện tại và mật khẩu mới của bạn
						</ThemedText>
					</View>

					<View style={styles.form}>
						{/* Current Password */}
						<View style={styles.inputGroup}>
							<ThemedText style={styles.label}>Mật khẩu hiện tại</ThemedText>
							<View style={styles.inputContainer}>
								<TextInput
									style={styles.input}
									value={currentPassword}
									onChangeText={setCurrentPassword}
									placeholder="Nhập mật khẩu hiện tại"
									placeholderTextColor="#6B7280"
									secureTextEntry={!showCurrent}
									autoCapitalize="none"
									autoCorrect={false}
								/>
								<TouchableOpacity 
									onPress={() => setShowCurrent(!showCurrent)}
									style={styles.eyeBtn}
								>
									<ThemedText style={styles.eyeText}>
										{showCurrent ? '👁️' : '👁️‍🗨️'}
									</ThemedText>
								</TouchableOpacity>
							</View>
						</View>

						{/* New Password */}
						<View style={styles.inputGroup}>
							<ThemedText style={styles.label}>Mật khẩu mới</ThemedText>
							<View style={styles.inputContainer}>
								<TextInput
									style={styles.input}
									value={newPassword}
									onChangeText={setNewPassword}
									placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
									placeholderTextColor="#6B7280"
									secureTextEntry={!showNew}
									autoCapitalize="none"
									autoCorrect={false}
								/>
								<TouchableOpacity 
									onPress={() => setShowNew(!showNew)}
									style={styles.eyeBtn}
								>
									<ThemedText style={styles.eyeText}>
										{showNew ? '👁️' : '👁️‍🗨️'}
									</ThemedText>
								</TouchableOpacity>
							</View>
						</View>

						{/* Confirm Password */}
						<View style={styles.inputGroup}>
							<ThemedText style={styles.label}>Xác nhận mật khẩu mới</ThemedText>
							<View style={styles.inputContainer}>
								<TextInput
									style={styles.input}
									value={confirmPassword}
									onChangeText={setConfirmPassword}
									placeholder="Nhập lại mật khẩu mới"
									placeholderTextColor="#6B7280"
									secureTextEntry={!showConfirm}
									autoCapitalize="none"
									autoCorrect={false}
								/>
								<TouchableOpacity 
									onPress={() => setShowConfirm(!showConfirm)}
									style={styles.eyeBtn}
								>
									<ThemedText style={styles.eyeText}>
										{showConfirm ? '👁️' : '👁️‍🗨️'}
									</ThemedText>
								</TouchableOpacity>
							</View>
						</View>

						{/* Password Requirements */}
						<View style={styles.requirements}>
							<ThemedText style={styles.requirementTitle}>Yêu cầu mật khẩu:</ThemedText>
							<ThemedText style={styles.requirementText}>• Tối thiểu 6 ký tự</ThemedText>
							<ThemedText style={styles.requirementText}>• Khác với mật khẩu hiện tại</ThemedText>
						</View>
					</View>

					<View style={styles.actions}>
						<TouchableOpacity 
							onPress={() => router.back()}
							style={styles.cancelBtn}
							disabled={loading}
						>
							<ThemedText style={styles.cancelText}>Hủy</ThemedText>
						</TouchableOpacity>

						<TouchableOpacity 
							onPress={handleChangePassword}
							style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
							disabled={loading}
						>
							{loading ? (
								<ActivityIndicator color="#1A1A1A" />
							) : (
								<ThemedText style={styles.submitText}>Đổi mật khẩu</ThemedText>
							)}
						</TouchableOpacity>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#0A0A0A',
	},
	scroll: {
		padding: 20,
		paddingTop: 40,
	},
	header: {
		marginBottom: 32,
	},
	title: {
		fontSize: 28,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 8,
	},
	subtitle: {
		fontSize: 15,
		color: '#9CA3AF',
		lineHeight: 22,
	},
	form: {
		marginBottom: 32,
	},
	inputGroup: {
		marginBottom: 20,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#D1D5DB',
		marginBottom: 8,
	},
	inputContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#1A1A1A',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	input: {
		flex: 1,
		padding: 16,
		fontSize: 15,
		color: '#FFFFFF',
	},
	eyeBtn: {
		padding: 16,
	},
	eyeText: {
		fontSize: 20,
	},
	requirements: {
		marginTop: 8,
		padding: 16,
		backgroundColor: '#1A1A1A',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	requirementTitle: {
		fontSize: 13,
		fontWeight: '600',
		color: '#D1D5DB',
		marginBottom: 8,
	},
	requirementText: {
		fontSize: 13,
		color: '#9CA3AF',
		marginBottom: 4,
	},
	actions: {
		flexDirection: 'row',
		gap: 12,
	},
	cancelBtn: {
		flex: 1,
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		backgroundColor: '#1A1A1A',
		borderWidth: 1,
		borderColor: '#2D2D2D',
	},
	cancelText: {
		fontSize: 15,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	submitBtn: {
		flex: 1,
		padding: 16,
		borderRadius: 12,
		alignItems: 'center',
		backgroundColor: '#F2C94C',
	},
	submitBtnDisabled: {
		opacity: 0.5,
	},
	submitText: {
		fontSize: 15,
		fontWeight: '700',
		color: '#1A1A1A',
	},
});
