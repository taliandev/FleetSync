import { useEffect, useState } from 'react'
import { View, StyleSheet, Text } from 'react-native'
import MapView, { Marker, UrlTile } from 'react-native-maps'
import * as Location from 'expo-location'
import { useAuth } from '@/store/auth'
import { useGPSTracking } from '@/hooks/useGPSTracking'
import { ZOOM_LEVELS } from '@/lib/vietnam-map-config'

export default function MapScreen() {
  const { user } = useAuth()
  const [location, setLocation] = useState<Location.LocationObject | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Start GPS tracking if user has active trip
  useGPSTracking()

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied')
        return
      }

      const currentLocation = await Location.getCurrentPositionAsync({})
      setLocation(currentLocation)
    })()
  }, [])

  if (errorMsg) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{errorMsg}</Text>
      </View>
    )
  }

  if (!location) {
    return (
      <View style={styles.container}>
        <Text>Đang lấy vị trí...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation
        followsUserLocation
        mapType="none"
        minZoomLevel={ZOOM_LEVELS.min}
        maxZoomLevel={ZOOM_LEVELS.max}
      >
        {/* OpenStreetMap Tiles */}
        <UrlTile
          urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
        />
        
        {location && (
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="Vị trí của bạn"
            pinColor="#0369a1"
          />
        )}
      </MapView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 20,
  },
})

