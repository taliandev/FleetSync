import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ThemedText } from './themed-text';
import { VIETNAM_BOUNDS, ZOOM_LEVELS } from '@/lib/vietnam-map-config';

type Location = {
	latitude: number;
	longitude: number;
};

type Props = {
	currentLocation: Location | null;
	originWarehouse: { latitude: number; longitude: number; name: string } | null;
	destinationWarehouse: { latitude: number; longitude: number; name: string } | null;
	gpsPoints: Location[];
	region: {
		latitude: number;
		longitude: number;
		latitudeDelta: number;
		longitudeDelta: number;
	};
};

export function TripMapWithRoutes({
	currentLocation,
	originWarehouse,
	destinationWarehouse,
	gpsPoints,
	region,
}: Props) {
	// Validate coordinates
	const isValidCoordinate = (lat: number, lng: number) => {
		return lat && lng && !isNaN(lat) && !isNaN(lng) && 
		       lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
	};

	const validOrigin = originWarehouse && 
		isValidCoordinate(originWarehouse.latitude, originWarehouse.longitude);
	const validDestination = destinationWarehouse && 
		isValidCoordinate(destinationWarehouse.latitude, destinationWarehouse.longitude);
	const validCurrent = currentLocation && 
		isValidCoordinate(currentLocation.latitude, currentLocation.longitude);

	return (
		<View style={styles.container}>
			<MapView
				style={styles.map}
				initialRegion={region}
				region={region}
				provider={PROVIDER_GOOGLE}
				minZoomLevel={ZOOM_LEVELS.min}
				maxZoomLevel={ZOOM_LEVELS.max}
			>
				{/* Origin Warehouse Marker */}
				{validOrigin && (
					<Marker
						coordinate={{
							latitude: originWarehouse.latitude,
							longitude: originWarehouse.longitude,
						}}
						title="Kho đi"
						description={originWarehouse.name}
						pinColor="#F2C94C"
					/>
				)}

				{/* Destination Warehouse Marker */}
				{validDestination && (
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

				{/* Route: Current Location → Origin (if not started from origin) */}
				{validCurrent && validOrigin && (
					<Polyline
						coordinates={[currentLocation, originWarehouse]}
						strokeColor="#9CA3AF"
						strokeWidth={2}
						lineDashPattern={[10, 5]}
					/>
				)}

				{/* Route: Origin → Destination (main route) */}
				{validOrigin && validDestination && (
					<Polyline
						coordinates={[originWarehouse, destinationWarehouse]}
						strokeColor="#60A5FA"
						strokeWidth={3}
						lineDashPattern={[15, 10]}
					/>
				)}

				{/* GPS Path (actual traveled route) */}
				{gpsPoints.length > 0 && (
					<Polyline
						coordinates={gpsPoints.filter(p => isValidCoordinate(p.latitude, p.longitude))}
						strokeColor="#F2C94C"
						strokeWidth={4}
					/>
				)}

				{/* Current Location Marker */}
				{validCurrent && (
					<Marker
						coordinate={currentLocation}
						title="Vị trí hiện tại"
						pinColor="#FF5555"
					/>
				)}
			</MapView>

			{/* Legend */}
			<View style={styles.legend}>
				<View style={styles.legendItem}>
					<View style={[styles.legendLine, { backgroundColor: '#9CA3AF' }]} />
					<ThemedText style={styles.legendText}>Đến kho lấy hàng</ThemedText>
				</View>
				<View style={styles.legendItem}>
					<View style={[styles.legendLine, { backgroundColor: '#60A5FA' }]} />
					<ThemedText style={styles.legendText}>Tuyến đường chính</ThemedText>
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
		height: 300,
		position: 'relative',
	},
	map: {
		flex: 1,
	},
	legend: {
		position: 'absolute',
		top: 16,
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
