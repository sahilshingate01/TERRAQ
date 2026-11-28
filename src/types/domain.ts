/**
 * Core domain models for Run & Conquer (TERRAQ)
 */

export type FactionId = 'emerald' | 'cobalt' | 'crimson' | 'amber';

export interface FactionInfo {
  id: FactionId;
  name: string;
  color: string;
  lightColor: string;
  motto: string;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  altitude?: number | null;
  accuracy?: number | null;
  speed?: number | null;
  mocked?: boolean;
}

export type ValidationStatus = 'VERIFIED' | 'FLAGGED' | 'REJECTED';

export interface ValidationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface ValidationResult {
  status: ValidationStatus;
  trustScore: number; // 0 - 100
  checks: ValidationCheck[];
  summary: string;
  integrityHash: string;
}

export type TerritoryImpactType = 'CLAIMED' | 'CONQUERED' | 'FORTIFIED' | 'DAMAGED';

export interface TerritoryImpact {
  territoryId: string;
  territoryName: string;
  type: TerritoryImpactType;
  previousOwnerId: string | null;
  newOwnerId: string | null;
  strengthDelta: number;
  newStrength: number;
  xpEarned: number;
}

export interface RunActivity {
  id: string;
  userId: string;
  title: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  distanceMeters: number;
  avgPaceSecPerKm: number;
  maxSpeedKmh: number;
  elevationGainMeters: number;
  calories: number;
  points: GeoPoint[];
  validation: ValidationResult;
  impacts: TerritoryImpact[];
  isSimulated?: boolean;
}

export interface TerritoryCaptureEvent {
  id: string;
  territoryId: string;
  actorId: string;
  actorName: string;
  faction: FactionId;
  action: TerritoryImpactType;
  timestamp: number;
  note: string;
}

export interface Territory {
  id: string;
  name: string;
  district: string;
  center: { latitude: number; longitude: number };
  polygon: Array<{ latitude: number; longitude: number }>;
  areaSqKm: number;
  ownerId: string | null;
  ownerName: string | null;
  ownerFaction: FactionId | null;
  strength: number; // 0 - 100
  maxStrength: number;
  tier: 1 | 2 | 3 | 4 | 5;
  captureCount: number;
  lastActivityAt: number;
  minQualifyingMeters: number;
  history: TerritoryCaptureEvent[];
}

export interface RunnerProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
  faction: FactionId;
  homeDistrict: string;
  homeLocation: { latitude: number; longitude: number };
  xp: number;
  level: number;
  rankTitle: string;
  totalDistanceMeters: number;
  totalRuns: number;
  verifiedRuns: number;
  conquestsWon: number;
  territoriesFortified: number;
  badges: string[];
  joinedAt: number;
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  district: string;
  category: 'DISTANCE' | 'CONQUEST' | 'EXPLORATION' | 'STREAK';
  targetValue: number;
  unit: string;
  rewardXp: number;
  rewardBadge: string;
  startsAt: number;
  endsAt: number;
  participants: Array<{
    userId: string;
    displayName: string;
    faction: FactionId;
    progress: number;
  }>;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  username: string;
  faction: FactionId;
  district: string;
  distanceFromUserKm: number;
  territoriesOwned: number;
  areaControlledSqKm: number;
  verifiedDistanceKm: number;
  conquestScore: number;
  isCurrentUser?: boolean;
}

export interface AppPreferences {
  distanceUnit: 'km' | 'mi';
  hapticFeedback: boolean;
  autoFortifyNearby: boolean;
  highAccuracyGps: boolean;
  showGridOverlay: boolean;
}
