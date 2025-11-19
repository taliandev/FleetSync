import React, { useState } from 'react';
import {
	Alert,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	View,
	ActivityIndicator,
	ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/store/auth';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
	const colorScheme = useColorScheme() ?? 'light';
	const { signIn } = useAuth();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);

	const onSubmit = async () => {
		if (!email.trim() || !password) {
			Alert.alert('Thông báo', 'Vui lòng nhập đầy đủ thông tin');
			return;
		}

		try {
			setLoading(true);
			await signIn(email.trim(), password);
			router.replace('/(driver)/trips');
		} catch (e: any) {
			Alert.alert(
				'Đăng nhập thất bại',
				e?.message || 'Email hoặc mật khẩu không đúng'
			);
		} finally {
			setLoading(false);
		}
	};

	const isDark = colorScheme === 'dark';

	return (
		<ThemedView
			style={[
				styles.container,
				{ backgroundColor: isDark ? '#000000' : '#FFFFFF' },
			]}
		>
			<ScrollView
				contentContainerStyle={styles.scrollContent}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
				<View style={styles.header}>
					<LinearGradient
						colors={
							isDark
								? ['#000000', '#1a1a1a', '#000000']
								: ['#FFFFFF', '#F5F5F5', '#FFFFFF']
						}
						style={styles.headerGradient}
					>
						<View
							style={[
								styles.logo,
								{
									backgroundColor: isDark ? '#FFFFFF' : '#000000',
								},
							]}
						>
							<ThemedText
								style={[
									styles.logoText,
									{ color: isDark ? '#000000' : '#FFFFFF' },
								]}
							>
								S
							</ThemedText>
						</View>
						<ThemedText
							style={[
								styles.title,
								{ color: isDark ? '#FFFFFF' : '#000000' },
							]}
						>
							SLog Driver
						</ThemedText>
						<ThemedText
							style={[
								styles.subtitle,
								{ color: isDark ? '#999999' : '#666666' },
							]}
						>
							Hệ thống quản lý vận chuyển
						</ThemedText>
					</LinearGradient>
				</View>

				{/* Form */}
				<View style={styles.form}>
					<ThemedText
						style={[
							styles.welcome,
							{ color: isDark ? '#FFFFFF' : '#000000' },
						]}
					>
						Chào mừng trở lại
					</ThemedText>

					{/* Email - SIMPLE */}
					<View style={styles.inputGroup}>
						<ThemedText
							style={[
								styles.label,
								{ color: isDark ? '#CCCCCC' : '#333333' },
							]}
						>
							EMAIL
						</ThemedText>
						<TextInput
							placeholder="your.email@example.com"
							autoCapitalize="none"
							keyboardType="email-address"
							value={email}
							onChangeText={setEmail}
							style={[
								styles.input,
								{
									backgroundColor: isDark ? '#1a1a1a' : '#F8F8F8',
									borderColor: isDark ? '#333333' : '#E0E0E0',
									color: isDark ? '#FFFFFF' : '#000000',
								},
							]}
							placeholderTextColor={isDark ? '#666666' : '#999999'}
						/>
					</View>

					{/* Password - SIMPLE */}
					<View style={styles.inputGroup}>
						<ThemedText
							style={[
								styles.label,
								{ color: isDark ? '#CCCCCC' : '#333333' },
							]}
						>
							MẬT KHẨU
						</ThemedText>
						<View style={styles.passwordContainer}>
							<TextInput
								placeholder="••••••••"
								secureTextEntry={!showPassword}
								value={password}
								onChangeText={setPassword}
								style={[
									styles.input,
									styles.passwordInput,
									{
										backgroundColor: isDark ? '#1a1a1a' : '#F8F8F8',
										borderColor: isDark ? '#333333' : '#E0E0E0',
										color: isDark ? '#FFFFFF' : '#000000',
									},
								]}
								placeholderTextColor={isDark ? '#666666' : '#999999'}
							/>
							<TouchableOpacity
								onPress={() => setShowPassword(!showPassword)}
								style={styles.eyeButton}
							>
								<ThemedText style={styles.eyeIcon}>
									{showPassword ? '👁️' : '👁️‍🗨️'}
								</ThemedText>
							</TouchableOpacity>
						</View>
					</View>

					{/* Button */}
					<TouchableOpacity
						onPress={onSubmit}
						disabled={loading}
						style={[
							styles.button,
							{
								backgroundColor: isDark ? '#FFFFFF' : '#000000',
							},
							loading && styles.buttonDisabled,
						]}
					>
						{loading ? (
							<ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
						) : (
							<ThemedText
								style={[
									styles.buttonText,
									{ color: isDark ? '#000000' : '#FFFFFF' },
								]}
							>
								ĐĂNG NHẬP
							</ThemedText>
						)}
					</TouchableOpacity>

					{/* Forgot */}
					<TouchableOpacity style={styles.forgot}>
						<ThemedText
							style={[
								styles.forgotText,
								{ color: isDark ? '#CCCCCC' : '#666666' },
							]}
						>
							Quên mật khẩu?
						</ThemedText>
					</TouchableOpacity>
				</View>

				{/* Footer */}
				<View style={styles.footer}>
					<ThemedText
						style={[
							styles.footerText,
							{ color: isDark ? '#666666' : '#999999' },
						]}
					>
						© 2024 SLog Fleet Management
					</ThemedText>
				</View>
			</ScrollView>
		</ThemedView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	scrollContent: {
		flexGrow: 1,
	},
	header: {
		height: 280,
	},
	headerGradient: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingTop: 60,
		borderBottomLeftRadius: 40,
		borderBottomRightRadius: 40,
	},
	logo: {
		width: 80,
		height: 80,
		borderRadius: 40,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 20,
	},
	logoText: {
		fontSize: 40,
		fontWeight: '900',
	},
	title: {
		fontSize: 32,
		fontWeight: '900',
		marginBottom: 8,
	},
	subtitle: {
		fontSize: 14,
		fontWeight: '500',
	},
	form: {
		padding: 28,
		gap: 20,
	},
	welcome: {
		fontSize: 28,
		fontWeight: '900',
		marginBottom: 12,
	},
	inputGroup: {
		gap: 8,
	},
	label: {
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 1,
	},
	input: {
		borderWidth: 2,
		borderRadius: 16,
		paddingHorizontal: 20,
		paddingVertical: 16,
		fontSize: 16,
		fontWeight: '600',
	},
	passwordContainer: {
		position: 'relative',
	},
	passwordInput: {
		paddingRight: 60,
	},
	eyeButton: {
		position: 'absolute',
		right: 20,
		top: 16,
		padding: 4,
	},
	eyeIcon: {
		fontSize: 20,
	},
	button: {
		borderRadius: 16,
		paddingVertical: 18,
		alignItems: 'center',
		marginTop: 12,
	},
	buttonDisabled: {
		opacity: 0.5,
	},
	buttonText: {
		fontSize: 16,
		fontWeight: '900',
		textTransform: 'uppercase',
		letterSpacing: 1,
	},
	forgot: {
		alignItems: 'center',
		paddingVertical: 12,
	},
	forgotText: {
		fontSize: 14,
		fontWeight: '600',
	},
	footer: {
		padding: 28,
		alignItems: 'center',
	},
	footerText: {
		fontSize: 12,
		fontWeight: '500',
	},
});
