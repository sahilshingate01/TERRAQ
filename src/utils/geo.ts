import type { GeoPoint } from '@/types/domain';

const EARTH_RADIUS_METERS = 6371000;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes Haversine surface distance in meters between two WGS84 coordinates.
 */
export function haversineDistanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Total path distance across an ordered list of GPS points.
 */
export function computePathDistanceMeters(points: Array<{ latitude: number; longitude: number }>): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineDistanceMeters(points[i - 1], points[i]);
  }
  return total;
}

/**
 * Computes positive elevation gain in meters with simple 1.5m jitter threshold.
 */
export function computeElevationGain(points: GeoPoint[]): number {
  let gain = 0;
  let lastValidAlt: number | null = null;
  for (const pt of points) {
    if (typeof pt.altitude === 'number' && Number.isFinite(pt.altitude)) {
      if (lastValidAlt !== null) {
        const delta = pt.altitude - lastValidAlt;
        if (delta > 1.5) {
          gain += delta;
        }
      }
      lastValidAlt = pt.altitude;
    }
  }
  return Math.round(gain);
}

/**
 * Ray-casting point-in-polygon check for geographic polygons.
 */
export function isPointInPolygon(
  point: { latitude: number; longitude: number },
  polygon: Array<{ latitude: number; longitude: number }>
): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  const x = point.longitude;
  const y = point.latitude;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Generates a flat-topped hexagonal territory polygon around a center coordinate.
 */
export function createHexPolygon(
  centerLat: number,
  centerLon: number,
  radiusMeters: number
): Array<{ latitude: number; longitude: number }> {
  const vertices: Array<{ latitude: number; longitude: number }> = [];
  const latDegPerMeter = 1 / 111320;
  const lonDegPerMeter = 1 / (111320 * Math.cos(toRadians(centerLat)));

  for (let i = 0; i < 6; i++) {
    const angle = toRadians(60 * i + 30);
    const dLat = Math.sin(angle) * radiusMeters * latDegPerMeter;
    const dLon = Math.cos(angle) * radiusMeters * lonDegPerMeter;
    vertices.push({
      latitude: Number((centerLat + dLat).toFixed(6)),
      longitude: Number((centerLon + dLon).toFixed(6)),
    });
  }
  return vertices;
}

/**
 * Approximates polygon area in square kilometers using local equirectangular projection.
 */
export function computePolygonAreaSqKm(polygon: Array<{ latitude: number; longitude: number }>): number {
  if (polygon.length < 3) return 0;
  const refLat = polygon[0].latitude;
  const latScale = 111.32;
  const lonScale = 111.32 * Math.cos(toRadians(refLat));

  let area = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    const x1 = p1.longitude * lonScale;
    const y1 = p1.latitude * latScale;
    const x2 = p2.longitude * lonScale;
    const y2 = p2.latitude * latScale;
    area += x1 * y2 - x2 * y1;
  }
  return Number((Math.abs(area) / 2).toFixed(3));
}

/**
 * Web Mercator projection helpers for interactive vector & tile map rendering.
 */
export function projectToMercator(lat: number, lon: number, zoom: number): { x: number; y: number } {
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const scale = 256 * Math.pow(2, zoom);
  const x = ((lon + 180) / 360) * scale;
  const sinLat = Math.sin(toRadians(clampedLat));
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

export function unprojectFromMercator(x: number, y: number, zoom: number): { latitude: number; longitude: number } {
  const scale = 256 * Math.pow(2, zoom);
  const longitude = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const latitude = toDegrees(Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))));
  return { latitude, longitude };
}

export function formatDistance(meters: number, unit: 'km' | 'mi' = 'km'): string {
  if (unit === 'mi') {
    const miles = meters / 1609.344;
    return miles >= 0.1 ? `${miles.toFixed(2)} mi` : `${Math.round(meters * 3.28084)} ft`;
  }
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
}

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatPace(secPerKm: number, unit: 'km' | 'mi' = 'km'): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3600) return '--:--';
  const adjusted = unit === 'mi' ? secPerKm * 1.609344 : secPerKm;
  const mins = Math.floor(adjusted / 60);
  const secs = Math.round(adjusted % 60);
  return `${mins}:${String(secs === 60 ? 0 : secs).padStart(2, '0')}/${unit}`;
}
