import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/store/auth';

export default function LoginScreen() {
	const colorScheme = useColorScheme() ?? 'light';
	const { signIn } = useAuth();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);

	const onSubmit = async () => {
		try {
			setLoading(true);
			await signIn(email.trim(), password);
			router.replace('/(driver)/trips');
		} catch (e: any) {
			Alert.alert('Đăng nhập thất bại', e?.message || 'Vui lòng thử lại');
		} finally {
			setLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={{ flex: 1 }}>
			<ThemedView style={[styles.container, { backgroundColor: Colors[colorScheme].background }]}>
				<ThemedText type="title" style={styles.title}>SLog Driver</ThemedText>
				<View style={styles.form}>
					<TextInput
						placeholder="Email"
						autoCapitalize="none"
						keyboardType="email-address"
						value={email}
						onChangeText={setEmail}
						style={styles.input}
						placeholderTextColor="#9A9A9A"
					/>
					<TextInput
						placeholder="Mật khẩu"
						secureTextEntry
						value={password}
						onChangeText={setPassword}
						style={styles.input}
						placeholderTextColor="#9A9A9A"
					/>
					<TouchableOpacity onPress={onSubmit} disabled={loading} style={[styles.button, { backgroundColor: Colors[colorScheme].tint }]}>
						<ThemedText style={styles.buttonText}>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</ThemedText>
					</TouchableOpacity>
				</View>
			</ThemedView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		padding: 24,
	},
	title: {
		marginBottom: 24,
	},
	form: {
		width: '100%',
		gap: 12,
	},
	input: {
		borderWidth: 1,
		borderColor: '#2D2D2D',
		padding: 14,
		borderRadius: 12,
		color: '#111',
		backgroundColor: '#F8F8F8',
	},
	button: {
		padding: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	buttonText: {
		color: '#1A1A1A',
		fontWeight: '700',
	},
});


