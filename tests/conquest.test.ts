import assert from 'node:assert/strict';
import test from 'node:test';

import { createDemoRunner } from '@/data/seedData';
import { validateRunActivity } from '@/engine/antiCheat';
import {
  applyRunToTerritories,
  applyTerritoryDecay,
  generateTerritoryGridAround,
} from '@/engine/conquestEngine';
import { generateSimulatedRunPoints } from '@/utils/runSimulation';

test('verified run claims neutral territory and fortifies owned territory', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Local Grid', 1_700_000_000_000);

  const pts = generateSimulatedRunPoints(grid[0], 'CONQUEST_LOOP', 1_700_000_000_000);
  const validation = validateRunActivity(runner.id, pts);
  assert.equal(validation.status, 'VERIFIED');

  const claimed = applyRunToTerritories('run_claim', runner, pts, validation, grid);
  assert.equal(claimed.impacts.length, 1);
  assert.equal(claimed.impacts[0].type, 'CLAIMED');
  assert.equal(claimed.updatedTerritories[0].ownerId, runner.id);

  const fortified = applyRunToTerritories(
    'run_fort',
    runner,
    pts,
    validation,
    claimed.updatedTerritories
  );
  assert.equal(fortified.impacts[0].type, 'FORTIFIED');
  assert.ok(fortified.updatedTerritories[0].strength >= claimed.updatedTerritories[0].strength);
});

test('verified siege conquers rival territory when HP drops to zero', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Local Grid', 1_700_000_000_000);
  grid[2] = { ...grid[2], strength: 25, tier: 1 };

  const pts = generateSimulatedRunPoints(grid[2], 'CONQUEST_LOOP', 1_700_000_000_000);
  const validation = validateRunActivity(runner.id, pts);

  const siege = applyRunToTerritories('run_siege', runner, pts, validation, grid);
  assert.equal(siege.impacts[0].type, 'CONQUERED');
  assert.equal(siege.updatedTerritories[2].ownerId, runner.id);
});

test('rejected run cannot mutate territory ownership', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Local Grid', 1_700_000_000_000);
  const pts = generateSimulatedRunPoints(grid[0], 'VEHICLE_CHEAT', 1_700_000_000_000);
  const validation = validateRunActivity(runner.id, pts);
  assert.equal(validation.status, 'REJECTED');

  const res = applyRunToTerritories('run_bad', runner, pts, validation, grid);
  assert.equal(res.impacts.length, 0);
  assert.equal(res.updatedTerritories[0].ownerId, null);
});

test('applyTerritoryDecay gradually weakens neglected territories without dropping below 15', () => {
  const now = 1_700_000_000_000;
  const grid = generateTerritoryGridAround(18.5204, 73.8567, 'Local Grid', now);
  const aged = applyTerritoryDecay(grid, now + 5 * 24 * 3600 * 1000);
  assert.ok(aged[2].strength < grid[2].strength);
  assert.ok(aged[2].strength >= 15);
});
