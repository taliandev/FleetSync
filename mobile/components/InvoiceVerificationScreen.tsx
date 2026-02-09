import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { api } from '@/lib/api';
import { InvoiceData } from '@/types/invoice';

interface InvoiceVerificationScreenProps {
  tripId?: string;
  onVerified?: (invoiceId: string) => void;
}

export default function InvoiceVerificationScreen({
  tripId,
  onVerified,
}: InvoiceVerificationScreenProps) {
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, [tripId]);

  const loadInvoices = async () => {
    try {
      const data = await api.listInvoices(tripId) as InvoiceData[];
      setInvoices(data.filter((inv: InvoiceData) => 
        inv.status === 'extracted' || inv.status === 'verified' || inv.status === 'rejected'
      ));
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể tải danh sách hóa đơn');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadInvoices();
  };

  const handleVerify = async (approved: boolean) => {
    if (!selectedInvoice) return;

    setVerifying(true);
    try {
      await api.verifyInvoice(selectedInvoice.id, {
        approved,
        notes: verificationNotes,
      });

      Alert.alert(
        'Thành công',
        approved ? 'Đã xác nhận hóa đơn' : 'Đã từ chối hóa đơn'
      );

      setSelectedInvoice(null);
      setVerificationNotes('');
      loadInvoices();
      
      if (approved && onVerified) {
        onVerified(selectedInvoice.id);
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể xác nhận hóa đơn');
    } finally {
      setVerifying(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { text: string; color: string; bg: string }> = {
      extracted: { text: 'Chờ xác nhận', color: '#F59E0B', bg: '#FEF3C7' },
      verified: { text: 'Đã xác nhận', color: '#10B981', bg: '#D1FAE5' },
      rejected: { text: 'Đã từ chối', color: '#EF4444', bg: '#FEE2E2' },
    };
    
    const badge = badges[status] || badges.extracted;
    
    return (
      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
        <Text style={[styles.statusText, { color: badge.color }]}>
          {badge.text}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F2C94C" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  if (selectedInvoice) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => setSelectedInvoice(null)}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Quay lại</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi tiết hóa đơn</Text>
        </View>

        <ScrollView style={styles.detailContainer}>
          {/* Invoice Image */}
          <Image
            source={{ uri: selectedInvoice.image_url }}
            style={styles.invoiceImage}
            resizeMode="contain"
          />

          {/* Extracted Data */}
          <View style={styles.dataSection}>
            <Text style={styles.sectionTitle}>Thông tin đã trích xuất</Text>
            
            <View style={styles.dataCard}>
              {selectedInvoice.invoice_number && (
                <DataRow label="Số hóa đơn" value={selectedInvoice.invoice_number} />
              )}
              {selectedInvoice.invoice_date && (
                <DataRow label="Ngày" value={selectedInvoice.invoice_date} />
              )}
              {selectedInvoice.tax_code && (
                <DataRow label="Mã số thuế" value={selectedInvoice.tax_code} />
              )}
              {selectedInvoice.total_amount && (
                <DataRow
                  label="Tổng tiền"
                  value={`${selectedInvoice.total_amount.toLocaleString()} đ`}
                  highlight
                />
              )}
              {selectedInvoice.fuel_quantity && (
                <DataRow
                  label="Số lượng"
                  value={`${selectedInvoice.fuel_quantity} lít`}
                  highlight
                />
              )}
              {selectedInvoice.unit_price && (
                <DataRow
                  label="Đơn giá"
                  value={`${selectedInvoice.unit_price.toLocaleString()} đ/lít`}
                  highlight
                />
              )}
              
              {selectedInvoice.ocr_confidence && (
                <View style={styles.confidenceRow}>
                  <Text style={styles.confidenceLabel}>Độ chính xác OCR:</Text>
                  <View style={styles.confidenceBar}>
                    <View
                      style={[
                        styles.confidenceFill,
                        { width: `${selectedInvoice.ocr_confidence * 100}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.confidenceValue}>
                    {Math.round(selectedInvoice.ocr_confidence * 100)}%
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Verification Notes */}
          {selectedInvoice.status === 'extracted' && (
            <View style={styles.notesSection}>
              <Text style={styles.sectionTitle}>Ghi chú xác nhận</Text>
              <TextInput
                style={styles.notesInput}
                value={verificationNotes}
                onChangeText={setVerificationNotes}
                placeholder="Nhập ghi chú (tùy chọn)..."
                placeholderTextColor="#6B7280"
                multiline
                numberOfLines={4}
              />
            </View>
          )}

          {/* Previous Verification Info */}
          {(selectedInvoice.status === 'verified' || selectedInvoice.status === 'rejected') && (
            <View style={styles.verificationInfo}>
              <Text style={styles.sectionTitle}>Thông tin xác nhận</Text>
              <View style={styles.dataCard}>
                <DataRow label="Trạng thái" value={selectedInvoice.status === 'verified' ? 'Đã xác nhận' : 'Đã từ chối'} />
                {selectedInvoice.verified_by && (
                  <DataRow label="Người xác nhận" value={selectedInvoice.verified_by} />
                )}
                {selectedInvoice.verified_at && (
                  <DataRow
                    label="Thời gian"
                    value={new Date(selectedInvoice.verified_at).toLocaleString('vi-VN')}
                  />
                )}
                {selectedInvoice.verification_notes && (
                  <View style={styles.notesDisplay}>
                    <Text style={styles.notesLabel}>Ghi chú:</Text>
                    <Text style={styles.notesText}>{selectedInvoice.verification_notes}</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Action Buttons */}
        {selectedInvoice.status === 'extracted' && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.rejectBtn]}
              onPress={() => handleVerify(false)}
              disabled={verifying}
            >
              <Text style={styles.rejectBtnText}>
                {verifying ? 'Đang xử lý...' : '✕ Từ chối'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionBtn, styles.approveBtn]}
              onPress={() => handleVerify(true)}
              disabled={verifying}
            >
              <Text style={styles.approveBtnText}>
                {verifying ? 'Đang xử lý...' : '✓ Xác nhận'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Xác nhận hóa đơn</Text>
        <Text style={styles.headerSubtitle}>
          {invoices.length} hóa đơn cần xử lý
        </Text>
      </View>

      <ScrollView
        style={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {invoices.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>Không có hóa đơn nào</Text>
          </View>
        ) : (
          invoices.map((invoice) => (
            <TouchableOpacity
              key={invoice.id}
              style={styles.invoiceCard}
              onPress={() => setSelectedInvoice(invoice)}
            >
              <Image
                source={{ uri: invoice.image_url }}
                style={styles.thumbnail}
              />
              
              <View style={styles.invoiceInfo}>
                <View style={styles.invoiceHeader}>
                  <Text style={styles.invoiceTitle}>
                    {invoice.invoice_number || 'Hóa đơn'}
                  </Text>
                  {getStatusBadge(invoice.status)}
                </View>
                
                <View style={styles.invoiceDetails}>
                  {invoice.total_amount && (
                    <Text style={styles.invoiceAmount}>
                      💰 {invoice.total_amount.toLocaleString()} đ
                    </Text>
                  )}
                  {invoice.fuel_quantity && (
                    <Text style={styles.invoiceQuantity}>
                      ⛽ {invoice.fuel_quantity} lít
                    </Text>
                  )}
                </View>
                
                <Text style={styles.invoiceDate}>
                  {new Date(invoice.created_at).toLocaleString('vi-VN')}
                </Text>
              </View>
              
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function DataRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={styles.dataRow}>
      <Text style={styles.dataLabel}>{label}</Text>
      <Text style={[styles.dataValue, highlight && styles.dataValueHighlight]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 16,
    color: '#F2C94C',
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  invoiceCard: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    alignItems: 'center',
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#2A2A2A',
  },
  invoiceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  invoiceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  invoiceDetails: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
  },
  invoiceAmount: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  invoiceQuantity: {
    fontSize: 14,
    color: '#F2C94C',
    fontWeight: '600',
  },
  invoiceDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  chevron: {
    fontSize: 24,
    color: '#6B7280',
    marginLeft: 8,
  },
  detailContainer: {
    flex: 1,
  },
  invoiceImage: {
    width: '100%',
    height: 400,
    backgroundColor: '#1A1A1A',
  },
  dataSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  dataCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dataLabel: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  dataValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dataValueHighlight: {
    color: '#F2C94C',
    fontSize: 16,
  },
  confidenceRow: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
  },
  confidenceLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  confidenceBar: {
    height: 8,
    backgroundColor: '#2A2A2A',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  confidenceFill: {
    height: '100%',
    backgroundColor: '#F2C94C',
  },
  confidenceValue: {
    fontSize: 12,
    color: '#F2C94C',
    fontWeight: '700',
    textAlign: 'right',
  },
  notesSection: {
    padding: 16,
  },
  notesInput: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2A2A2A',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  verificationInfo: {
    padding: 16,
  },
  notesDisplay: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
  },
  notesLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  rejectBtn: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  rejectBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  approveBtn: {
    backgroundColor: '#10B981',
  },
  approveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
