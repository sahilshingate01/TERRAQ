import assert from 'node:assert/strict';
import test from 'node:test';

import { validateRunActivity } from '@/engine/antiCheat';
import { generateTerritoryGridAround } from '@/engine/conquestEngine';
import type { GeoPoint } from '@/types/domain';
import { generateSimulatedRunPoints } from '@/utils/runSimulation';

const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Test Grid', 1_700_000_000_000);

test('validateRunActivity verifies authentic human running loop', () => {
  const pts = generateSimulatedRunPoints(grid[0], 'CONQUEST_LOOP', 1_700_000_000_000);
  const res = validateRunActivity('runner_1', pts);
  assert.equal(res.status, 'VERIFIED');
  assert.ok(res.trustScore >= 90);
  assert.ok(res.integrityHash.startsWith('trq_'));
});

test('validateRunActivity rejects vehicle speed and teleportation cheats', () => {
  const pts = generateSimulatedRunPoints(grid[0], 'VEHICLE_CHEAT', 1_700_000_000_000);
  const res = validateRunActivity('runner_1', pts);
  assert.equal(res.status, 'REJECTED');
  assert.ok(res.trustScore < 50);
  const teleportCheck = res.checks.find((c) => c.id === 'teleport_guard');
  assert.equal(teleportCheck?.passed, false);
});

test('validateRunActivity rejects hardware-mocked GPS coordinates', () => {
  const pts = generateSimulatedRunPoints(grid[0], 'FORTIFY_PATROL', 1_700_000_000_000).map((p) => ({
    ...p,
    mocked: true,
  }));
  const res = validateRunActivity('runner_1', pts);
  assert.equal(res.status, 'REJECTED');
  assert.equal(res.checks.find((c) => c.id === 'mock_guard')?.passed, false);
});

test('validateRunActivity rejects runs shorter than minimum qualifying distance', () => {
  const pts: GeoPoint[] = [
    { latitude: 18.5204, longitude: 73.8567, timestamp: 1_000_000, accuracy: 5 },
    { latitude: 18.5205, longitude: 73.8567, timestamp: 1_020_000, accuracy: 5 },
    { latitude: 18.5206, longitude: 73.8567, timestamp: 1_045_000, accuracy: 5 },
  ];
  const res = validateRunActivity('runner_1', pts);
  assert.equal(res.status, 'REJECTED');
  assert.equal(res.checks.find((c) => c.id === 'min_distance')?.passed, false);
});
