import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';

interface TripStartModalProps {
  visible: boolean;
  tripId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function TripStartModal({
  visible,
  tripId,
  onClose,
  onSuccess,
}: TripStartModalProps) {
  // Fuel data
  const [fuelStart, setFuelStart] = useState('');
  const [fuelPhoto, setFuelPhoto] = useState<string | null>(null);
  const [fuelNotes, setFuelNotes] = useState('');

  // POD Loading data
  const [cargoPhotos, setCargoPhotos] = useState<string[]>([]);
  const [barcodes, setBarcodes] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [podNotes, setPodNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1: Fuel, 2: POD

  const takeFuelPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Yêu cầu quyền', 'Cần quyền camera để chụp ảnh');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setFuelPhoto(result.assets[0].uri);
    }
  };

  const takeCargoPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Yêu cầu quyền', 'Cần quyền camera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setCargoPhotos([...cargoPhotos, result.assets[0].uri]);
    }
  };

  const removeCargoPhoto = (index: number) => {
    setCargoPhotos(cargoPhotos.filter((_, i) => i !== index));
  };

  const addBarcode = () => {
    if (barcodeInput.trim()) {
      setBarcodes([...barcodes, barcodeInput.trim()]);
      setBarcodeInput('');
    }
  };

  const removeBarcode = (index: number) => {
    setBarcodes(barcodes.filter((_, i) => i !== index));
  };

  const validateStep1 = () => {
    if (!fuelStart || parseFloat(fuelStart) <= 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập lượng nhiên liệu ban đầu');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (cargoPhotos.length === 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp ít nhất 1 ảnh hàng hóa');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
      }
    }
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;

    try {
      setSubmitting(true);

      // Get location
      const { status } = await Location.requestForegroundPermissionsAsync();
      let location = { latitude: 0, longitude: 0 };

      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        location = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      }

      // Step 1: Submit fuel start
      await api.startTripFuel(tripId, {
        fuel_start: parseFloat(fuelStart),
        photo_url: fuelPhoto || undefined,
        notes: fuelNotes || undefined,
      });

      // Step 2: Submit POD loading
      await api.createLoadingPOD({
        trip_id: tripId,
        loading_photos: cargoPhotos,
        loading_notes: podNotes,
        location_lat: location.latitude,
        location_lng: location.longitude,
        scanned_barcodes: barcodes,
      });

      Alert.alert('Thành công', 'Đã bắt đầu chuyến đi!', [
        { text: 'OK', onPress: onSuccess },
      ]);
    } catch (error: any) {
      console.error('Failed to start trip:', error);
      Alert.alert('Lỗi', error.message || 'Không thể bắt đầu chuyến');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    
    if (fuelStart || cargoPhotos.length > 0) {
      Alert.alert(
        'Xác nhận',
        'Bạn có chắc muốn hủy? Dữ liệu đã nhập sẽ bị mất.',
        [
          { text: 'Tiếp tục nhập', style: 'cancel' },
          {
            text: 'Hủy',
            style: 'destructive',
            onPress: () => {
              // Reset all data
              setFuelStart('');
              setFuelPhoto(null);
              setFuelNotes('');
              setCargoPhotos([]);
              setBarcodes([]);
              setBarcodeInput('');
              setPodNotes('');
              setCurrentStep(1);
              onClose();
            },
          },
        ]
      );
    } else {
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>🚀 Bắt đầu chuyến</ThemedText>
          <ThemedText style={styles.subtitle}>
            Bước {currentStep}/2
          </ThemedText>
        </View>

        {/* Progress */}
        <View style={styles.progress}>
          <View style={[styles.progressStep, currentStep >= 1 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>1. Nhiên liệu</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 2 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>2. Hàng hóa</ThemedText>
          </View>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {/* Step 1: Fuel */}
          {currentStep === 1 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>⛽ Nhiên liệu ban đầu</ThemedText>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Lượng xăng (lít) <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: 45.5"
                  placeholderTextColor="#6B7280"
                  keyboardType="decimal-pad"
                  value={fuelStart}
                  onChangeText={setFuelStart}
                />
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>Chụp ảnh đồng hồ (tùy chọn)</ThemedText>
                {fuelPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: fuelPhoto }} style={styles.photo} />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setFuelPhoto(null)}
                    >
                      <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoBtn} onPress={takeFuelPhoto}>
                    <ThemedText style={styles.photoBtnText}>📷 Chụp ảnh</ThemedText>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>Ghi chú (tùy chọn)</ThemedText>
                <TextInput
                  style={styles.textArea}
                  placeholder="Ghi chú về nhiên liệu..."
                  placeholderTextColor="#6B7280"
                  value={fuelNotes}
                  onChangeText={setFuelNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>
          )}

          {/* Step 2: POD Loading */}
          {currentStep === 2 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>📸 Chứng từ lấy hàng</ThemedText>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Hình ảnh hàng hóa <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <View style={styles.photoGrid}>
                  {cargoPhotos.map((photo, index) => (
                    <View key={index} style={styles.photoItem}>
                      <Image source={{ uri: photo }} style={styles.photoSmall} />
                      <TouchableOpacity
                        style={styles.removePhotoBtn}
                        onPress={() => removeCargoPhoto(index)}
                      >
                        <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                      </TouchableOpacity>
                    </View>
                  ))}
                  {cargoPhotos.length < 6 && (
                    <TouchableOpacity style={styles.addPhotoBtn} onPress={takeCargoPhoto}>
                      <ThemedText style={styles.addPhotoText}>+</ThemedText>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>Mã vạch (tùy chọn)</ThemedText>
                <View style={styles.barcodeInput}>
                  <TextInput
                    style={styles.inputFlex}
                    placeholder="Nhập mã vạch"
                    placeholderTextColor="#6B7280"
                    value={barcodeInput}
                    onChangeText={setBarcodeInput}
                    onSubmitEditing={addBarcode}
                    returnKeyType="done"
                    autoCapitalize="characters"
                  />
                  <TouchableOpacity
                    style={[styles.addBtn, !barcodeInput.trim() && styles.addBtnDisabled]}
                    onPress={addBarcode}
                    disabled={!barcodeInput.trim()}
                  >
                    <ThemedText style={styles.addBtnText}>Thêm</ThemedText>
                  </TouchableOpacity>
                </View>
                {barcodes.length > 0 && (
                  <View style={styles.barcodeList}>
                    {barcodes.map((barcode, index) => (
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

              <View style={styles.field}>
                <ThemedText style={styles.label}>Ghi chú (tùy chọn)</ThemedText>
                <TextInput
                  style={styles.textArea}
                  placeholder="Ghi chú về hàng hóa..."
                  placeholderTextColor="#6B7280"
                  value={podNotes}
                  onChangeText={setPodNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          {currentStep === 1 ? (
            <>
              <TouchableOpacity
                style={styles.btnSecondary}
                onPress={handleClose}
                disabled={submitting}
              >
                <ThemedText style={styles.btnSecondaryText}>Hủy</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleNext}>
                <ThemedText style={styles.btnPrimaryText}>Tiếp theo →</ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.btnSecondary}
                onPress={() => setCurrentStep(1)}
                disabled={submitting}
              >
                <ThemedText style={styles.btnSecondaryText}>← Quay lại</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, submitting && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <ThemedText style={styles.btnPrimaryText}>
                  {submitting ? '⏳ Đang xử lý...' : '✓ Xác nhận'}
                </ThemedText>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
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
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingVertical: 16,
  },
  progressStep: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
  },
  progressStepActive: {
    backgroundColor: '#F2C94C',
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressLine: {
    width: 20,
    height: 2,
    backgroundColor: '#2D2D2D',
    marginHorizontal: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  step: {
    gap: 20,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  required: {
    color: '#F55555',
  },
  input: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#FFFFFF',
  },
  inputFlex: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#FFFFFF',
  },
  textArea: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    minHeight: 80,
  },
  photoBtn: {
    backgroundColor: '#1A1A1A',
    borderWidth: 2,
    borderColor: '#2D2D2D',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  photoBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  photoPreview: {
    position: 'relative',
    width: '100%',
    height: 200,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#1A1A1A',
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
  photoSmall: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#1A1A1A',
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
  },
  addPhotoText: {
    fontSize: 32,
    color: '#9CA3AF',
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
  barcodeInput: {
    flexDirection: 'row',
    gap: 8,
  },
  addBtn: {
    backgroundColor: '#F2C94C',
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    opacity: 0.5,
  },
  addBtnText: {
    color: '#1A1A1A',
    fontSize: 14,
    fontWeight: '700',
  },
  barcodeList: {
    gap: 8,
    marginTop: 8,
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
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  btnSecondary: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: '700',
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: '#F2C94C',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#1A1A1A',
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
