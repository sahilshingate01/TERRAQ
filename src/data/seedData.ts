import { validateRunActivity } from '@/engine/antiCheat';
import { generateTerritoryGridAround } from '@/engine/conquestEngine';
import { generateSimulatedRunPoints } from '@/utils/runSimulation';
import type {
  AppPreferences,
  Competition,
  RunActivity,
  RunnerProfile,
  Territory,
} from '@/types/domain';
import { computePathDistanceMeters } from '@/utils/geo';

// Default coordinates (Pune / Central Urban Parkland) used only if live GPS is unavailable
export const DEFAULT_CENTER = {
  latitude: 18.5204,
  longitude: 73.8567,
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  distanceUnit: 'km',
  hapticFeedback: true,
  autoFortifyNearby: true,
  highAccuracyGps: true,
  showGridOverlay: true,
};

export function createDemoRunner(now: number = Date.now()): RunnerProfile {
  return {
    id: 'runner_demo_1',
    username: 'strider_one',
    displayName: 'Alex Mercer',
    email: 'alex@terraq.run',
    passwordHash: 'demo_hash_strider',
    faction: 'emerald',
    homeDistrict: 'Local Grid',
    homeLocation: DEFAULT_CENTER,
    xp: 480,
    level: 2,
    rankTitle: 'Border Strider',
    totalDistanceMeters: 14820,
    totalRuns: 3,
    verifiedRuns: 3,
    conquestsWon: 2,
    territoriesFortified: 2,
    badges: ['First Claim', 'Verified Strider'],
    joinedAt: now - 14 * 24 * 3600 * 1000,
  };
}

export function createSeedWorld(
  center: { latitude: number; longitude: number } = DEFAULT_CENTER,
  runner: RunnerProfile = createDemoRunner(),
  now: number = Date.now()
): {
  territories: Territory[];
  runs: RunActivity[];
  competitions: Competition[];
} {
  const territories = generateTerritoryGridAround(
    center.latitude,
    center.longitude,
    runner.homeDistrict,
    now
  );

  // Give the demo runner ownership of the center sector initially
  territories[0] = {
    ...territories[0],
    ownerId: runner.id,
    ownerName: runner.displayName,
    ownerFaction: runner.faction,
    strength: 76,
    tier: 3,
    captureCount: 3,
    lastActivityAt: now - 4 * 3600 * 1000,
    history: [
      {
        id: 'seed_cap_1',
        territoryId: territories[0].id,
        actorId: runner.id,
        actorName: runner.displayName,
        faction: runner.faction,
        action: 'CLAIMED',
        timestamp: now - 26 * 3600 * 1000,
        note: 'Initial sector capture via 1.18 km perimeter loop.',
      },
      {
        id: 'seed_cap_2',
        territoryId: territories[0].id,
        actorId: runner.id,
        actorName: runner.displayName,
        faction: runner.faction,
        action: 'FORTIFIED',
        timestamp: now - 4 * 3600 * 1000,
        note: 'Fortified defenses +24 HP to 76/100.',
      },
    ],
  };

  // Seed 2 historical verified runs
  const pts1 = generateSimulatedRunPoints(territories[0], 'FORTIFY_PATROL', now - 26 * 3600 * 1000);
  const pts2 = generateSimulatedRunPoints(territories[0], 'CONQUEST_LOOP', now - 4 * 3600 * 1000);

  const dist1 = computePathDistanceMeters(pts1);
  const dur1 = Math.round((pts1[pts1.length - 1].timestamp - pts1[0].timestamp) / 1000);
  const dist2 = computePathDistanceMeters(pts2);
  const dur2 = Math.round((pts2[pts2.length - 1].timestamp - pts2[0].timestamp) / 1000);

  const runs: RunActivity[] = [
    {
      id: 'run_seed_2',
      userId: runner.id,
      title: 'Morning Perimeter Fortification',
      startedAt: pts2[0].timestamp,
      endedAt: pts2[pts2.length - 1].timestamp,
      durationSec: dur2,
      distanceMeters: dist2,
      avgPaceSecPerKm: dur2 / (dist2 / 1000),
      maxSpeedKmh: 13.8,
      elevationGainMeters: 18,
      calories: Math.round((dist2 / 1000) * 64),
      points: pts2,
      validation: validateRunActivity(runner.id, pts2),
      impacts: [
        {
          territoryId: territories[0].id,
          territoryName: territories[0].name,
          type: 'FORTIFIED',
          previousOwnerId: runner.id,
          newOwnerId: runner.id,
          strengthDelta: 24,
          newStrength: 76,
          xpEarned: 101,
        },
      ],
    },
    {
      id: 'run_seed_1',
      userId: runner.id,
      title: 'Emerald Crest Capture Loop',
      startedAt: pts1[0].timestamp,
      endedAt: pts1[pts1.length - 1].timestamp,
      durationSec: dur1,
      distanceMeters: dist1,
      avgPaceSecPerKm: dur1 / (dist1 / 1000),
      maxSpeedKmh: 12.6,
      elevationGainMeters: 12,
      calories: Math.round((dist1 / 1000) * 64),
      points: pts1,
      validation: validateRunActivity(runner.id, pts1),
      impacts: [
        {
          territoryId: territories[0].id,
          territoryName: territories[0].name,
          type: 'CLAIMED',
          previousOwnerId: null,
          newOwnerId: runner.id,
          strengthDelta: 52,
          newStrength: 52,
          xpEarned: 160,
        },
      ],
    },
  ];

  const competitions: Competition[] = [
    {
      id: 'comp_sector_blitz',
      title: 'Weekend Sector Blitz',
      description: 'Claim or conquer rival territories across your local hex grid before Sunday midnight.',
      district: runner.homeDistrict,
      category: 'CONQUEST',
      targetValue: 3,
      unit: 'sectors',
      rewardXp: 450,
      rewardBadge: 'Blitz Conqueror',
      startsAt: now - 2 * 24 * 3600 * 1000,
      endsAt: now + 5 * 24 * 3600 * 1000,
      participants: [
        { userId: 'rival_kairo', displayName: 'Kairo Jin', faction: 'crimson', progress: 2 },
        { userId: runner.id, displayName: runner.displayName, faction: runner.faction, progress: 1 },
        { userId: 'rival_aria', displayName: 'Aria Vance', faction: 'cobalt', progress: 1 },
      ],
    },
    {
      id: 'comp_10k_patrol',
      title: '10K Border Patrol',
      description: 'Log 10 verified kilometers patrolling and reinforcing neighborhood territories.',
      district: runner.homeDistrict,
      category: 'DISTANCE',
      targetValue: 10,
      unit: 'km',
      rewardXp: 300,
      rewardBadge: 'Iron Strider',
      startsAt: now - 3 * 24 * 3600 * 1000,
      endsAt: now + 4 * 24 * 3600 * 1000,
      participants: [
        { userId: 'rival_aria', displayName: 'Aria Vance', faction: 'cobalt', progress: 7.4 },
        { userId: runner.id, displayName: runner.displayName, faction: runner.faction, progress: 2.1 },
        { userId: 'rival_sol', displayName: 'Elena Sol', faction: 'amber', progress: 4.8 },
      ],
    },
    {
      id: 'comp_grid_explorer',
      title: 'Four-Corner Explorer',
      description: 'Record verified GPS activity inside at least 4 distinct geographic sectors.',
      district: 'Regional',
      category: 'EXPLORATION',
      targetValue: 4,
      unit: 'sectors',
      rewardXp: 350,
      rewardBadge: 'Pathfinder',
      startsAt: now - 1 * 24 * 3600 * 1000,
      endsAt: now + 6 * 24 * 3600 * 1000,
      participants: [
        { userId: 'rival_milo', displayName: 'Milo Mercer', faction: 'emerald', progress: 3 },
        { userId: 'rival_kairo', displayName: 'Kairo Jin', faction: 'crimson', progress: 2 },
      ],
    },
  ];

  return { territories, runs, competitions };
}
