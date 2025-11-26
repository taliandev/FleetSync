import React, { useState, useRef } from 'react';
import { Alert, Image, ScrollView, StyleSheet, TouchableOpacity, View, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api } from '@/lib/api';
import * as Location from 'expo-location';
import SignatureCanvas from 'react-native-signature-canvas';

export default function PODDeliveryScreen() {
  const { trip_id } = useLocalSearchParams<{ trip_id: string }>();
  const [photos, setPhotos] = useState<string[]>([]);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPosition, setRecipientPosition] = useState('');
  const [recipientIdPhoto, setRecipientIdPhoto] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [scannedBarcodes, setScannedBarcodes] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const signatureRef = useRef<any>(null);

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

  const takeIdPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Yêu cầu quyền', 'Cần cấp quyền camera để chụp ảnh');
      return;
    }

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

  const handleSignature = (sig: string) => {
    setSignature(sig);
    setShowSignaturePad(false);
  };

  const clearSignature = () => {
    setSignature(null);
  };

  const submit = async () => {
    // Validation
    if (photos.length === 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp ít nhất 1 ảnh hàng hóa đã giao');
      return;
    }
    if (!recipientName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên người nhận');
      return;
    }
    if (!signature) {
      Alert.alert('Thiếu thông tin', 'Vui lòng thu thập chữ ký người nhận');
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

      await api.createDeliveryPOD({
        trip_id: trip_id!,
        delivery_photos: photoUrls,
        recipient_name: recipientName.trim(),
        recipient_position: recipientPosition.trim() || undefined,
        recipient_id_photo: recipientIdPhoto || undefined,
        recipient_signature: signature,
        delivery_notes: notes,
        location_lat: location.latitude,
        location_lng: location.longitude,
        scanned_barcodes: scannedBarcodes,
      });

      Alert.alert(
        'Hoàn tất',
        'Đã ghi nhận giao hàng thành công!\n\nChuyến đi đã được hoàn thành.',
        [
          {
            text: 'OK',
            onPress: () => {
              router.replace('/(driver)/trips');
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể ghi nhận POD');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={{ color: '#FFFFFF' }}>
          Chứng từ giao hàng
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Xác nhận giao hàng và thu thập chữ ký
        </ThemedText>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Photos Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>📸 Hình ảnh giao hàng</ThemedText>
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
            Chụp ảnh hàng hóa đã giao, vị trí giao hàng
          </ThemedText>
        </View>

        {/* Recipient Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>👤 Thông tin người nhận</ThemedText>
            <ThemedText style={styles.required}>* Bắt buộc</ThemedText>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Họ và tên người nhận *"
            placeholderTextColor="#6B7280"
            value={recipientName}
            onChangeText={setRecipientName}
          />

          <TextInput
            style={styles.input}
            placeholder="Chức vụ (tùy chọn)"
            placeholderTextColor="#6B7280"
            value={recipientPosition}
            onChangeText={setRecipientPosition}
          />
        </View>

        {/* ID Photo */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>🪪 Ảnh CCCD/CMND</ThemedText>
            <ThemedText style={styles.optional}>Tùy chọn</ThemedText>
          </View>

          {recipientIdPhoto ? (
            <View style={styles.idPhotoContainer}>
              <Image source={{ uri: recipientIdPhoto }} style={styles.idPhoto} />
              <TouchableOpacity
                style={styles.removeIdPhotoBtn}
                onPress={() => setRecipientIdPhoto(null)}
              >
                <ThemedText style={styles.removePhotoText}>✕ Xóa</ThemedText>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.takeIdPhotoBtn} onPress={takeIdPhoto}>
              <ThemedText style={styles.takeIdPhotoText}>📷 Chụp ảnh CCCD</ThemedText>
            </TouchableOpacity>
          )}
        </View>

        {/* Signature */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>✍️ Chữ ký người nhận</ThemedText>
            <ThemedText style={styles.required}>* Bắt buộc</ThemedText>
          </View>

          {signature ? (
            <View style={styles.signatureContainer}>
              <Image source={{ uri: signature }} style={styles.signatureImage} />
              <TouchableOpacity style={styles.clearSignatureBtn} onPress={clearSignature}>
                <ThemedText style={styles.clearSignatureText}>🔄 Ký lại</ThemedText>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.signatureBtn}
              onPress={() => setShowSignaturePad(true)}
            >
              <ThemedText style={styles.signatureBtnText}>✍️ Thu thập chữ ký</ThemedText>
            </TouchableOpacity>
          )}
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
            placeholder="Ghi chú về quá trình giao hàng..."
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
            {submitting ? '⏳ Đang xử lý...' : '✓ Hoàn tất giao hàng'}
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

      {/* Signature Pad Modal */}
      {showSignaturePad && (
        <View style={styles.signatureModal}>
          <View style={styles.signatureModalContent}>
            <ThemedText style={styles.signatureModalTitle}>
              Chữ ký người nhận
            </ThemedText>
            <ThemedText style={styles.signatureModalHint}>
              Vui lòng ký vào khung bên dưới
            </ThemedText>
            
            <View style={styles.signaturePadContainer}>
              <SignatureCanvas
                ref={signatureRef}
                onOK={handleSignature}
                descriptionText=""
                clearText="Xóa"
                confirmText="Xác nhận"
                webStyle={`
                  .m-signature-pad {
                    box-shadow: none;
                    border: 2px solid #2D2D2D;
                    border-radius: 12px;
                  }
                  .m-signature-pad--body {
                    border: none;
                  }
                  .m-signature-pad--footer {
                    display: none;
                  }
                `}
              />
            </View>

            <View style={styles.signatureModalActions}>
              <TouchableOpacity
                style={styles.signatureModalCancelBtn}
                onPress={() => setShowSignaturePad(false)}
              >
                <ThemedText style={styles.signatureModalCancelText}>Hủy</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.signatureModalConfirmBtn}
                onPress={() => signatureRef.current?.readSignature()}
              >
                <ThemedText style={styles.signatureModalConfirmText}>Xác nhận</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  input: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
  },
  idPhotoContainer: {
    gap: 12,
  },
  idPhoto: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#1A1A1A',
  },
  removeIdPhotoBtn: {
    backgroundColor: '#F55555',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  takeIdPhotoBtn: {
    backgroundColor: '#1A1A1A',
    borderWidth: 2,
    borderColor: '#2D2D2D',
    borderStyle: 'dashed',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  takeIdPhotoText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  signatureContainer: {
    gap: 12,
  },
  signatureImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#2D2D2D',
  },
  clearSignatureBtn: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  clearSignatureText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  signatureBtn: {
    backgroundColor: '#F2C94C',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  signatureBtnText: {
    fontSize: 15,
    color: '#1A1A1A',
    fontWeight: '700',
  },
  barcodeInput: {
    flexDirection: 'row',
    gap: 8,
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
  signatureModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  signatureModalContent: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  signatureModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  signatureModalHint: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  signaturePadContainer: {
    height: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  signatureModalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  signatureModalCancelBtn: {
    flex: 1,
    backgroundColor: '#2D2D2D',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  signatureModalCancelText: {
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: '700',
  },
  signatureModalConfirmBtn: {
    flex: 1,
    backgroundColor: '#1ED760',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  signatureModalConfirmText: {
    color: '#1A1A1A',
    fontSize: 15,
    fontWeight: '700',
  },
});
