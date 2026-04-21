import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';

interface TripReportModalProps {
  visible: boolean;
  tripId: string;
  tripCode: string;
  onClose: () => void;
}

interface ReportData {
  // Trip Info
  trip_code: string;
  status: string;
  scheduled_start_time: string | null;
  actual_start_time: string | null;
  scheduled_end_time: string | null;
  actual_end_time: string | null;
  estimated_distance: number;
  actual_distance: number;

  // Vehicle & Driver
  vehicle_license_plate: string;
  vehicle_type: string;
  driver_name: string;
  driver_phone: string;

  // Warehouses
  origin_warehouse: string;
  origin_address: string;
  destination_warehouse: string;
  destination_address: string;

  // Fuel Data
  fuel_start: number;
  fuel_end: number;
  total_refueled: number;
  fuel_consumed: number;
  fuel_efficiency: number;
  total_fuel_cost: number;

  // POD Data
  loading_timestamp: string | null;
  delivery_timestamp: string | null;
  sender_name: string;
  sender_position: string;
  recipient_name: string;
  recipient_position: string;
  loading_photos_count: number;
  delivery_photos_count: number;

  // Incidents
  incident_count: number;
  incidents: Array<{
    incident_code: string;
    incident_type: string;
    severity: string;
    status: string;
    description: string;
    created_at: string;
    resolved_at: string | null;
  }>;

  // GPS Stats
  total_gps_points: number;
  average_speed: number;
  max_speed: number;
}

export default function TripReportModal({
  visible,
  tripId,
  tripCode,
  onClose,
}: TripReportModalProps) {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (visible) {
      loadReportData();
    }
  }, [visible, tripId]);

  const loadReportData = async () => {
    try {
      setLoading(true);
      const data = await api.getTripReportData(tripId);
      setReportData(data);
    } catch (error: any) {
      console.error('Failed to load report data:', error);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu báo cáo');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      const pdfUrl = await api.generateTripReport(tripId);
      
      // Open PDF in browser
      const supported = await Linking.canOpenURL(pdfUrl);
      if (supported) {
        await Linking.openURL(pdfUrl);
      } else {
        Alert.alert('Lỗi', 'Không thể mở file PDF');
      }
    } catch (error: any) {
      console.error('Failed to download PDF:', error);
      Alert.alert('Lỗi', 'Không thể tải báo cáo PDF');
    } finally {
      setDownloading(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatNumber = (num: number, decimals: number = 2) => {
    return num.toFixed(decimals);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <ThemedText style={styles.title}>📊 Báo cáo chuyến đi</ThemedText>
            <ThemedText style={styles.subtitle}>{tripCode}</ThemedText>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <ThemedText style={styles.closeBtnText}>✕</ThemedText>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#F2C94C" />
            <ThemedText style={styles.loadingText}>Đang tải dữ liệu...</ThemedText>
          </View>
        ) : reportData ? (
          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            {/* Trip Info Section */}
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>🚚 Thông tin chuyến đi</ThemedText>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Mã chuyến:</ThemedText>
                <ThemedText style={styles.value}>{reportData.trip_code}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Trạng thái:</ThemedText>
                <ThemedText style={[styles.value, styles.statusBadge]}>{reportData.status}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Xe:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.vehicle_license_plate} ({reportData.vehicle_type})
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Tài xế:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.driver_name} ({reportData.driver_phone})
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Bắt đầu dự kiến:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.scheduled_start_time)}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Bắt đầu thực tế:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.actual_start_time)}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Kết thúc dự kiến:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.scheduled_end_time)}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Kết thúc thực tế:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.actual_end_time)}</ThemedText>
              </View>
            </View>

            {/* Route Section */}
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>📍 Tuyến đường</ThemedText>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Điểm đi:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.origin_warehouse}{'\n'}
                  <ThemedText style={styles.subValue}>{reportData.origin_address}</ThemedText>
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Điểm đến:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.destination_warehouse}{'\n'}
                  <ThemedText style={styles.subValue}>{reportData.destination_address}</ThemedText>
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Quãng đường dự kiến:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.estimated_distance)} km</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Quãng đường thực tế:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.actual_distance)} km</ThemedText>
              </View>
            </View>

            {/* Fuel Section */}
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>⛽ Nhiên liệu</ThemedText>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Xăng ban đầu:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.fuel_start)} L</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Xăng còn lại:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.fuel_end)} L</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Đổ thêm:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.total_refueled)} L</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Tiêu thụ:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.fuel_consumed)} L</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Hiệu suất:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.fuel_efficiency)} km/L</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Chi phí xăng:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.total_fuel_cost, 0)} VND</ThemedText>
              </View>
            </View>

            {/* POD Section */}
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>📋 Chứng từ giao nhận</ThemedText>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Thời gian lấy hàng:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.loading_timestamp)}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Người giao:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.sender_name} ({reportData.sender_position})
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Ảnh lấy hàng:</ThemedText>
                <ThemedText style={styles.value}>{reportData.loading_photos_count} ảnh</ThemedText>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <ThemedText style={styles.label}>Thời gian giao hàng:</ThemedText>
                <ThemedText style={styles.value}>{formatDate(reportData.delivery_timestamp)}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Người nhận:</ThemedText>
                <ThemedText style={styles.value}>
                  {reportData.recipient_name} ({reportData.recipient_position})
                </ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Ảnh giao hàng:</ThemedText>
                <ThemedText style={styles.value}>{reportData.delivery_photos_count} ảnh</ThemedText>
              </View>
            </View>

            {/* GPS Stats Section */}
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>📡 Thống kê GPS</ThemedText>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Tổng điểm GPS:</ThemedText>
                <ThemedText style={styles.value}>{reportData.total_gps_points}</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Tốc độ trung bình:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.average_speed)} km/h</ThemedText>
              </View>
              <View style={styles.row}>
                <ThemedText style={styles.label}>Tốc độ tối đa:</ThemedText>
                <ThemedText style={styles.value}>{formatNumber(reportData.max_speed)} km/h</ThemedText>
              </View>
            </View>

            {/* Incidents Section */}
            {reportData.incident_count > 0 && (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>
                  ⚠️ Sự cố ({reportData.incident_count})
                </ThemedText>
                {reportData.incidents.map((incident, index) => (
                  <View key={index} style={styles.incidentCard}>
                    <View style={styles.incidentHeader}>
                      <ThemedText style={styles.incidentCode}>{incident.incident_code}</ThemedText>
                      <ThemedText style={[styles.incidentSeverity, styles[`severity_${incident.severity}`]]}>
                        {incident.severity}
                      </ThemedText>
                    </View>
                    <View style={styles.row}>
                      <ThemedText style={styles.label}>Loại:</ThemedText>
                      <ThemedText style={styles.value}>{incident.incident_type}</ThemedText>
                    </View>
                    <View style={styles.row}>
                      <ThemedText style={styles.label}>Trạng thái:</ThemedText>
                      <ThemedText style={styles.value}>{incident.status}</ThemedText>
                    </View>
                    <View style={styles.row}>
                      <ThemedText style={styles.label}>Thời gian:</ThemedText>
                      <ThemedText style={styles.value}>{formatDate(incident.created_at)}</ThemedText>
                    </View>
                    {incident.resolved_at && (
                      <View style={styles.row}>
                        <ThemedText style={styles.label}>Giải quyết:</ThemedText>
                        <ThemedText style={styles.value}>{formatDate(incident.resolved_at)}</ThemedText>
                      </View>
                    )}
                    {incident.description && (
                      <View style={styles.row}>
                        <ThemedText style={styles.label}>Mô tả:</ThemedText>
                        <ThemedText style={styles.value}>{incident.description}</ThemedText>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>Không có dữ liệu báo cáo</ThemedText>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.btnSecondary} onPress={onClose}>
            <ThemedText style={styles.btnSecondaryText}>Đóng</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnPrimary, downloading && styles.btnDisabled]}
            onPress={handleDownloadPDF}
            disabled={downloading || !reportData}
          >
            <ThemedText style={styles.btnPrimaryText}>
              {downloading ? '⏳ Đang tải...' : '📥 Tải PDF'}
            </ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  title: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  subtitle: { fontSize: 14, color: '#9CA3AF', marginTop: 4 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { fontSize: 20, color: '#9CA3AF' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#9CA3AF' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 16, color: '#6B7280' },
  content: { flex: 1 },
  contentContainer: { padding: 20, gap: 16 },
  section: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#F2C94C', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  label: { fontSize: 14, color: '#9CA3AF', flex: 1 },
  value: { fontSize: 14, color: '#FFFFFF', flex: 1, textAlign: 'right' },
  subValue: { fontSize: 12, color: '#6B7280' },
  statusBadge: {
    backgroundColor: '#2D2D2D',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: '#2D2D2D', marginVertical: 4 },
  incidentCard: {
    backgroundColor: '#0A0A0A',
    borderRadius: 8,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  incidentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  incidentCode: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  incidentSeverity: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  severity_low: { backgroundColor: '#10B981', color: '#FFFFFF' },
  severity_medium: { backgroundColor: '#F59E0B', color: '#FFFFFF' },
  severity_high: { backgroundColor: '#EF4444', color: '#FFFFFF' },
  severity_critical: { backgroundColor: '#7C3AED', color: '#FFFFFF' },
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
  btnSecondaryText: { color: '#9CA3AF', fontSize: 15, fontWeight: '700' },
  btnPrimary: { flex: 1, backgroundColor: '#F2C94C', padding: 16, borderRadius: 12, alignItems: 'center' },
  btnPrimaryText: { color: '#1A1A1A', fontSize: 15, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
});
