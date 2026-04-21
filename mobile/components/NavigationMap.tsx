import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ThemedText } from './themed-text';
import { VIETNAM_CENTER, ZOOM_LEVELS } from '@/lib/vietnam-map-config';

type Location = {
	latitude: number;
	longitude: number;
};

type Props = {
	currentLocation: Location | null;
	originWarehouse: { latitude: number; longitude: number; name: string } | null;
	destinationWarehouse: { latitude: number; longitude: number; name: string } | null;
	gpsPoints: Location[];
	followUser?: boolean;
	heading?: number; // Hướng đi (0-360 degrees)
};

export function NavigationMap({
	currentLocation,
	originWarehouse,
	destinationWarehouse,
	gpsPoints,
	followUser = true,
	heading,
}: Props) {
	const mapRef = useRef<any>(null);

	// Auto-follow user location
	useEffect(() => {
		if (followUser && currentLocation && mapRef.current) {
			mapRef.current.animateCamera({
				center: currentLocation,
				zoom: 16,
				heading: heading || 0,
				pitch: 45, // 3D view
			}, { duration: 1000 });
		}
	}, [currentLocation, followUser, heading]);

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

	// Calculate initial region
	const getInitialRegion = () => {
		if (validCurrent) {
			return {
				latitude: currentLocation.latitude,
				longitude: currentLocation.longitude,
				latitudeDelta: 0.02,
				longitudeDelta: 0.02,
			};
		}
		if (validOrigin) {
			return {
				latitude: originWarehouse.latitude,
				longitude: originWarehouse.longitude,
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

	// Remaining route: Current → Destination
	const remainingRoute = validCurrent && validDestination 
		? [currentLocation, destinationWarehouse]
		: [];

	return (
		<View style={styles.container}>
			<MapView
				ref={mapRef}
				style={styles.map}
				initialRegion={getInitialRegion()}
				provider={PROVIDER_GOOGLE}
				showsUserLocation={false} // We'll use custom marker
				showsMyLocationButton={false}
				showsCompass={true}
				rotateEnabled={true}
				pitchEnabled={true}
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

				{/* Remaining Route (Light Blue - Chưa đi) */}
				{remainingRoute.length > 0 && (
					<Polyline
						coordinates={remainingRoute}
						strokeColor="#93C5FD"
						strokeWidth={6}
						lineDashPattern={[1, 10]}
					/>
				)}

				{/* Current Location Marker with Direction Arrow */}
				{validCurrent && (
					<Marker
						coordinate={currentLocation}
						title="Vị trí hiện tại"
						anchor={{ x: 0.5, y: 0.5 }}
						rotation={heading || 0}
					>
						<View style={styles.currentMarker}>
							<View style={styles.arrow} />
							<View style={styles.dot} />
						</View>
					</Marker>
				)}
			</MapView>

			{/* Navigation Info Overlay */}
			<View style={styles.overlay}>
				<View style={styles.infoCard}>
					<View style={styles.infoRow}>
						<View style={[styles.legendDot, { backgroundColor: '#93C5FD' }]} />
						<ThemedText style={styles.infoText}>Tuyến đường</ThemedText>
					</View>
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
	overlay: {
		position: 'absolute',
		top: 16,
		right: 16,
	},
	infoCard: {
		backgroundColor: 'rgba(26, 26, 26, 0.9)',
		borderRadius: 8,
		padding: 8,
		gap: 6,
	},
	infoRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	legendDot: {
		width: 12,
		height: 12,
		borderRadius: 6,
	},
	infoText: {
		fontSize: 11,
		color: '#D1D5DB',
	},
});
