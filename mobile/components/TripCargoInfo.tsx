import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';

interface CargoItem {
  id: string;
  product_id: string;
  product_name: string;
  product_code: string;
  quantity: number;
  unit: string;
  weight?: number;
  volume?: number;
  status: string;
}

interface TripCargoInfoProps {
  tripId: string;
}

export default function TripCargoInfo({ tripId }: TripCargoInfoProps) {
  const [cargo, setCargo] = useState<CargoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalWeight, setTotalWeight] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);

  useEffect(() => {
    loadCargo();
  }, [tripId]);

  const loadCargo = async () => {
    try {
      const data = await api.getTripCargo(tripId);
      setCargo(data);
      
      // Calculate totals
      const weight = data.reduce((sum: number, item: CargoItem) => sum + (item.weight || 0), 0);
      const volume = data.reduce((sum: number, item: CargoItem) => sum + (item.volume || 0), 0);
      setTotalWeight(weight);
      setTotalVolume(volume);
    } catch (error) {
      console.error('Failed to load cargo:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      planned: '#9CA3AF',
      loaded: '#F2C94C',
      in_transit: '#3B82F6',
      delivered: '#1ED760',
      cancelled: '#F55555',
    };
    return colors[status] || '#9CA3AF';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      planned: 'Đã lên kế hoạch',
      loaded: 'Đã xếp hàng',
      in_transit: 'Đang vận chuyển',
      delivered: 'Đã giao',
      cancelled: 'Đã hủy',
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F2C94C" />
        <ThemedText style={styles.loadingText}>Đang tải thông tin hàng hóa...</ThemedText>
      </View>
    );
  }

  if (cargo.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <ThemedText style={styles.emptyText}>📦 Chưa có hàng hóa</ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Summary */}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <ThemedText style={styles.summaryLabel}>Tổng số mặt hàng</ThemedText>
          <ThemedText style={styles.summaryValue}>{cargo.length}</ThemedText>
        </View>
        {totalWeight > 0 && (
          <View style={styles.summaryItem}>
            <ThemedText style={styles.summaryLabel}>Tổng trọng lượng</ThemedText>
            <ThemedText style={styles.summaryValue}>{totalWeight.toFixed(1)} kg</ThemedText>
          </View>
        )}
        {totalVolume > 0 && (
          <View style={styles.summaryItem}>
            <ThemedText style={styles.summaryLabel}>Tổng thể tích</ThemedText>
            <ThemedText style={styles.summaryValue}>{totalVolume.toFixed(2)} m³</ThemedText>
          </View>
        )}
      </View>

      {/* Cargo List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {cargo.map((item, index) => (
          <View key={item.id} style={styles.cargoItem}>
            <View style={styles.cargoHeader}>
              <View style={styles.cargoInfo}>
                <ThemedText style={styles.cargoName}>{item.product_name}</ThemedText>
                <ThemedText style={styles.cargoCode}>{item.product_code}</ThemedText>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                <ThemedText style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                  {getStatusLabel(item.status)}
                </ThemedText>
              </View>
            </View>

            <View style={styles.cargoDetails}>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Số lượng:</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {item.quantity} {item.unit}
                </ThemedText>
              </View>
              {item.weight && (
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Trọng lượng:</ThemedText>
                  <ThemedText style={styles.detailValue}>{item.weight} kg</ThemedText>
                </View>
              )}
              {item.volume && (
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Thể tích:</ThemedText>
                  <ThemedText style={styles.detailValue}>{item.volume} m³</ThemedText>
                </View>
              )}
            </View>
          </View>
        ))}
      </ScrollView>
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
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#9CA3AF',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
  },
  summary: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  list: {
    flex: 1,
  },
  cargoItem: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cargoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cargoInfo: {
    flex: 1,
  },
  cargoName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  cargoCode: {
    fontSize: 13,
    color: '#9CA3AF',
    fontFamily: 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cargoDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
