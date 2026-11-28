import type {
  Competition,
  FactionId,
  LeaderboardEntry,
  RunActivity,
  RunnerProfile,
  Territory,
} from '@/types/domain';
import { haversineDistanceMeters } from '@/utils/geo';

export type LeaderboardScope = 'NEARBY' | 'DISTRICT' | 'GLOBAL';
export type LeaderboardMetric = 'TERRITORIES' | 'AREA' | 'DISTANCE' | 'SCORE';

interface RivalBaseline {
  userId: string;
  displayName: string;
  username: string;
  faction: FactionId;
  district: string;
  offsetLat: number;
  offsetLon: number;
  baseDistanceKm: number;
  baseConquestScore: number;
}

const REGIONAL_RUNNERS: RivalBaseline[] = [
  {
    userId: 'rival_aria',
    displayName: 'Aria Vance',
    username: '@aria_stride',
    faction: 'cobalt',
    district: 'Local Grid',
    offsetLat: 0.004,
    offsetLon: 0.003,
    baseDistanceKm: 48.4,
    baseConquestScore: 1420,
  },
  {
    userId: 'rival_kairo',
    displayName: 'Kairo Jin',
    username: '@kairo_blitz',
    faction: 'crimson',
    district: 'Local Grid',
    offsetLat: -0.005,
    offsetLon: 0.004,
    baseDistanceKm: 61.2,
    baseConquestScore: 1790,
  },
  {
    userId: 'rival_sol',
    displayName: 'Elena Sol',
    username: '@solaris_run',
    faction: 'amber',
    district: 'Local Grid',
    offsetLat: 0.007,
    offsetLon: -0.006,
    baseDistanceKm: 39.8,
    baseConquestScore: 1180,
  },
  {
    userId: 'rival_milo',
    displayName: 'Milo Mercer',
    username: '@milo_trail',
    faction: 'emerald',
    district: 'Metro North',
    offsetLat: 0.032,
    offsetLon: -0.024,
    baseDistanceKm: 74.6,
    baseConquestScore: 2110,
  },
  {
    userId: 'rival_nova',
    displayName: 'Nova Sato',
    username: '@nova_apex',
    faction: 'cobalt',
    district: 'Harbor West',
    offsetLat: 0.08,
    offsetLon: 0.07,
    baseDistanceKm: 92.1,
    baseConquestScore: 2650,
  },
];

/**
 * Computes location-aware leaderboard rankings combining live territory ownership
 * with nearby and regional runners.
 */
export function buildLeaderboard(
  currentUser: RunnerProfile,
  territories: Territory[],
  runs: RunActivity[],
  scope: LeaderboardScope,
  metric: LeaderboardMetric
): LeaderboardEntry[] {
  const userLocation = currentUser.homeLocation;

  const tallyForOwner = (ownerId: string) => {
    const owned = territories.filter((t) => t.ownerId === ownerId);
    const areaControlledSqKm = Number(
      owned.reduce((acc, t) => acc + t.areaSqKm, 0).toFixed(3)
    );
    return {
      territoriesOwned: owned.length,
      areaControlledSqKm,
    };
  };

  const userTally = tallyForOwner(currentUser.id);
  const verifiedUserDistKm = Number(
    (
      runs
        .filter((r) => r.userId === currentUser.id && r.validation.status === 'VERIFIED')
        .reduce((acc, r) => acc + r.distanceMeters, 0) / 1000
    ).toFixed(2)
  );

  const entries: LeaderboardEntry[] = [
    {
      rank: 1,
      userId: currentUser.id,
      displayName: currentUser.displayName,
      username: `@${currentUser.username}`,
      faction: currentUser.faction,
      district: currentUser.homeDistrict,
      distanceFromUserKm: 0,
      territoriesOwned: userTally.territoriesOwned,
      areaControlledSqKm: userTally.areaControlledSqKm,
      verifiedDistanceKm: Math.max(verifiedUserDistKm, Number((currentUser.totalDistanceMeters / 1000).toFixed(2))),
      conquestScore:
        currentUser.xp + userTally.territoriesOwned * 180 + currentUser.conquestsWon * 120,
      isCurrentUser: true,
    },
    ...REGIONAL_RUNNERS.map((rival) => {
      const tally = tallyForOwner(rival.userId);
      const distKm = Number(
        (
          haversineDistanceMeters(userLocation, {
            latitude: userLocation.latitude + rival.offsetLat,
            longitude: userLocation.longitude + rival.offsetLon,
          }) / 1000
        ).toFixed(1)
      );
      return {
        rank: 1,
        userId: rival.userId,
        displayName: rival.displayName,
        username: rival.username,
        faction: rival.faction,
        district: rival.district,
        distanceFromUserKm: distKm,
        territoriesOwned: tally.territoriesOwned,
        areaControlledSqKm: tally.areaControlledSqKm,
        verifiedDistanceKm: rival.baseDistanceKm,
        conquestScore: rival.baseConquestScore + tally.territoriesOwned * 150,
      };
    }),
  ];

  const scoped = entries.filter((e) => {
    if (scope === 'NEARBY') return e.distanceFromUserKm <= 5;
    if (scope === 'DISTRICT') return e.district === currentUser.homeDistrict || e.distanceFromUserKm <= 8;
    return true;
  });

  scoped.sort((a, b) => {
    switch (metric) {
      case 'TERRITORIES':
        return b.territoriesOwned - a.territoriesOwned || b.conquestScore - a.conquestScore;
      case 'AREA':
        return b.areaControlledSqKm - a.areaControlledSqKm || b.conquestScore - a.conquestScore;
      case 'DISTANCE':
        return b.verifiedDistanceKm - a.verifiedDistanceKm;
      case 'SCORE':
      default:
        return b.conquestScore - a.conquestScore;
    }
  });

  return scoped.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

/**
 * Updates competition progress for a runner after a verified run.
 */
export function updateCompetitionsAfterRun(
  competitions: Competition[],
  runner: RunnerProfile,
  run: RunActivity
): Competition[] {
  if (run.validation.status !== 'VERIFIED') return competitions;

  const runKm = run.distanceMeters / 1000;
  const conquestCount = run.impacts.filter(
    (i) => i.type === 'CLAIMED' || i.type === 'CONQUERED'
  ).length;
  const uniqueSectors = new Set(run.impacts.map((i) => i.territoryId)).size;

  return competitions.map((comp) => {
    const existing = comp.participants.find((p) => p.userId === runner.id);
    if (!existing) return comp;

    let delta = 0;
    if (comp.category === 'DISTANCE') delta = runKm;
    else if (comp.category === 'CONQUEST') delta = conquestCount;
    else if (comp.category === 'EXPLORATION') delta = uniqueSectors;
    else if (comp.category === 'STREAK') delta = 1;

    if (delta <= 0) return comp;

    return {
      ...comp,
      participants: comp.participants.map((p) =>
        p.userId === runner.id
          ? { ...p, progress: Number((p.progress + delta).toFixed(2)) }
          : p
      ),
    };
  });
}
