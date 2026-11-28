import * as Location from 'expo-location';

import { GeoPoint, Territory } from '@/types/domain';
import { computePathDistanceMeters, haversineDistanceMeters, toRadians } from '@/utils/geo';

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

export type SimulatedRoutePreset = 'CONQUEST_LOOP' | 'FORTIFY_PATROL' | 'VEHICLE_CHEAT';

/**
 * Generates realistic timestamped GPS waypoints around a target territory
 * for emulator testing, indoor demos, and anti-cheat verification.
 */
export function generateSimulatedRunPoints(
  targetTerritory: Territory,
  preset: SimulatedRoutePreset,
  startTimeMs: number = Date.now() - 240000
): GeoPoint[] {
  const { latitude: cLat, longitude: cLon } = targetTerritory.center;
  const latDegPerM = 1 / 111320;
  const lonDegPerM = 1 / (111320 * Math.cos(toRadians(cLat)));

  const points: GeoPoint[] = [];
  const totalSteps = 26;
  const radiusM = preset === 'FORTIFY_PATROL' ? 140 : 185;
  // Normal running pace ~ 5:15/km (~3.17 m/s); vehicle cheat ~ 44 km/h (~12.2 m/s)
  const stepIntervalMs = preset === 'VEHICLE_CHEAT' ? 2500 : 10000;

  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const angle = t * Math.PI * 2;
    const wobble = Math.sin(t * Math.PI * 6) * 8;
    const r = radiusM + wobble;

    let dLat = Math.sin(angle) * r * latDegPerM;
    let dLon = Math.cos(angle) * r * lonDegPerM;

    if (preset === 'VEHICLE_CHEAT' && i === 12) {
      // Inject an anomalous GPS teleport spike
      dLon += 1400 * lonDegPerM;
    }

    points.push({
      latitude: Number((cLat + dLat).toFixed(6)),
      longitude: Number((cLon + dLon).toFixed(6)),
      timestamp: startTimeMs + i * stepIntervalMs,
      altitude: 42 + Math.sin(angle) * 6,
      accuracy: 5 + (i % 4),
      speed: preset === 'VEHICLE_CHEAT' ? 12.4 : 3.2,
      mocked: false,
    });
  }

  return points;
}

/**
 * Computes instantaneous and average pace metrics from an active run point array.
 */
export function summarizeRunTelemetry(points: GeoPoint[]): {
  distanceMeters: number;
  durationSec: number;
  avgPaceSecPerKm: number;
  currentSpeedKmh: number;
  maxSpeedKmh: number;
} {
  if (points.length < 2) {
    return {
      distanceMeters: 0,
      durationSec: 0,
      avgPaceSecPerKm: 0,
      currentSpeedKmh: 0,
      maxSpeedKmh: 0,
    };
  }

  const distanceMeters = computePathDistanceMeters(points);
  const durationSec = Math.max(1, (points[points.length - 1].timestamp - points[0].timestamp) / 1000);
  const avgPaceSecPerKm = distanceMeters > 10 ? durationSec / (distanceMeters / 1000) : 0;

  let maxSpeedKmh = 0;
  let currentSpeedKmh = 0;
  for (let i = 1; i < points.length; i++) {
    const dt = (points[i].timestamp - points[i - 1].timestamp) / 1000;
    if (dt > 0) {
      const segM = haversineDistanceMeters(points[i - 1], points[i]);
      const spd = (segM / dt) * 3.6;
      if (spd > maxSpeedKmh) maxSpeedKmh = spd;
      if (i === points.length - 1) currentSpeedKmh = spd;
    }
  }

  return {
    distanceMeters,
    durationSec,
    avgPaceSecPerKm,
    currentSpeedKmh,
    maxSpeedKmh,
  };
}
