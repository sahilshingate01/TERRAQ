import * as Location from 'expo-location';

import type { GeoPoint } from '@/types/domain';
export {
  generateSimulatedRunPoints,
  summarizeRunTelemetry,
  type SimulatedRoutePreset,
} from '@/utils/runSimulation';

export interface GpsPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export async function requestGpsPermission(): Promise<GpsPermissionResult> {
  const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
  return {
    granted: status === 'granted',
    canAskAgain,
    status,
  };
}

export async function getCurrentGpsFix(): Promise<GeoPoint | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      timestamp: loc.timestamp || Date.now(),
      altitude: loc.coords.altitude,
      accuracy: loc.coords.accuracy,
      speed: loc.coords.speed,
      mocked: (loc as unknown as { mocked?: boolean }).mocked ?? false,
    };
  } catch {
    return null;
  }
}

export async function startGpsWatcher(
  highAccuracy: boolean,
  onPoint: (point: GeoPoint) => void
): Promise<Location.LocationSubscription> {
  return Location.watchPositionAsync(
    {
      accuracy: highAccuracy ? Location.Accuracy.BestForNavigation : Location.Accuracy.Balanced,
      timeInterval: 2000,
      distanceInterval: 5,
    },
    (loc) => {
      onPoint({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        timestamp: loc.timestamp || Date.now(),
        altitude: loc.coords.altitude,
        accuracy: loc.coords.accuracy,
        speed: loc.coords.speed,
        mocked: (loc as unknown as { mocked?: boolean }).mocked ?? false,
      });
    }
  );
}
