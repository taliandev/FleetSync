import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, Alert } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ThemedText } from './themed-text';
import {
  decodePolyline,
  checkOffRoute,
  calculateETA,
  formatDistance,
  formatDuration,
  getOffRouteSeverity,
  type Location,
} from '@/utils/route-tracking';
import { VIETNAM_CENTER, ZOOM_LEVELS } from '@/lib/vietnam-map-config';

type Props = {
  currentLocation: Location | null;
  destinationWarehouse: { latitude: number; longitude: number; name: string } | null;
  routePolyline: string; // Encoded polyline from backend
  gpsPoints: Location[];
  followUser?: boolean;
  heading?: number;
  onRecalculateRoute?: () => void;
};

export function RouteTrackingMap({
  currentLocation,
  destinationWarehouse,
  routePolyline,
  gpsPoints,
  followUser = true,
  heading,
  onRecalculateRoute,
}: Props) {
  const mapRef = useRef<any>(null);
  const [routePoints, setRoutePoints] = useState<Location[]>([]);
  const [offRouteInfo, setOffRouteInfo] = useState<{
    isOffRoute: boolean;
    distance: number;
    severity: 'none' | 'warning' | 'danger';
  }>({ isOffRoute: false, distance: 0, severity: 'none' });
  const [eta, setEta] = useState<{
    minutes: number;
    km: number;
    arrivalTime: Date;
  } | null>(null);

  // Decode polyline on mount
  useEffect(() => {
    if (routePolyline) {
      const decoded = decodePolyline(routePolyline);
      setRoutePoints(decoded);
    }
  }, [routePolyline]);

  // Check off-route and calculate ETA
  useEffect(() => {
    if (!currentLocation || routePoints.length === 0) return;

    // Check if off-route
    const offRoute = checkOffRoute(currentLocation, routePoints, 500);
    setOffRouteInfo({
      isOffRoute: offRoute.isOffRoute,
      distance: offRoute.distance,
      severity: getOffRouteSeverity(offRoute.distance),
    });

    // Calculate ETA
    const etaInfo = calculateETA(currentLocation, routePoints, 40);
    setEta({
      minutes: etaInfo.etaMinutes,
      km: etaInfo.remainingKm,
      arrivalTime: etaInfo.arrivalTime,
    });
  }, [currentLocation, routePoints]);

  // Auto-follow user location
  useEffect(() => {
    if (followUser && currentLocation && mapRef.current) {
      mapRef.current.animateCamera(
        {
          center: currentLocation,
          zoom: 16,
          heading: heading || 0,
          pitch: 45,
        },
        { duration: 1000 }
      );
    }
  }, [currentLocation, followUser, heading]);

  const handleRecalculate = () => {
    Alert.alert(
      'Tính lại đường đi',
      'Bạn có muốn tính lại tuyến đường từ vị trí hiện tại?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Tính lại',
          onPress: () => {
            if (onRecalculateRoute) {
              onRecalculateRoute();
            }
          },
        },
      ]
    );
  };

  const getInitialRegion = () => {
    if (currentLocation) {
      return {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      };
    }
    if (routePoints.length > 0) {
      return {
        latitude: routePoints[0].latitude,
        longitude: routePoints[0].longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }
    return {
      latitude: VIETNAM_CENTER.latitude,
      longitude: VIETNAM_CENTER.longitude,
      latitudeDelta: 0.5,
      longitudeDelta: 0.5,
    };
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={getInitialRegion()}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={true}
        rotateEnabled={true}
        pitchEnabled={true}
        minZoomLevel={ZOOM_LEVELS.min}
        maxZoomLevel={ZOOM_LEVELS.max}
      >
        {/* Destination Marker */}
        {destinationWarehouse && (
          <Marker
            coordinate={{
              latitude: destinationWarehouse.latitude,
              longitude: destinationWarehouse.longitude,
            }}
            title="Kho đến"
            description={destinationWarehouse.name}
            pinColor="#1ED760"
          />
        )}

        {/* Planned Route (Blue) */}
        {routePoints.length > 0 && (
          <Polyline
            coordinates={routePoints}
            strokeColor="#60A5FA"
            strokeWidth={4}
            zIndex={5}
          />
        )}

        {/* GPS Path (Yellow) */}
        {gpsPoints.length > 0 && (
          <Polyline
            coordinates={gpsPoints}
            strokeColor="#F2C94C"
            strokeWidth={6}
            zIndex={10}
          />
        )}

        {/* Current Location Marker */}
        {currentLocation && (
          <Marker
            coordinate={currentLocation}
            title="Vị trí hiện tại"
            anchor={{ x: 0.5, y: 0.5 }}
            rotation={heading || 0}
            zIndex={20}
          >
            <View style={styles.currentMarker}>
              <View style={styles.arrow} />
              <View style={styles.dot} />
            </View>
          </Marker>
        )}
      </MapView>

      {/* ETA Card */}
      {eta && (
        <View style={styles.etaCard}>
          <View style={styles.etaRow}>
            <View style={styles.etaItem}>
              <ThemedText style={styles.etaValue}>{eta.minutes}</ThemedText>
              <ThemedText style={styles.etaLabel}>phút</ThemedText>
            </View>
            <View style={styles.etaDivider} />
            <View style={styles.etaItem}>
              <ThemedText style={styles.etaValue}>{eta.km}</ThemedText>
              <ThemedText style={styles.etaLabel}>km</ThemedText>
            </View>
          </View>
          <ThemedText style={styles.etaArrival}>
            Đến nơi lúc {eta.arrivalTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
          </ThemedText>
        </View>
      )}

      {/* Off-Route Warning */}
      {offRouteInfo.isOffRoute && (
        <View
          style={[
            styles.warningBanner,
            offRouteInfo.severity === 'danger' && styles.warningBannerDanger,
          ]}
        >
          <View style={styles.warningContent}>
            <ThemedText style={styles.warningIcon}>
              {offRouteInfo.severity === 'danger' ? '🚨' : '⚠️'}
            </ThemedText>
            <View style={styles.warningTextContainer}>
              <ThemedText style={styles.warningTitle}>
                {offRouteInfo.severity === 'danger' ? 'Lệch đường nghiêm trọng!' : 'Lệch khỏi tuyến đường'}
              </ThemedText>
              <ThemedText style={styles.warningDistance}>
                Cách đường {formatDistance(offRouteInfo.distance)}
              </ThemedText>
            </View>
          </View>
          <TouchableOpacity style={styles.recalculateBtn} onPress={handleRecalculate}>
            <ThemedText style={styles.recalculateBtnText}>🔄 Tính lại</ThemedText>
          </TouchableOpacity>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#60A5FA' }]} />
          <ThemedText style={styles.legendText}>Tuyến đường</ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#F2C94C' }]} />
          <ThemedText style={styles.legendText}>Đã đi</ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  currentMarker: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#3B82F6',
    position: 'absolute',
    top: 0,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  etaCard: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(26, 26, 26, 0.95)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  etaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 8,
  },
  etaItem: {
    alignItems: 'center',
  },
  etaDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#2D2D2D',
  },
  etaValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  etaLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  etaArrival: {
    fontSize: 12,
    color: '#3B82F6',
    textAlign: 'center',
  },
  warningBanner: {
    position: 'absolute',
    top: 100,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(251, 191, 36, 0.95)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  warningBannerDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.95)',
    borderColor: '#DC2626',
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  warningIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  warningDistance: {
    fontSize: 12,
    color: '#1A1A1A',
    marginTop: 2,
  },
  recalculateBtn: {
    backgroundColor: '#1A1A1A',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  recalculateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  legend: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendLine: {
    width: 20,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    color: '#D1D5DB',
  },
});
