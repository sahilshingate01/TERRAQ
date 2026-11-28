import type {
  FactionId,
  GeoPoint,
  RunnerProfile,
  Territory,
  TerritoryImpact,
  ValidationResult,
} from '@/types/domain';
import {
  computePathDistanceMeters,
  computePolygonAreaSqKm,
  createHexPolygon,
  haversineDistanceMeters,
  isPointInPolygon,
} from '@/utils/geo';

export interface ConquestEvaluationResult {
  updatedTerritories: Territory[];
  impacts: TerritoryImpact[];
  totalXpEarned: number;
}

function tierFromStrengthAndCaptures(strength: number, captureCount: number): 1 | 2 | 3 | 4 | 5 {
  const score = strength + Math.min(30, captureCount * 5);
  if (score >= 115) return 5;
  if (score >= 95) return 4;
  if (score >= 75) return 3;
  if (score >= 55) return 2;
  return 1;
}

/**
 * Evaluates how much verified distance in meters a GPS track covers inside (or within 45m of)
 * a territory's boundary polygon.
 */
export function computeCoverageInTerritory(points: GeoPoint[], territory: Territory): number {
  if (points.length < 2) return 0;
  let insideMeters = 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const mid = {
      latitude: (a.latitude + b.latitude) / 2,
      longitude: (a.longitude + b.longitude) / 2,
    };
    const inPoly =
      isPointInPolygon(a, territory.polygon) ||
      isPointInPolygon(b, territory.polygon) ||
      isPointInPolygon(mid, territory.polygon);
    const nearCenter = haversineDistanceMeters(mid, territory.center) <= 220;

    if (inPoly || nearCenter) {
      insideMeters += haversineDistanceMeters(a, b);
    }
  }
  return insideMeters;
}

/**
 * Checks whether a GPS track forms a qualifying loop or strong perimeter sweep.
 */
export function hasLoopClosureBonus(points: GeoPoint[]): boolean {
  if (points.length < 6) return false;
  const total = computePathDistanceMeters(points);
  if (total < 350) return false;
  const startEndGap = haversineDistanceMeters(points[0], points[points.length - 1]);
  return startEndGap <= Math.max(90, total * 0.22);
}

/**
 * Applies territory claiming, fortification, and conquest mechanics for a validated run.
 * Only VERIFIED runs mutate territory ownership.
 */
export function applyRunToTerritories(
  runId: string,
  runner: RunnerProfile,
  points: GeoPoint[],
  validation: ValidationResult,
  territories: Territory[],
  now: number = Date.now()
): ConquestEvaluationResult {
  if (validation.status !== 'VERIFIED') {
    return {
      updatedTerritories: territories,
      impacts: [],
      totalXpEarned: validation.status === 'FLAGGED' ? 15 : 0,
    };
  }

  const loopBonus = hasLoopClosureBonus(points);
  const impacts: TerritoryImpact[] = [];
  let totalXpEarned = Math.round(computePathDistanceMeters(points) / 40);

  const updatedTerritories = territories.map((territory) => {
    const coverageMeters = computeCoverageInTerritory(points, territory);
    if (coverageMeters < territory.minQualifyingMeters) {
      return territory;
    }

    const effectivePower = Math.round(
      (coverageMeters / 100) * 18 * (loopBonus ? 1.25 : 1)
    );

    // Case 1: Neutral territory -> Claim
    if (territory.ownerId === null) {
      const initialStrength = Math.min(100, Math.max(40, 35 + effectivePower));
      const newTier = tierFromStrengthAndCaptures(initialStrength, territory.captureCount + 1);
      const xpEarned = 120 + (loopBonus ? 40 : 0);
      totalXpEarned += xpEarned;

      impacts.push({
        territoryId: territory.id,
        territoryName: territory.name,
        type: 'CLAIMED',
        previousOwnerId: null,
        newOwnerId: runner.id,
        strengthDelta: initialStrength,
        newStrength: initialStrength,
        xpEarned,
      });

      return {
        ...territory,
        ownerId: runner.id,
        ownerName: runner.displayName,
        ownerFaction: runner.faction,
        strength: initialStrength,
        tier: newTier,
        captureCount: territory.captureCount + 1,
        lastActivityAt: now,
        history: [
          {
            id: `${runId}_${territory.id}`,
            territoryId: territory.id,
            actorId: runner.id,
            actorName: runner.displayName,
            faction: runner.faction,
            action: 'CLAIMED' as const,
            timestamp: now,
            note: `Claimed after ${Math.round(coverageMeters)}m qualifying route${loopBonus ? ' (Loop Bonus)' : ''}.`,
          },
          ...territory.history,
        ].slice(0, 15),
      };
    }

    // Case 2: Owned by current runner -> Fortify / Strengthen
    if (territory.ownerId === runner.id) {
      const boost = Math.max(12, Math.min(40, effectivePower));
      const newStrength = Math.min(territory.maxStrength, territory.strength + boost);
      const delta = newStrength - territory.strength;
      const newTier = tierFromStrengthAndCaptures(newStrength, territory.captureCount);
      const xpEarned = 65 + Math.round(delta * 1.5);
      totalXpEarned += xpEarned;

      impacts.push({
        territoryId: territory.id,
        territoryName: territory.name,
        type: 'FORTIFIED',
        previousOwnerId: runner.id,
        newOwnerId: runner.id,
        strengthDelta: delta,
        newStrength,
        xpEarned,
      });

      return {
        ...territory,
        strength: newStrength,
        tier: newTier,
        lastActivityAt: now,
        history: [
          {
            id: `${runId}_${territory.id}`,
            territoryId: territory.id,
            actorId: runner.id,
            actorName: runner.displayName,
            faction: runner.faction,
            action: 'FORTIFIED' as const,
            timestamp: now,
            note: `Fortified defenses +${delta} HP to ${newStrength}/${territory.maxStrength}.`,
          },
          ...territory.history,
        ].slice(0, 15),
      };
    }

    // Case 3: Owned by rival runner -> Siege Damage or Conquest
    const armorReduction = (territory.tier - 1) * 4;
    const siegeDamage = Math.max(15, effectivePower - armorReduction);
    const remainingStrength = territory.strength - siegeDamage;

    if (remainingStrength <= 0) {
      // Territory conquered!
      const newStrength = Math.min(100, Math.max(45, 40 + Math.abs(remainingStrength)));
      const newTier = tierFromStrengthAndCaptures(newStrength, territory.captureCount + 1);
      const xpEarned = 200 + territory.tier * 25;
      totalXpEarned += xpEarned;

      impacts.push({
        territoryId: territory.id,
        territoryName: territory.name,
        type: 'CONQUERED',
        previousOwnerId: territory.ownerId,
        newOwnerId: runner.id,
        strengthDelta: -territory.strength,
        newStrength,
        xpEarned,
      });

      return {
        ...territory,
        ownerId: runner.id,
        ownerName: runner.displayName,
        ownerFaction: runner.faction,
        strength: newStrength,
        tier: newTier,
        captureCount: territory.captureCount + 1,
        lastActivityAt: now,
        history: [
          {
            id: `${runId}_${territory.id}`,
            territoryId: territory.id,
            actorId: runner.id,
            actorName: runner.displayName,
            faction: runner.faction,
            action: 'CONQUERED' as const,
            timestamp: now,
            note: `Conquered from ${territory.ownerName ?? 'Rival'} with ${Math.round(coverageMeters)}m assault.`,
          },
          ...territory.history,
        ].slice(0, 15),
      };
    }

    // Rival weakened, not yet captured
    const xpEarned = 80;
    totalXpEarned += xpEarned;

    impacts.push({
      territoryId: territory.id,
      territoryName: territory.name,
      type: 'DAMAGED',
      previousOwnerId: territory.ownerId,
      newOwnerId: territory.ownerId,
      strengthDelta: -siegeDamage,
      newStrength: remainingStrength,
      xpEarned,
    });

    return {
      ...territory,
      strength: remainingStrength,
      tier: tierFromStrengthAndCaptures(remainingStrength, territory.captureCount),
      lastActivityAt: now,
      history: [
        {
          id: `${runId}_${territory.id}`,
          territoryId: territory.id,
          actorId: runner.id,
          actorName: runner.displayName,
          faction: runner.faction,
          action: 'DAMAGED' as const,
          timestamp: now,
          note: `Siege strike dealt -${siegeDamage} HP (${remainingStrength} HP left).`,
        },
        ...territory.history,
      ].slice(0, 15),
    };
  });

  return {
    updatedTerritories,
    impacts,
    totalXpEarned,
  };
}

const SECTOR_NAMES = [
  'Emerald Crest',
  'Northgate Loop',
  'Riverfront Commons',
  'Summit Ridge',
  'Foundry Square',
  'Botanical Bowl',
  'Harbor Promenade',
  'Skyline Track',
  'Cedar Grove',
];

const RIVAL_OWNERS: Array<{ id: string; name: string; faction: FactionId; strength: number }> = [
  { id: 'rival_aria', name: 'Aria Vance', faction: 'cobalt', strength: 72 },
  { id: 'rival_kairo', name: 'Kairo Jin', faction: 'crimson', strength: 84 },
  { id: 'rival_sol', name: 'Elena Sol', faction: 'amber', strength: 58 },
];

/**
 * Generates a cohesive 9-hex territory cluster centered around any GPS coordinate
 * so runners anywhere in the world have local sectors to claim, defend, and conquer.
 */
export function generateTerritoryGridAround(
  centerLat: number,
  centerLon: number,
  districtName: string = 'Local Grid',
  now: number = Date.now()
): Territory[] {
  const radiusMeters = 240;
  const latDegPerMeter = 1 / 111320;
  const lonDegPerMeter = 1 / (111320 * Math.cos((centerLat * Math.PI) / 180));

  // Axial-style 9-hex honeycomb offsets around center
  const offsets: Array<[number, number]> = [
    [0, 0],
    [0, 430],
    [372, 215],
    [372, -215],
    [0, -430],
    [-372, -215],
    [-372, 215],
    [744, 0],
    [-744, 0],
  ];

  return offsets.map(([dx, dy], idx) => {
    const lat = Number((centerLat + dy * latDegPerMeter).toFixed(6));
    const lon = Number((centerLon + dx * lonDegPerMeter).toFixed(6));
    const polygon = createHexPolygon(lat, lon, radiusMeters);
    const areaSqKm = computePolygonAreaSqKm(polygon);

    // Center & 3 nearby hexes start neutral; others held by rivals for competition
    const rival = idx === 0 || idx === 1 || idx === 4 || idx === 6 ? null : RIVAL_OWNERS[idx % RIVAL_OWNERS.length];
    const strength = rival ? rival.strength : 0;

    return {
      id: `sec_${idx + 1}`,
      name: SECTOR_NAMES[idx % SECTOR_NAMES.length],
      district: districtName,
      center: { latitude: lat, longitude: lon },
      polygon,
      areaSqKm,
      ownerId: rival ? rival.id : null,
      ownerName: rival ? rival.name : null,
      ownerFaction: rival ? rival.faction : null,
      strength,
      maxStrength: 100,
      tier: rival ? tierFromStrengthAndCaptures(strength, 2) : 1,
      captureCount: rival ? 2 : 0,
      lastActivityAt: now - (idx + 1) * 3600 * 1000,
      minQualifyingMeters: 160,
      history: rival
        ? [
            {
              id: `init_${idx}`,
              territoryId: `sec_${idx + 1}`,
              actorId: rival.id,
              actorName: rival.name,
              faction: rival.faction,
              action: 'CLAIMED',
              timestamp: now - (idx + 2) * 3600 * 1000,
              note: `Established ${rival.faction} perimeter control.`,
            },
          ]
        : [],
    };
  });
}

/**
 * Applies gentle time-based upkeep decay so neglected territories remain contestable.
 */
export function applyTerritoryDecay(territories: Territory[], now: number = Date.now()): Territory[] {
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  return territories.map((t) => {
    if (!t.ownerId || t.strength <= 15) return t;
    const elapsedDays = Math.floor((now - t.lastActivityAt) / ONE_DAY_MS);
    if (elapsedDays <= 0) return t;
    const decayed = Math.max(15, t.strength - elapsedDays * 5);
    return {
      ...t,
      strength: decayed,
      tier: tierFromStrengthAndCaptures(decayed, t.captureCount),
    };
  });
}
