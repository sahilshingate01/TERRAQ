import assert from 'node:assert/strict';
import test from 'node:test';

import { generateTerritoryGridAround } from '@/engine/conquestEngine';
import { generateSimulatedRunPoints, summarizeRunTelemetry } from '@/utils/runSimulation';
import { computeRunSplits } from '@/utils/splits';

test('computeRunSplits slices simulated run into valid 250m pace segments', () => {
  const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Local Grid', 1_700_000_000_000);
  const pts = generateSimulatedRunPoints(grid[0], 'CONQUEST_LOOP', 1_700_000_000_000);

  const telemetry = summarizeRunTelemetry(pts);
  assert.ok(telemetry.distanceMeters > 900);
  assert.ok(telemetry.avgPaceSecPerKm > 180 && telemetry.avgPaceSecPerKm < 450);

  const splits = computeRunSplits(pts, 250);
  assert.ok(splits.length >= 3);
  assert.ok(splits.every((s) => s.distanceMeters > 0 && s.paceSecPerKm > 0));
});
