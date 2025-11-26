import React, { useState, useEffect } from 'react';
import { Alert, Image, ScrollView, StyleSheet, TouchableOpacity, View, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api } from '@/lib/api';
import * as Location from 'expo-location';
import { useAuth } from '@/store/auth';
import { decodeAndCheckToken } from '@/decode-token-test';

export default function PODLoadingScreen() {
  const { trip_id } = useLocalSearchParams<{ trip_id: string }>();
  const { token, user } = useAuth();
  const [photos, setPhotos] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [scannedBarcodes, setScannedBarcodes] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Check auth on mount
    const checkAuth = async () => {
      console.log('\n=== 🔐 POD AUTH CHECK ===');
      
      const storedToken = await AsyncStorage.getItem('auth_token');
      console.log('Token from store:', token ? '✅ EXISTS' : '❌ MISSING');
      console.log('Token from AsyncStorage:', storedToken ? '✅ EXISTS' : '❌ MISSING');
      console.log('User:', user?.email || '❌ NONE');
      
      if (!storedToken && !token) {
        console.log('❌ No token found - redirecting to login\n');
        Alert.alert(
          'Chưa đăng nhập',
          'Vui lòng đăng nhập lại để tiếp tục',
          [{ text: 'OK', onPress: () => router.back() }]
        );
        return;
      }
      
      // Decode and check token using helper
      await decodeAndCheckToken();
      
      console.log('=== AUTH CHECK COMPLETE ===\n');
    };
    checkAuth();
  }, []);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Yêu cầu quyền', 'Cần cấp quyền camera để chụp ảnh');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const addBarcode = () => {
    if (barcodeInput.trim()) {
      setScannedBarcodes([...scannedBarcodes, barcodeInput.trim()]);
      setBarcodeInput('');
    }
  };

  const removeBarcode = (index: number) => {
    setScannedBarcodes(scannedBarcodes.filter((_, i) => i !== index));
  };

  const submit = async () => {
    if (photos.length === 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp ít nhất 1 ảnh hàng hóa');
      return;
    }

    try {
      setSubmitting(true);

      // Get current location
      const { status } = await Location.requestForegroundPermissionsAsync();
      let location = { latitude: 0, longitude: 0 };
      
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        location = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      }

      // TODO: Upload photos to server and get URLs
      // For now, using local URIs (in production, upload to S3/CDN first)
      const photoUrls = photos; // Replace with uploaded URLs

      console.log('📤 Submitting loading POD:', {
        trip_id: trip_id,
        photos_count: photoUrls.length,
        barcodes_count: scannedBarcodes.length,
        location,
      });

      await api.createLoadingPOD({
        trip_id: trip_id!,
        loading_photos: photoUrls,
        loading_notes: notes,
        location_lat: location.latitude,
        location_lng: location.longitude,
        scanned_barcodes: scannedBarcodes,
      });

      console.log('✅ Loading POD submitted successfully');

      Alert.alert(
        'Thành công',
        'Đã ghi nhận thông tin lấy hàng',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.error('❌ Failed to submit loading POD:', error);
      console.error('Error details:', error.response?.data || error.message);
      
      const errorMessage = error.response?.data?.error || error.message || 'Không thể ghi nhận POD';
      Alert.alert('Lỗi', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={{ color: '#FFFFFF' }}>
          Chứng từ lấy hàng
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Chụp ảnh hàng hóa trước khi vận chuyển
        </ThemedText>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Photos Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>📸 Hình ảnh hàng hóa</ThemedText>
            <ThemedText style={styles.required}>* Bắt buộc</ThemedText>
          </View>

          <View style={styles.photoGrid}>
            {photos.map((photo, index) => (
              <View key={index} style={styles.photoItem}>
                <Image source={{ uri: photo }} style={styles.photo} />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => removePhoto(index)}
                >
                  <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                </TouchableOpacity>
              </View>
            ))}
            
            {photos.length < 6 && (
              <TouchableOpacity style={styles.addPhotoBtn} onPress={takePhoto}>
                <ThemedText style={styles.addPhotoText}>+</ThemedText>
                <ThemedText style={styles.addPhotoLabel}>Chụp ảnh</ThemedText>
              </TouchableOpacity>
            )}
          </View>
          
          <ThemedText style={styles.hint}>
            Chụp ảnh rõ ràng các kiện hàng, bao bì, nhãn mác
          </ThemedText>
        </View>

        {/* Barcode Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>📦 Mã vạch hàng hóa</ThemedText>
            <ThemedText style={styles.optional}>Tùy chọn</ThemedText>
          </View>

          <View style={styles.barcodeInput}>
            <TextInput
              style={styles.input}
              placeholder="Nhập hoặc quét mã vạch"
              placeholderTextColor="#6B7280"
              value={barcodeInput}
              onChangeText={setBarcodeInput}
              onSubmitEditing={addBarcode}
              returnKeyType="done"
              autoCapitalize="characters"
            />
            <TouchableOpacity 
              style={[styles.addBarcodeBtn, !barcodeInput.trim() && styles.addBarcodeBtnDisabled]} 
              onPress={addBarcode}
              disabled={!barcodeInput.trim()}
            >
              <ThemedText style={styles.addBarcodeBtnText}>Thêm</ThemedText>
            </TouchableOpacity>
          </View>

          {scannedBarcodes.length > 0 && (
            <View style={styles.barcodeList}>
              {scannedBarcodes.map((barcode, index) => (
                <View key={index} style={styles.barcodeItem}>
                  <ThemedText style={styles.barcodeText}>{barcode}</ThemedText>
                  <TouchableOpacity onPress={() => removeBarcode(index)}>
                    <ThemedText style={styles.removeBarcodeText}>✕</ThemedText>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Notes Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>📝 Ghi chú</ThemedText>
            <ThemedText style={styles.optional}>Tùy chọn</ThemedText>
          </View>

          <TextInput
            style={styles.textArea}
            placeholder="Ghi chú về tình trạng hàng hóa, số lượng kiện..."
            placeholderTextColor="#6B7280"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          onPress={submit}
          disabled={submitting}
        >
          <ThemedText style={styles.submitBtnText}>
            {submitting ? '⏳ Đang xử lý...' : '✓ Xác nhận lấy hàng'}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => router.back()}
          disabled={submitting}
        >
          <ThemedText style={styles.cancelBtnText}>Hủy</ThemedText>
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  required: {
    fontSize: 12,
    color: '#F55555',
    fontWeight: '600',
  },
  optional: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoItem: {
    width: 100,
    height: 100,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#1A1A1A',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F55555',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhotoText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  addPhotoBtn: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2D2D2D',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    fontSize: 32,
    color: '#9CA3AF',
  },
  addPhotoLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  barcodeInput: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
  },
  addBarcodeBtn: {
    backgroundColor: '#F2C94C',
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBarcodeBtnDisabled: {
    opacity: 0.5,
  },
  addBarcodeBtnText: {
    color: '#1A1A1A',
    fontSize: 14,
    fontWeight: '700',
  },
  barcodeList: {
    gap: 8,
  },
  barcodeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
  },
  barcodeText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontFamily: 'monospace',
  },
  removeBarcodeText: {
    fontSize: 18,
    color: '#F55555',
    fontWeight: '700',
  },
  textArea: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    minHeight: 100,
  },
  submitBtn: {
    backgroundColor: '#1ED760',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#1A1A1A',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  cancelBtnText: {
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: '700',
  },
});
