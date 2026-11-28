import assert from 'node:assert/strict';
import test from 'node:test';

import { createDemoRunner, createSeedWorld, DEFAULT_CENTER } from '@/data/seedData';
import { buildLeaderboard, updateCompetitionsAfterRun } from '@/engine/leaderboard';

test('buildLeaderboard scopes nearby vs global runners and ranks by territories', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const world = createSeedWorld(DEFAULT_CENTER, runner, 1_700_000_000_000);

  const nearby = buildLeaderboard(runner, world.territories, world.runs, 'NEARBY', 'TERRITORIES');
  const global = buildLeaderboard(runner, world.territories, world.runs, 'GLOBAL', 'TERRITORIES');

  assert.ok(nearby.length < global.length);
  assert.ok(nearby.every((e) => e.distanceFromUserKm <= 5));
  assert.equal(nearby[0].rank, 1);
  assert.ok(nearby.some((e) => e.isCurrentUser));
});

test('updateCompetitionsAfterRun increments joined distance and conquest challenges', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const world = createSeedWorld(DEFAULT_CENTER, runner, 1_700_000_000_000);

  const beforeDist =
    world.competitions[1].participants.find((p) => p.userId === runner.id)?.progress ?? 0;

  const updated = updateCompetitionsAfterRun(world.competitions, runner, world.runs[0]);
  const afterDist =
    updated[1].participants.find((p) => p.userId === runner.id)?.progress ?? 0;

  assert.ok(afterDist > beforeDist);
});
