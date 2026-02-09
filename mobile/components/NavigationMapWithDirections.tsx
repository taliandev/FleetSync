import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import { ThemedText } from './themed-text';
import { VIETNAM_CENTER, ZOOM_LEVELS } from '@/lib/vietnam-map-config';

// TODO: Move to environment variable
const GOOGLE_MAPS_API_KEY = 'YOUR_GOOGLE_MAPS_API_KEY';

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
	heading?: number;
};

export function NavigationMapWithDirections({
	currentLocation,
	originWarehouse,
	destinationWarehouse,
	gpsPoints,
	followUser = true,
	heading,
}: Props) {
	const mapRef = useRef<any>(null);
	const [remainingDistance, setRemainingDistance] = useState<number | null>(null);
	const [remainingDuration, setRemainingDuration] = useState<number | null>(null);

	// Auto-follow user location
	useEffect(() => {
		if (followUser && currentLocation && mapRef.current) {
			mapRef.current.animateCamera({
				center: currentLocation,
				zoom: 16,
				heading: heading || 0,
				pitch: 45,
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

				{/* Google Directions: Current Location → Destination */}
				{validCurrent && validDestination && GOOGLE_MAPS_API_KEY !== 'YOUR_GOOGLE_MAPS_API_KEY' && (
					<MapViewDirections
						origin={currentLocation}
						destination={{
							latitude: destinationWarehouse.latitude,
							longitude: destinationWarehouse.longitude,
						}}
						apikey={GOOGLE_MAPS_API_KEY}
						strokeWidth={6}
						strokeColor="#3B82F6"
						optimizeWaypoints={true}
						mode="DRIVING"
						onReady={(result) => {
							setRemainingDistance(result.distance);
							setRemainingDuration(result.duration);
							
							// Fit map to show entire route
							if (mapRef.current && !followUser) {
								mapRef.current.fitToCoordinates(result.coordinates, {
									edgePadding: {
										top: 50,
										right: 50,
										bottom: 50,
										left: 50,
									},
									animated: true,
								});
							}
						}}
						onError={(errorMessage) => {
							console.error('Directions API error:', errorMessage);
						}}
					/>
				)}

				{/* Current Location Marker with Direction Arrow */}
				{validCurrent && (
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

			{/* Navigation Info Overlay */}
			<View style={styles.overlay}>
				<View style={styles.infoCard}>
					{remainingDistance && remainingDuration ? (
						<>
							<View style={styles.infoRow}>
								<ThemedText style={styles.distanceText}>
									{remainingDistance.toFixed(1)} km
								</ThemedText>
								<ThemedText style={styles.durationText}>
									{Math.round(remainingDuration)} phút
								</ThemedText>
							</View>
							<View style={styles.divider} />
							<ThemedText style={styles.labelText}>Còn lại đến đích</ThemedText>
						</>
					) : (
						<ThemedText style={styles.labelText}>Đang tính toán...</ThemedText>
					)}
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
		left: 16,
		right: 16,
	},
	infoCard: {
		backgroundColor: 'rgba(26, 26, 26, 0.95)',
		borderRadius: 12,
		padding: 16,
		borderWidth: 1,
		borderColor: '#3B82F6',
	},
	infoRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	distanceText: {
		fontSize: 24,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	durationText: {
		fontSize: 24,
		fontWeight: '700',
		color: '#3B82F6',
	},
	divider: {
		height: 1,
		backgroundColor: '#2D2D2D',
		marginVertical: 8,
	},
	labelText: {
		fontSize: 12,
		color: '#9CA3AF',
		textAlign: 'center',
	},
});
