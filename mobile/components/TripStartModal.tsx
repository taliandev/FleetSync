import React, { useRef, useState } from 'react';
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
import BarcodeScanner from '@/components/BarcodeScanner';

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

  // Sender (Warehouse Export Staff) Info
  const [senderName, setSenderName] = useState('');
  const [senderPosition, setSenderPosition] = useState('');
  const [senderIdPhoto, setSenderIdPhoto] = useState<string | null>(null);
  const [senderSignature, setSenderSignature] = useState<string | null>(null);

  // Driver (Receiving Cargo) Info
  const [driverIdPhoto, setDriverIdPhoto] = useState<string | null>(null);
  const [driverSignature, setDriverSignature] = useState<string | null>(null);

  // POD Loading data
  const [cargoPhotos, setCargoPhotos] = useState<string[]>([]);
  const [barcodes, setBarcodes] = useState<string[]>([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [podNotes, setPodNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1: Fuel, 2: Sender, 3: Driver, 4: POD
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [signatureType, setSignatureType] = useState<'sender' | 'driver'>('sender');
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const signatureRef = useRef<any>(null);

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

  const takeSenderIdPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSenderIdPhoto(result.assets[0].uri);
    }
  };

  const takeDriverIdPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setDriverIdPhoto(result.assets[0].uri);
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

  const handleBarcodeScanned = (barcode: string) => {
    if (!barcodes.includes(barcode)) {
      setBarcodes([...barcodes, barcode]);
      Alert.alert('Thành công', `Đã quét mã: ${barcode}`);
    } else {
      Alert.alert('Thông báo', 'Mã này đã được quét rồi');
    }
    setShowBarcodeScanner(false);
  };

  const removeBarcode = (index: number) => {
    setBarcodes(barcodes.filter((_, i) => i !== index));
  };

  const openSignaturePad = (type: 'sender' | 'driver') => {
    setSignatureType(type);
    setShowSignaturePad(true);
  };

  const handleSignature = (sig: string) => {
    if (signatureType === 'sender') {
      setSenderSignature(sig);
    } else {
      setDriverSignature(sig);
    }
    setShowSignaturePad(false);
  };

  const validateStep1 = () => {
    if (!fuelStart || parseFloat(fuelStart) <= 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập lượng nhiên liệu ban đầu');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!senderName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên quản lý kho xuất');
      return false;
    }
    if (!senderSignature) {
      Alert.alert('Thiếu thông tin', 'Vui lòng thu thập chữ ký quản lý kho xuất');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!driverIdPhoto) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp CCCD tài xế');
      return false;
    }
    if (!driverSignature) {
      Alert.alert('Thiếu thông tin', 'Vui lòng thu thập chữ ký tài xế nhận hàng');
      return false;
    }
    return true;
  };

  const validateStep4 = () => {
    if (cargoPhotos.length === 0) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chụp ít nhất 1 ảnh hàng hóa');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2);
    } else if (currentStep === 2 && validateStep2()) {
      setCurrentStep(3);
    } else if (currentStep === 3 && validateStep3()) {
      setCurrentStep(4);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep4()) return;

    try {
      setSubmitting(true);

      // Show uploading message
      Alert.alert('Đang xử lý', 'Đang tải ảnh lên server...', [{ text: 'OK', style: 'cancel' }]);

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

      // Upload all images first
      let fuelPhotoUrl: string | undefined;
      let senderIdPhotoUrl: string | undefined;
      let driverIdPhotoUrl: string | undefined;
      let senderSignatureUrl: string | undefined;
      let driverSignatureUrl: string | undefined;
      const cargoPhotoUrls: string[] = [];

      // Upload fuel photo
      if (fuelPhoto) {
        const result = await api.uploadImage(fuelPhoto);
        fuelPhotoUrl = result.url;
      }

      // Upload sender ID photo
      if (senderIdPhoto) {
        const result = await api.uploadImage(senderIdPhoto);
        senderIdPhotoUrl = result.url;
      }

      // Upload driver ID photo (required)
      if (driverIdPhoto) {
        const result = await api.uploadImage(driverIdPhoto);
        driverIdPhotoUrl = result.url;
      }

      // Upload sender signature (required)
      if (senderSignature) {
        const result = await api.uploadImage(senderSignature);
        senderSignatureUrl = result.url;
      }

      // Upload driver signature (required)
      if (driverSignature) {
        const result = await api.uploadImage(driverSignature);
        driverSignatureUrl = result.url;
      }

      // Upload cargo photos
      for (const photo of cargoPhotos) {
        const result = await api.uploadImage(photo);
        cargoPhotoUrls.push(result.url);
      }

      // Validate required uploads
      if (!senderSignatureUrl) {
        Alert.alert('Lỗi', 'Không thể tải chữ ký quản lý kho. Vui lòng thử lại.');
        return;
      }
      if (!driverIdPhotoUrl) {
        Alert.alert('Lỗi', 'Không thể tải ảnh CCCD tài xế. Vui lòng thử lại.');
        return;
      }
      if (!driverSignatureUrl) {
        Alert.alert('Lỗi', 'Không thể tải chữ ký tài xế. Vui lòng thử lại.');
        return;
      }

      // Step 1: Submit fuel start
      await api.startTripFuel(tripId, {
        fuel_start: parseFloat(fuelStart),
        photo_url: fuelPhotoUrl,
        notes: fuelNotes || undefined,
      });

      // Step 2: Submit POD loading with full sender and driver info
      await api.createLoadingPOD({
        trip_id: tripId,
        loading_photos: cargoPhotoUrls,
        loading_notes: podNotes || undefined,
        sender_name: senderName.trim(),
        sender_position: senderPosition.trim() || undefined,
        sender_id_photo: senderIdPhotoUrl,
        sender_signature: senderSignatureUrl!,
        driver_id_photo: driverIdPhotoUrl!,
        driver_signature: driverSignatureUrl!,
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
              setSenderName('');
              setSenderPosition('');
              setSenderIdPhoto(null);
              setSenderSignature(null);
              setDriverIdPhoto(null);
              setDriverSignature(null);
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
          <ThemedText style={styles.subtitle}>Bước {currentStep}/4</ThemedText>
        </View>

        {/* Progress */}
        <View style={styles.progress}>
          <View style={[styles.progressStep, currentStep >= 1 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>1. Xăng</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 2 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>2. QL Kho</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 3 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>3. Tài xế</ThemedText>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, currentStep >= 4 && styles.progressStepActive]}>
            <ThemedText style={styles.progressText}>4. Hàng</ThemedText>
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

          {/* Step 2: Sender (Warehouse Export Staff) Info */}
          {currentStep === 2 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>👤 Quản lý kho xuất hàng</ThemedText>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Họ và tên <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Nguyễn Văn A"
                  placeholderTextColor="#6B7280"
                  value={senderName}
                  onChangeText={setSenderName}
                />
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>Chức vụ (tùy chọn)</ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="Trưởng kho"
                  placeholderTextColor="#6B7280"
                  value={senderPosition}
                  onChangeText={setSenderPosition}
                />
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>Ảnh CCCD (tùy chọn)</ThemedText>
                {senderIdPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: senderIdPhoto }} style={styles.photo} />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setSenderIdPhoto(null)}
                    >
                      <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoBtn} onPress={takeSenderIdPhoto}>
                    <ThemedText style={styles.photoBtnText}>📷 Chụp CCCD</ThemedText>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Chữ ký <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                {senderSignature ? (
                  <View style={styles.signatureContainer}>
                    <Image source={{ uri: senderSignature }} style={styles.signatureImage} />
                    <TouchableOpacity
                      style={styles.clearSignatureBtn}
                      onPress={() => setSenderSignature(null)}
                    >
                      <ThemedText style={styles.clearSignatureText}>🔄 Ký lại</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.signatureBtn}
                    onPress={() => openSignaturePad('sender')}
                  >
                    <ThemedText style={styles.signatureBtnText}>✍️ Thu thập chữ ký</ThemedText>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Step 3: Driver (Receiving Cargo) Info */}
          {currentStep === 3 && (
            <View style={styles.step}>
              <ThemedText style={styles.stepTitle}>🚛 Tài xế nhận hàng</ThemedText>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Ảnh CCCD <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <ThemedText style={styles.helperText}>
                  Chụp CCCD của tài xế để xác nhận đã nhận hàng
                </ThemedText>
                {driverIdPhoto ? (
                  <View style={styles.photoPreview}>
                    <Image source={{ uri: driverIdPhoto }} style={styles.photo} />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setDriverIdPhoto(null)}
                    >
                      <ThemedText style={styles.removePhotoText}>✕</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoBtn} onPress={takeDriverIdPhoto}>
                    <ThemedText style={styles.photoBtnText}>📷 Chụp CCCD</ThemedText>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.field}>
                <ThemedText style={styles.label}>
                  Chữ ký <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <ThemedText style={styles.helperText}>
                  Chữ ký xác nhận tài xế đã nhận đủ hàng hóa
                </ThemedText>
                {driverSignature ? (
                  <View style={styles.signatureContainer}>
                    <Image source={{ uri: driverSignature }} style={styles.signatureImage} />
                    <TouchableOpacity
                      style={styles.clearSignatureBtn}
                      onPress={() => setDriverSignature(null)}
                    >
                      <ThemedText style={styles.clearSignatureText}>🔄 Ký lại</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.signatureBtn}
                    onPress={() => openSignaturePad('driver')}
                  >
                    <ThemedText style={styles.signatureBtnText}>✍️ Thu thập chữ ký</ThemedText>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Step 4: POD Loading */}
          {currentStep === 4 && (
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
                
                {/* Barcode Scanner Button */}
                <TouchableOpacity 
                  style={styles.scanButton} 
                  onPress={() => setShowBarcodeScanner(true)}
                >
                  <ThemedText style={styles.scanButtonText}>📷 Quét mã vạch</ThemedText>
                </TouchableOpacity>

                {/* Manual Input */}
                <View style={styles.barcodeInput}>
                  <TextInput
                    style={styles.inputFlex}
                    placeholder="Hoặc nhập thủ công"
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
          ) : currentStep < 4 ? (
            <>
              <TouchableOpacity
                style={styles.btnSecondary}
                onPress={() => setCurrentStep(currentStep - 1)}
                disabled={submitting}
              >
                <ThemedText style={styles.btnSecondaryText}>← Quay lại</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleNext}>
                <ThemedText style={styles.btnPrimaryText}>Tiếp theo →</ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.btnSecondary}
                onPress={() => setCurrentStep(3)}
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
                  {submitting ? '⏳ Đang xử lý...' : '✓ Bắt đầu chuyến'}
                </ThemedText>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Barcode Scanner */}
        <BarcodeScanner
          visible={showBarcodeScanner}
          onClose={() => setShowBarcodeScanner(false)}
          onScan={handleBarcodeScanned}
          title="Quét mã hàng hóa"
        />

        {/* Signature Pad Modal */}
        {showSignaturePad && (
          <View style={styles.signatureModal}>
            <View style={styles.signatureModalContent}>
              <ThemedText style={styles.signatureModalTitle}>
                {signatureType === 'sender' ? 'Chữ ký quản lý kho xuất' : 'Chữ ký tài xế nhận hàng'}
              </ThemedText>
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
  progressStepActive: { backgroundColor: '#F2C94C' },
  progressText: { fontSize: 10, fontWeight: '600', color: '#FFFFFF' },
  progressLine: { width: 12, height: 2, backgroundColor: '#2D2D2D', marginHorizontal: 4 },
  content: { flex: 1 },
  contentContainer: { padding: 20 },
  step: { gap: 20 },
  stepTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 8 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#D1D5DB' },
  required: { color: '#F55555' },
  helperText: { fontSize: 13, color: '#9CA3AF', lineHeight: 18 },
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
  scanButton: { backgroundColor: '#3B82F6', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  scanButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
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
  btnPrimary: { flex: 1, backgroundColor: '#F2C94C', padding: 16, borderRadius: 12, alignItems: 'center' },
  btnPrimaryText: { color: '#1A1A1A', fontSize: 15, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  signatureContainer: { gap: 12 },
  signatureImage: { width: '100%', height: 150, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#2D2D2D' },
  clearSignatureBtn: { backgroundColor: '#2D2D2D', padding: 12, borderRadius: 12, alignItems: 'center' },
  clearSignatureText: { fontSize: 14, color: '#9CA3AF', fontWeight: '600' },
  signatureBtn: { backgroundColor: '#F2C94C', padding: 16, borderRadius: 12, alignItems: 'center' },
  signatureBtnText: { fontSize: 15, color: '#1A1A1A', fontWeight: '700' },
  signatureModal: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.9)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  signatureModalContent: { backgroundColor: '#1A1A1A', borderRadius: 16, padding: 20, width: '100%', maxWidth: 400, gap: 16 },
  signatureModalTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  signaturePadContainer: { height: 200, backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden' },
  signatureModalActions: { flexDirection: 'row', gap: 12 },
  signatureModalCancelBtn: { flex: 1, backgroundColor: '#2D2D2D', padding: 14, borderRadius: 12, alignItems: 'center' },
  signatureModalCancelText: { color: '#9CA3AF', fontSize: 15, fontWeight: '700' },
  signatureModalConfirmBtn: { flex: 1, backgroundColor: '#F2C94C', padding: 14, borderRadius: 12, alignItems: 'center' },
  signatureModalConfirmText: { color: '#1A1A1A', fontSize: 15, fontWeight: '700' },
});
