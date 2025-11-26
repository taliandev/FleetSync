import { create } from 'zustand';
import * as Location from 'expo-location';
import { api } from '@/lib/api';

// Try to import Accelerometer, fallback if not available
let Accelerometer: any = null;
try {
  const sensors = require('expo-sensors');
  Accelerometer = sensors.Accelerometer;
} catch (error) {
  console.warn('expo-sensors not installed. Crash detection disabled.');
}

// Enable crash detection only if expo-sensors is available
const ENABLE_CRASH_DETECTION = Accelerometer !== null;
const CRASH_THRESHOLD_G = 2.2; // G-force threshold for crash detection (2.2G - balanced)
const COUNTDOWN_SECONDS = 15; // Countdown time before auto-sending SOS

console.log('🚨 SOS Store initialized');
console.log('📦 Accelerometer available:', Accelerometer !== null);
console.log('✅ Crash detection enabled:', ENABLE_CRASH_DETECTION);
console.log('🎯 Threshold:', CRASH_THRESHOLD_G + 'G');

interface SOSLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
}

interface SOSState {
  // Location tracking
  currentLocation: SOSLocation | null;
  isTrackingLocation: boolean;
  
  // Accelerometer
  isMonitoringAccelerometer: boolean;
  lastGForce: number;
  
  // SOS state
  sosActive: boolean;
  sosCountdown: number;
  sosType: 'manual' | 'auto_crash' | null;
  sosSent: boolean; // Track if SOS was already sent
  lastSOSTime: number | null; // Timestamp of last SOS
  
  // Emergency contacts
  emergencyContacts: any[];
  
  // Actions
  startLocationTracking: () => Promise<void>;
  stopLocationTracking: () => void;
  startAccelerometerMonitoring: () => void;
  stopAccelerometerMonitoring: () => void;
  
  triggerManualSOS: (note?: string) => Promise<void>;
  triggerAutoCrashSOS: (gForce: number, speedChange: number) => Promise<void>;
  cancelSOS: () => void;
  
  loadEmergencyContacts: () => Promise<void>;
  addEmergencyContact: (contact: any) => Promise<void>;
  deleteEmergencyContact: (id: string) => Promise<void>;
}

let locationSubscription: any = null;
let accelerometerSubscription: any = null;
let countdownInterval: any = null;
const SOS_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes cooldown between SOS

const useSOS = create<SOSState>((set, get) => ({
  currentLocation: null,
  isTrackingLocation: false,
  isMonitoringAccelerometer: false,
  lastGForce: 0,
  sosActive: false,
  sosCountdown: 0,
  sosType: null,
  sosSent: false,
  lastSOSTime: null,
  emergencyContacts: [],

  startLocationTracking: async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Location permission denied');
        return;
      }

      // Start watching location
      locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000, // Update every 5 seconds
          distanceInterval: 10, // Or every 10 meters
        },
        (location: any) => {
          set({
            currentLocation: {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              accuracy: location.coords.accuracy || undefined,
              altitude: location.coords.altitude || undefined,
              speed: location.coords.speed || undefined,
              heading: location.coords.heading || undefined,
            },
          });
        }
      );

      set({ isTrackingLocation: true });
    } catch (error) {
      console.error('Failed to start location tracking:', error);
    }
  },

  stopLocationTracking: () => {
    if (locationSubscription) {
      locationSubscription.remove();
      locationSubscription = null;
    }
    set({ isTrackingLocation: false });
  },

  startAccelerometerMonitoring: () => {
    if (!ENABLE_CRASH_DETECTION) {
      console.log('❌ Crash detection disabled - expo-sensors not available');
      console.log('📦 Install: cd mobile && npx expo install expo-sensors');
      return;
    }
    
    try {
      console.log('🚀 Starting accelerometer monitoring...');
      
      // Set update interval to 100ms for responsive detection
      Accelerometer.setUpdateInterval(100);
      
      let previousSpeed = 0;
      let sampleCount = 0;
      
      accelerometerSubscription = Accelerometer.addListener((data: any) => {
        sampleCount++;
        
        // Calculate total G-force (magnitude of acceleration vector)
        const gForce = Math.sqrt(data.x * data.x + data.y * data.y + data.z * data.z);
        
        // Estimate speed change (simplified)
        const speedChange = Math.abs(gForce - previousSpeed);
        previousSpeed = gForce;
        
        set({ lastGForce: gForce });
        
        // Log every 10 samples (1 second)
        if (sampleCount % 10 === 0) {
          console.log(`📊 G-force: ${gForce.toFixed(2)}G (threshold: ${CRASH_THRESHOLD_G}G)`);
        }
        
        // Detect crash: sudden high G-force
        if (gForce > CRASH_THRESHOLD_G) {
          const state = get();
          const now = Date.now();
          
          // Check cooldown: only trigger if:
          // 1. Not already in SOS mode
          // 2. Haven't sent SOS recently (within cooldown period)
          const canTrigger = !state.sosActive && 
                            (!state.lastSOSTime || (now - state.lastSOSTime) > SOS_COOLDOWN_MS);
          
          if (canTrigger) {
            console.log(`🚨 CRASH DETECTED! G-force: ${gForce.toFixed(2)}G`);
            console.log(`⚡ Speed change: ${speedChange.toFixed(2)}`);
            state.triggerAutoCrashSOS(gForce, speedChange);
          } else if (state.sosActive) {
            console.log(`⏸️ SOS already active, ignoring additional impacts`);
          } else if (state.lastSOSTime) {
            const timeSinceLastSOS = Math.floor((now - state.lastSOSTime) / 1000);
            console.log(`⏳ SOS cooldown active (${timeSinceLastSOS}s ago, need ${SOS_COOLDOWN_MS/1000}s)`);
          }
        }
      });
      
      set({ isMonitoringAccelerometer: true });
      console.log('✅ Accelerometer monitoring started successfully');
      console.log(`🎯 Threshold: ${CRASH_THRESHOLD_G}G`);
      console.log('💡 Shake your device to test!');
    } catch (error) {
      console.error('❌ Failed to start accelerometer monitoring:', error);
      set({ isMonitoringAccelerometer: false });
    }
  },

  stopAccelerometerMonitoring: () => {
    if (accelerometerSubscription) {
      accelerometerSubscription.remove();
      accelerometerSubscription = null;
    }
    set({ isMonitoringAccelerometer: false });
  },

  triggerManualSOS: async (note?: string) => {
    const state = get();
    
    if (!state.currentLocation) {
      console.error('No location available');
      return;
    }

    try {
      console.log('📱 Sending manual SOS...');
      
      await api.post('/sos', {
        ...state.currentLocation,
        sos_type: 'manual',
        driver_note: note,
      });

      console.log('✅ Manual SOS sent successfully');
      
      set({ 
        sosActive: true, 
        sosType: 'manual',
        sosSent: true,
        lastSOSTime: Date.now()
      });
      
      // Reset after 5 seconds
      setTimeout(() => {
        set({ sosActive: false, sosType: null });
      }, 5000);
    } catch (error) {
      console.error('❌ Failed to send manual SOS:', error);
    }
  },

  triggerAutoCrashSOS: async (gForce: number, speedChange: number) => {
    const state = get();
    
    console.log('🚨 Starting SOS countdown...');
    
    // Start countdown
    set({ 
      sosActive: true, 
      sosType: 'auto_crash',
      sosCountdown: COUNTDOWN_SECONDS,
      sosSent: false // Reset flag at start of countdown
    });

    // Countdown timer
    countdownInterval = setInterval(() => {
      const currentState = get();
      const newCountdown = currentState.sosCountdown - 1;
      
      if (newCountdown <= 0) {
        console.log('⏰ Countdown finished, sending SOS...');
        
        // Send SOS only once
        if (currentState.currentLocation && !currentState.sosSent) {
          api.post('/sos', {
            ...currentState.currentLocation,
            sos_type: 'auto_crash',
            impact_g_force: gForce,
            speed_change: speedChange,
          })
          .then(() => {
            console.log('✅ SOS sent successfully');
            // Mark as sent and record timestamp
            set({ 
              sosSent: true,
              lastSOSTime: Date.now()
            });
          })
          .catch((error) => {
            console.error('❌ Failed to send SOS:', error);
          });
        }
        
        if (countdownInterval) {
          clearInterval(countdownInterval as any);
          countdownInterval = null;
        }
        
        // Keep sosActive true for a bit to show confirmation
        set({ sosCountdown: 0 });
        
        // Reset sosActive after 5 seconds
        setTimeout(() => {
          set({ sosActive: false, sosType: null });
        }, 5000);
      } else {
        set({ sosCountdown: newCountdown });
      }
    }, 1000) as any;
  },

  cancelSOS: () => {
    console.log('✋ User confirmed safety - SOS cancelled');
    
    if (countdownInterval) {
      clearInterval(countdownInterval as any);
      countdownInterval = null;
    }
    
    set({ 
      sosActive: false, 
      sosType: null,
      sosCountdown: 0,
      sosSent: false // Reset flag when user cancels
    });
  },

  loadEmergencyContacts: async () => {
    try {
      const response: any = await api.get('/emergency-contacts');
      set({ emergencyContacts: response.data || response });
    } catch (error) {
      console.error('Failed to load emergency contacts:', error);
    }
  },

  addEmergencyContact: async (contact: any) => {
    try {
      await api.post('/emergency-contacts', contact);
      get().loadEmergencyContacts();
    } catch (error) {
      console.error('Failed to add emergency contact:', error);
      throw error;
    }
  },

  deleteEmergencyContact: async (id: string) => {
    try {
      await api.delete(`/emergency-contacts/${id}`);
      get().loadEmergencyContacts();
    } catch (error) {
      console.error('Failed to delete emergency contact:', error);
      throw error;
    }
  },
}));

export default useSOS;
