import React, { useState, useRef } from 'react';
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
import SignatureCanvas from 'react-native-signature-canvas';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';

interface TripCompleteModalProps {
  visible: boolean;
  tripId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function TripCompleteModal({
  visible,
  tripId,
  onClose,
  onSuccess,
}: TripCompleteModalProps) {
  // Fuel data
  const [fuelEnd, setFuelEnd] = useState('');
  const [fuelPhoto, setFuelPhoto] = useState<string | null>(null);
  const [fuelNotes, setFuelNotes] = useState('');

  // Recipient data
  const [recipientName, setRecipientName] = useState('');
  const [recipientPosition, setRecipientPosition] = useState('');
  const [recipientIdPhoto, setRecipientIdPhoto] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);

  // POD Delivery data
  const [deliveryPhotos, setDeliveryPhotos] = useState<string[]>([]);
  const [barcodes, setBarcodes] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [podNotes, setPodNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1: Fuel, 2: Recipient, 3: POD
  const signatureRef = useRef<any>(null);

  const takeFuelPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setFuelPhoto(result.assets[0].uri);
    }
  };

  const takeIdPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setRecipientIdPhoto(result.assets[0].uri);
    }
  };

  const takeDeliveryPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setDeliveryPhotos([...deliveryPhotos, result.assets[0].uri]);
    }
  };

  const removeDeliveryPhoto = (index: number) => {
    setDeliveryPhotos(deliveryPhotos.filter((_, i) => i !== index));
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

  const handleSignature = (sig: string) => {
    setSignature(sig);
    setShowSignaturePad(false);
  };

  const validateStep1 = () => {
    if (!fuelEnd || parseFloat(fuelEnd) <= 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập lượng nhiên liệu còn lại');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!recipientName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên người nhận');
      return false;
    }
    if (!signature) {
      Alert.alert('Thiếu thông tin', 'Vui lòng thu thập chữ ký người nhận');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (deliveryPhotos.length === 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp ít nhất 1 ảnh giao hàng');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2);
    } else if (currentStep === 2 && validateStep2()) {
      setCurrentStep(3);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;

    try {
      setSubmitting(true);

      // Show uploading message
      Alert.alert('Đang xử lý', 'Đang tải ảnh lên server...', [{ text: 'OK', style: 'cancel' }]);

      const { status } = await Location.requestForegroundPermissionsAsync();
      let location = { latitude: 0, longitude: 0 };

      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        location = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      }

      // Upload all images first
      let fuelPhotoUrl: string | undefined;
      let recipientIdPhotoUrl: string | undefined;
      let signatureUrl: string | undefined;
      const deliveryPhotoUrls: string[] = [];

      // Upload fuel photo
      if (fuelPhoto) {
        const result = await api.uploadImage(fuelPhoto);
        fuelPhotoUrl = result.url;
      }

      // Upload recipient ID photo
      if (recipientIdPhoto) {
        const result = await api.uploadImage(recipientIdPhoto);
        recipientIdPhotoUrl = result.url;
      }

      // Upload recipient signature (required)
      if (signature) {
        const result = await api.uploadImage(signature);
        signatureUrl = result.url;
      }

      // Upload delivery photos
      for (const photo of deliveryPhotos) {
        const result = await api.uploadImage(photo);
        deliveryPhotoUrls.push(result.url);
      }

      // Validate required uploads
      if (!signatureUrl) {
        Alert.alert('Lỗi', 'Không thể tải chữ ký người nhận. Vui lòng thử lại.');
        return;
      }
      if (deliveryPhotoUrls.length === 0) {
        Alert.alert('Lỗi', 'Không thể tải ảnh giao hàng. Vui lòng thử lại.');
        return;
      }

      // Step 1: Submit fuel end
      await api.endTripFuel(tripId, {
        fuel_end: parseFloat(fuelEnd),
        photo_url: fuelPhotoUrl,
        notes: fuelNotes || undefined,
      });

      // Step 2: Submit POD delivery
      await api.createDeliveryPOD({
        trip_id: tripId,
        delivery_photos: deliveryPhotoUrls,
        recipient_name: recipientName.trim(),
        recipient_position: recipientPosition.trim() || undefined,
        recipient_id_photo: recipientIdPhotoUrl,
        recipient_signature: signatureUrl!,
        delivery_notes: podNotes || undefined,
        location_lat: location.latitude,
        location_lng: location.longitude,
        scanned_barcodes: barcodes,
      });

      Alert.alert('Hoàn tất', 'Chuyến đi đã hoàn thành!', [
        { text: 'OK', onPress: onSuccess },
      ]);
    } catch (error: any) {
      console.error('Failed to complete trip:', error);
      Alert.alert('Lỗi', error.message || 'Không thể hoàn thành chuyến');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    
    if (fuelEnd || recipientName || deliveryPhotos.length > 0) {
      Alert.alert(
        'Xác nhận',
        'Bạn có chắc muốn hủy? Dữ liệu đã nhập sẽ bị mất.',
        [
          { text: 'Tiếp tục nhập', style: 'cancel' },
          {
            text: 'Hủy',
            style: 'destructive',
            onPress: () => {
              setFuelEnd('');
              setFuelPhoto(null);
              setFuelNotes('');
              setRecipientName('');
              setRecipientPosition('');
              setRecipientIdPhoto(null);
              setSignature(null);
              setDeliveryPhotos([]);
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
        <View style={styles.header}>
          <ThemedText style={styles.title}>✓ Hoàn thành chuyến</ThemedText>
          <ThemedText style={styles.subtitle}>Bước {currentStep}/3</ThemedText>
        </View>

        <View style={styles.progress}>
          <View style={[styles.progressStep, currentStep >= 1 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>1. Xăng</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 2 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>2. Người nhận</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 3 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>3. Giao hàng</ThemedText>
          </View>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {/* Step 1: Fuel */}
          {currentStep === 1 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>⛽ Nhiên liệu còn lại</ThemedText>
              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Lượng xăng (lít) <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: 25.5"
                  placeholderTextColor="#6B7280"
                  keyboardType="decimal-pad"
                  value={fuelEnd}
                  onChangeText={setFuelEnd}
                />
              </View>
              <View style={styles.field}>
                <ThemedText style={styles.label}>Chụp ảnh đồng hồ (tùy chọn)</ThemedText>
                {fuelPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: fuelPhoto }} style={styles.photo} />
                    <TouchableOpacity style={styles.removePhotoBtn} onPress={() => setFuelPhoto(null)}>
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
                  placeholder="Ghi chú..."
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

          {/* Step 2: Recipient */}
          {currentStep === 2 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>👤 Thông tin người nhận</ThemedText>
              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Họ và tên <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Nguyễn Văn A"
                  placeholderTextColor="#6B7280"
                  value={recipientName}
                  onChangeText={setRecipientName}
                />
              </View>
              <View style={styles.field}>
                <ThemedText style={styles.label}>Chức vụ (tùy chọn)</ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Trưởng phòng kho"
                  placeholderTextColor="#6B7280"
                  value={recipientPosition}
                  onChangeText={setRecipientPosition}
                />
              </View>
              <View style={styles.field}>
                <ThemedText style={styles.label}>Ảnh CCCD (tùy chọn)</ThemedText>
                {recipientIdPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: recipientIdPhoto }} style={styles.photo} />
                    <TouchableOpacity style={styles.removePhotoBtn} onPress={() => setRecipientIdPhoto(null)}>
                      <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoBtn} onPress={takeIdPhoto}>
                    <ThemedText style={styles.photoBtnText}>📷 Chụp CCCD</ThemedText>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Chữ ký <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                {signature ? (
                  <View style={styles.signatureContainer}>
                    <Image source={{ uri: signature }} style={styles.signatureImage} />
                    <TouchableOpacity style={styles.clearSignatureBtn} onPress={() => setSignature(null)}>
                      <ThemedText style={styles.clearSignatureText}>🔄 Ký lại</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.signatureBtn} onPress={() => setShowSignaturePad(true)}>
                    <ThemedText style={styles.signatureBtnText}>✍️ Thu thập chữ ký</ThemedText>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Step 3: POD Delivery */}
          {currentStep === 3 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>📸 Chứng từ giao hàng</ThemedText>
              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Hình ảnh giao hàng <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <View style={styles.photoGrid}>
                  {deliveryPhotos.map((photo, index) => (
                    <View key={index} style={styles.photoItem}>
                      <Image source={{ uri: photo }} style={styles.photoSmall} />
                      <TouchableOpacity style={styles.removePhotoBtn} onPress={() => removeDeliveryPhoto(index)}>
                        <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                      </TouchableOpacity>
                    </View>
                  ))}
                  {deliveryPhotos.length < 6 && (
                    <TouchableOpacity style={styles.addPhotoBtn} onPress={takeDeliveryPhoto}>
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
                  placeholder="Ghi chú..."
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

        <View style={styles.footer}>
          {currentStep === 1 ? (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={handleClose} disabled={submitting}>
                <ThemedText style={styles.btnSecondaryText}>Hủy</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleNext}>
                <ThemedText style={styles.btnPrimaryText}>Tiếp theo →</ThemedText>
              </TouchableOpacity>
            </>
          ) : currentStep === 2 ? (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setCurrentStep(1)} disabled={submitting}>
                <ThemedText style={styles.btnSecondaryText}>← Quay lại</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleNext}>
                <ThemedText style={styles.btnPrimaryText}>Tiếp theo →</ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setCurrentStep(2)} disabled={submitting}>
                <ThemedText style={styles.btnSecondaryText}>← Quay lại</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, submitting && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <ThemedText style={styles.btnPrimaryText}>
                  {submitting ? '⏳ Đang xử lý...' : '✓ Hoàn thành'}
                </ThemedText>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Signature Pad Modal */}
        {showSignaturePad && (
          <View style={styles.signatureModal}>
            <View style={styles.signatureModalContent}>
              <ThemedText style={styles.signatureModalTitle}>Chữ ký người nhận</ThemedText>
              <View style={styles.signaturePadContainer}>
                <SignatureCanvas
                  ref={signatureRef}
                  onOK={handleSignature}
                  descriptionText=""
                  clearText="Xóa"
                  confirmText="Xác nhận"
                  webStyle={`
                    .m-signature-pad { box-shadow: none; border: 2px solid #2D2D2D; border-radius: 12px; }
                    .m-signature-pad--body { border: none; }
                    .m-signature-pad--footer { display: none; }
                  `}
                />
              </View>
              <View style={styles.signatureModalActions}>
                <TouchableOpacity style={styles.signatureModalCancelBtn} onPress={() => setShowSignaturePad(false)}>
                  <ThemedText style={styles.signatureModalCancelText}>Hủy</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.signatureModalConfirmBtn} onPress={() => signatureRef.current?.readSignature()}>
                  <ThemedText style={styles.signatureModalConfirmText}>Xác nhận</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  header: { padding: 20, paddingTop: 60, borderBottomWidth: 1, borderBottomColor: '#2D2D2D' },
  title: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  subtitle: { fontSize: 14, color: '#9CA3AF', marginTop: 4 },
  progress: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingVertical: 16 },
  progressStep: { flex: 1, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#1A1A1A', alignItems: 'center' },
  progressStepActive: { backgroundColor: '#1ED760' },
  progressText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  progressLine: { width: 12, height: 2, backgroundColor: '#2D2D2D', marginHorizontal: 4 },
  content: { flex: 1 },
  contentContainer: { padding: 20 },
  step: { gap: 20 },
  stepTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 8 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#D1D5DB' },
  required: { color: '#F55555' },
  input: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', borderRadius: 12, padding: 12, fontSize: 16, color: '#FFFFFF' },
  inputFlex: { flex: 1, backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', borderRadius: 12, padding: 12, fontSize: 16, color: '#FFFFFF' },
  textArea: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', borderRadius: 12, padding: 12, fontSize: 14, color: '#FFFFFF', minHeight: 80 },
  photoBtn: { backgroundColor: '#1A1A1A', borderWidth: 2, borderColor: '#2D2D2D', borderStyle: 'dashed', borderRadius: 12, padding: 20, alignItems: 'center' },
  photoBtnText: { fontSize: 14, fontWeight: '600', color: '#9CA3AF' },
  photoPreview: { position: 'relative', width: '100%', height: 200 },
  photo: { width: '100%', height: '100%', borderRadius: 12, backgroundColor: '#1A1A1A' },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  photoItem: { width: 100, height: 100, position: 'relative' },
  photoSmall: { width: '100%', height: '100%', borderRadius: 12, backgroundColor: '#1A1A1A' },
  addPhotoBtn: { width: 100, height: 100, borderRadius: 12, borderWidth: 2, borderColor: '#2D2D2D', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontSize: 32, color: '#9CA3AF' },
  removePhotoBtn: { position: 'absolute', top: -8, right: -8, width: 24, height: 24, borderRadius: 12, backgroundColor: '#F55555', alignItems: 'center', justifyContent: 'center' },
  removePhotoText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  signatureContainer: { gap: 12 },
  signatureImage: { width: '100%', height: 150, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#2D2D2D' },
  clearSignatureBtn: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', padding: 12, borderRadius: 12, alignItems: 'center' },
  clearSignatureText: { fontSize: 14, color: '#9CA3AF', fontWeight: '600' },
  signatureBtn: { backgroundColor: '#1ED760', padding: 16, borderRadius: 12, alignItems: 'center' },
  signatureBtnText: { fontSize: 15, color: '#1A1A1A', fontWeight: '700' },
  barcodeInput: { flexDirection: 'row', gap: 8 },
  addBtn: { backgroundColor: '#F2C94C', paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { color: '#1A1A1A', fontSize: 14, fontWeight: '700' },
  barcodeList: { gap: 8, marginTop: 8 },
  barcodeItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', borderRadius: 12, padding: 12 },
  barcodeText: { fontSize: 14, color: '#FFFFFF', fontFamily: 'monospace' },
  removeBarcodeText: { fontSize: 18, color: '#F55555', fontWeight: '700' },
  footer: { flexDirection: 'row', padding: 20, gap: 12, borderTopWidth: 1, borderTopColor: '#2D2D2D' },
  btnSecondary: { flex: 1, backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2D2D2D', padding: 16, borderRadius: 12, alignItems: 'center' },
  btnSecondaryText: { color: '#9CA3AF', fontSize: 15, fontWeight: '700' },
  btnPrimary: { flex: 1, backgroundColor: '#1ED760', padding: 16, borderRadius: 12, alignItems: 'center' },
  btnPrimaryText: { color: '#1A1A1A', fontSize: 15, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  signatureModal: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.9)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  signatureModalContent: { backgroundColor: '#1A1A1A', borderRadius: 16, padding: 20, width: '100%', maxWidth: 400, gap: 16 },
  signatureModalTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  signaturePadContainer: { height: 200, backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden' },
  signatureModalActions: { flexDirection: 'row', gap: 12 },
  signatureModalCancelBtn: { flex: 1, backgroundColor: '#2D2D2D', padding: 14, borderRadius: 12, alignItems: 'center' },
  signatureModalCancelText: { color: '#9CA3AF', fontSize: 15, fontWeight: '700' },
  signatureModalConfirmBtn: { flex: 1, backgroundColor: '#1ED760', padding: 14, borderRadius: 12, alignItems: 'center' },
  signatureModalConfirmText: { color: '#1A1A1A', fontSize: 15, fontWeight: '700' },
});
