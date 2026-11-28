import assert from 'node:assert/strict';
import test from 'node:test';

import { createDemoRunner, createSeedWorld, DEFAULT_CENTER } from '@/data/seedData';
import { isValidEmail, normalizeUsername } from '@/utils/auth';
import { serializeRunToGpx } from '@/utils/exportRun';

test('email and username validators sanitize and verify runner credentials', () => {
  assert.equal(isValidEmail('alex@terraq.run'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(normalizeUsername('  Apex Runner! 01 '), 'apex_runner_01_');
});

test('serializeRunToGpx exports valid GPX 1.1 trackpoints', () => {
  const runner = createDemoRunner(1_700_000_000_000);
  const world = createSeedWorld(DEFAULT_CENTER, runner, 1_700_000_000_000);
  const gpx = serializeRunToGpx(world.runs[0]);
  assert.ok(gpx.includes('<gpx version="1.1"'));
  assert.ok(gpx.includes('<trkpt lat='));
  assert.ok(gpx.includes('</gpx>'));
});
