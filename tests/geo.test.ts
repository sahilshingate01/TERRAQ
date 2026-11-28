import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computePathDistanceMeters,
  computePolygonAreaSqKm,
  createHexPolygon,
  formatDistance,
  formatDuration,
  formatPace,
  haversineDistanceMeters,
  isPointInPolygon,
  projectToMercator,
  unprojectFromMercator,
} from '@/utils/geo';

test('haversineDistanceMeters computes accurate surface distance', () => {
  const a = { latitude: 18.5204, longitude: 73.8567 };
  const b = { latitude: 18.5294, longitude: 73.8567 };
  const d = haversineDistanceMeters(a, b);
  assert.ok(d > 990 && d < 1015, `Expected ~1000m, got ${d}`);
});

test('createHexPolygon generates valid closed-area hexagon containing center', () => {
  const center = { latitude: 18.5204, longitude: 73.8567 };
  const hex = createHexPolygon(center.latitude, center.longitude, 240);
  assert.equal(hex.length, 6);
  assert.equal(isPointInPolygon(center, hex), true);
  assert.equal(isPointInPolygon({ latitude: 18.56, longitude: 73.9 }, hex), false);

  const area = computePolygonAreaSqKm(hex);
  assert.ok(area > 0.13 && area < 0.17, `Expected ~0.15 sq km, got ${area}`);
});

test('Mercator projection round-trips coordinates accurately', () => {
  const lat = 18.5204;
  const lon = 73.8567;
  const pt = projectToMercator(lat, lon, 15);
  const back = unprojectFromMercator(pt.x, pt.y, 15);
  assert.ok(Math.abs(back.latitude - lat) < 1e-6);
  assert.ok(Math.abs(back.longitude - lon) < 1e-6);
});

test('computePathDistanceMeters and formatters handle km/mi and paces', () => {
  const pts = [
    { latitude: 18.5204, longitude: 73.8567 },
    { latitude: 18.5249, longitude: 73.8567 },
  ];
  const dist = computePathDistanceMeters(pts);
  assert.ok(dist > 490 && dist < 510);
  assert.equal(formatDistance(1500, 'km'), '1.50 km');
  assert.equal(formatDistance(420, 'km'), '420 m');
  assert.equal(formatDuration(3665), '1:01:05');
  assert.equal(formatPace(300, 'km'), '5:00/km');
});
