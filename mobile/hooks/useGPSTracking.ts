import { useEffect, useRef } from 'react'
import * as Location from 'expo-location'
import { api } from '@/lib/api'
import { useAuth } from '@/store/auth'

const GPS_UPDATE_INTERVAL = 12000 // 12 seconds

export function useGPSTracking() {
  const { user } = useAuth()
  const intervalRef = useRef<number | null>(null)
  const activeTripRef = useRef<string | null>(null)

  useEffect(() => {
    if (!user || user.role !== 'driver') return

    let isActive = true

    const startTracking = async () => {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        console.warn('Location permission not granted')
        return
      }

      // Request background location permissions
      await Location.requestBackgroundPermissionsAsync()

      // Find active trip
      try {
        const trips = await api.getMyTrips({ status: 'in_progress' })
        if (trips && trips.length > 0 && trips[0].id) {
          activeTripRef.current = trips[0].id
        }
      } catch (error) {
        console.error('Failed to get active trip:', error)
      }

      // Start periodic location updates
      intervalRef.current = setInterval(async () => {
        if (!isActive || !activeTripRef.current) return

        try {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          })

          await api.postGpsLocation({
            trip_id: activeTripRef.current,
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            speed: location.coords.speed || undefined,
            heading: location.coords.heading || undefined,
            accuracy: location.coords.accuracy || undefined,
          })

          console.log('GPS location sent:', {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          })
        } catch (error) {
          console.error('Failed to send GPS location:', error)
        }
      }, GPS_UPDATE_INTERVAL)
    }

    startTracking()

    return () => {
      isActive = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [user])

  return null
}

