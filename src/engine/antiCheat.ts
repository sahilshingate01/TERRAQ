import type { GeoPoint, ValidationCheck, ValidationResult, ValidationStatus } from '@/types/domain';
import { computePathDistanceMeters, haversineDistanceMeters } from '@/utils/geo';

export interface AntiCheatThresholds {
  minDistanceMeters: number;
  minDurationSec: number;
  maxSustainedSpeedKmh: number;
  maxSpikeSpeedKmh: number;
  maxTeleportJumpSpeedKmh: number;
  maxAllowedAccuracyMeters: number;
}

export const DEFAULT_ANTI_CHEAT_THRESHOLDS: AntiCheatThresholds = {
  minDistanceMeters: 200,
  minDurationSec: 30,
  maxSustainedSpeedKmh: 22,
  maxSpikeSpeedKmh: 28,
  maxTeleportJumpSpeedKmh: 45,
  maxAllowedAccuracyMeters: 65,
};

/**
 * Computes a deterministic integrity digest for a GPS trace without native dependencies
 * so validation works identically in React Native, Web, and Node test environments.
 */
export function computeActivityDigest(userId: string, points: GeoPoint[]): string {
  const payload = `${userId}:${points.length}:${points
    .slice(0, 60)
    .map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}@${p.timestamp}`)
    .join('|')}`;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `trq_${(hash >>> 0).toString(16).padStart(8, '0')}_${points.length}`;
}

/**
 * Validates a recorded GPS run against distance, duration, human running speed,
 * teleportation jumps, mock-location flags, and GPS accuracy thresholds.
 */
export function validateRunActivity(
  userId: string,
  points: GeoPoint[],
  thresholds: AntiCheatThresholds = DEFAULT_ANTI_CHEAT_THRESHOLDS
): ValidationResult {
  const checks: ValidationCheck[] = [];
  let trustScore = 100;

  if (points.length < 3) {
    return {
      status: 'REJECTED',
      trustScore: 0,
      checks: [
        {
          id: 'samples',
          label: 'GPS Sample Density',
          passed: false,
          detail: `Only ${points.length} GPS samples recorded (minimum 3 required).`,
          severity: 'critical',
        },
      ],
      summary: 'Insufficient GPS telemetry to verify activity.',
      integrityHash: computeActivityDigest(userId, points),
    };
  }

  const totalDistance = computePathDistanceMeters(points);
  const durationSec = Math.max(1, (points[points.length - 1].timestamp - points[0].timestamp) / 1000);
  const avgSpeedKmh = (totalDistance / durationSec) * 3.6;

  // 1. Minimum distance check
  const minDistPassed = totalDistance >= thresholds.minDistanceMeters;
  if (!minDistPassed) trustScore -= 45;
  checks.push({
    id: 'min_distance',
    label: 'Qualifying Distance',
    passed: minDistPassed,
    detail: minDistPassed
      ? `${Math.round(totalDistance)}m meets minimum ${thresholds.minDistanceMeters}m threshold.`
      : `${Math.round(totalDistance)}m is below ${thresholds.minDistanceMeters}m qualifying minimum.`,
    severity: minDistPassed ? 'info' : 'critical',
  });

  // 2. Minimum duration check
  const minDurPassed = durationSec >= thresholds.minDurationSec;
  if (!minDurPassed) trustScore -= 25;
  checks.push({
    id: 'min_duration',
    label: 'Activity Duration',
    passed: minDurPassed,
    detail: minDurPassed
      ? `${Math.round(durationSec)}s active run duration verified.`
      : `${Math.round(durationSec)}s is too brief for territory conquest (${thresholds.minDurationSec}s min).`,
    severity: minDurPassed ? 'info' : 'warning',
  });

  // 3. Segment speed, teleportation & timestamp monotonicity
  let maxSegmentSpeedKmh = 0;
  let teleportSegments = 0;
  let nonMonotonicTimestamps = 0;
  let speedSpikeSegments = 0;
  let mockedSamples = 0;
  let poorAccuracySamples = 0;

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.mocked) mockedSamples++;
    if (typeof pt.accuracy === 'number' && pt.accuracy > thresholds.maxAllowedAccuracyMeters) {
      poorAccuracySamples++;
    }
    if (i > 0) {
      const prev = points[i - 1];
      const dtSec = (pt.timestamp - prev.timestamp) / 1000;
      if (dtSec <= 0) {
        nonMonotonicTimestamps++;
        continue;
      }
      const segMeters = haversineDistanceMeters(prev, pt);
      const segSpeedKmh = (segMeters / dtSec) * 3.6;
      if (segSpeedKmh > maxSegmentSpeedKmh) maxSegmentSpeedKmh = segSpeedKmh;
      if (segSpeedKmh > thresholds.maxTeleportJumpSpeedKmh) {
        teleportSegments++;
      } else if (segSpeedKmh > thresholds.maxSpikeSpeedKmh) {
        speedSpikeSegments++;
      }
    }
  }

  // Sustained speed check (vehicle guard)
  const sustainedSpeedOk = avgSpeedKmh <= thresholds.maxSustainedSpeedKmh;
  if (!sustainedSpeedOk) trustScore -= 55;
  checks.push({
    id: 'sustained_speed',
    label: 'Human Running Pace Ceiling',
    passed: sustainedSpeedOk,
    detail: sustainedSpeedOk
      ? `Average speed ${avgSpeedKmh.toFixed(1)} km/h is within human running range.`
      : `Average speed ${avgSpeedKmh.toFixed(1)} km/h exceeds ${thresholds.maxSustainedSpeedKmh} km/h vehicle ceiling.`,
    severity: sustainedSpeedOk ? 'info' : 'critical',
  });

  // Peak spike & teleportation check
  const noTeleport = teleportSegments === 0 && nonMonotonicTimestamps === 0;
  if (!noTeleport) trustScore -= 50;
  else if (speedSpikeSegments > 1) trustScore -= 20;
  checks.push({
    id: 'teleport_guard',
    label: 'Trajectory Continuity & Anti-Teleport',
    passed: noTeleport && speedSpikeSegments <= 1,
    detail: noTeleport
      ? speedSpikeSegments <= 1
        ? `Peak speed ${maxSegmentSpeedKmh.toFixed(1)} km/h with continuous GPS breadcrumbs.`
        : `${speedSpikeSegments} high-velocity spikes detected (peak ${maxSegmentSpeedKmh.toFixed(1)} km/h).`
      : `Detected ${teleportSegments} teleport jumps and ${nonMonotonicTimestamps} timestamp anomalies.`,
    severity: noTeleport ? (speedSpikeSegments <= 1 ? 'info' : 'warning') : 'critical',
  });

  // Mock location check
  const notMocked = mockedSamples === 0;
  if (!notMocked) trustScore -= 60;
  checks.push({
    id: 'mock_guard',
    label: 'Hardware Location Authenticity',
    passed: notMocked,
    detail: notMocked
      ? 'No mock GPS provider flags detected.'
      : `${mockedSamples} location samples flagged as mocked/spoofed.`,
    severity: notMocked ? 'info' : 'critical',
  });

  // GPS accuracy check
  const poorRatio = poorAccuracySamples / points.length;
  const accuracyOk = poorRatio <= 0.35;
  if (!accuracyOk) trustScore -= 15;
  checks.push({
    id: 'gps_accuracy',
    label: 'Signal Precision Quality',
    passed: accuracyOk,
    detail: accuracyOk
      ? `${Math.round((1 - poorRatio) * 100)}% of points within ${thresholds.maxAllowedAccuracyMeters}m horizontal accuracy.`
      : `${Math.round(poorRatio * 100)}% of points had weak GPS accuracy (> ${thresholds.maxAllowedAccuracyMeters}m).`,
    severity: accuracyOk ? 'info' : 'warning',
  });

  trustScore = Math.max(0, Math.min(100, Math.round(trustScore)));

  let status: ValidationStatus = 'VERIFIED';
  if (!notMocked || !sustainedSpeedOk || teleportSegments > 0 || !minDistPassed || trustScore < 50) {
    status = 'REJECTED';
  } else if (trustScore < 80 || !minDurPassed || !accuracyOk || speedSpikeSegments > 1) {
    status = 'FLAGGED';
  }

  const summary =
    status === 'VERIFIED'
      ? `Run verified (${trustScore}% trust). Eligible for territory claims, fortification, and leaderboards.`
      : status === 'FLAGGED'
        ? `Run flagged (${trustScore}% trust). Logged to history with reduced conquest eligibility.`
        : `Run rejected (${trustScore}% trust). Failed anti-cheat validation; territory ownership unchanged.`;

  return {
    status,
    trustScore,
    checks,
    summary,
    integrityHash: computeActivityDigest(userId, points),
  };
}
