import type { GeoPoint } from '@/types/domain';
import { haversineDistanceMeters } from '@/utils/geo';

export interface RunSplit {
  splitIndex: number;
  label: string;
  distanceMeters: number;
  durationSec: number;
  paceSecPerKm: number;
  elevationDelta: number;
}

/**
 * Slices a GPS track into equal distance intervals (default 250m) to compute split paces.
 */
export function computeRunSplits(points: GeoPoint[], intervalMeters: number = 250): RunSplit[] {
  if (points.length < 2) return [];

  const splits: RunSplit[] = [];
  let accumDist = 0;
  let splitStartTime = points[0].timestamp;
  let splitStartAlt = points[0].altitude ?? 0;
  let splitIdx = 1;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    accumDist += haversineDistanceMeters(prev, curr);

    if (accumDist >= intervalMeters || i === points.length - 1) {
      if (accumDist >= 25) {
        const durSec = Math.max(1, (curr.timestamp - splitStartTime) / 1000);
        const paceSecPerKm = durSec / (accumDist / 1000);
        const elevDelta = Math.round((curr.altitude ?? splitStartAlt) - splitStartAlt);

        splits.push({
          splitIndex: splitIdx,
          label: `Split ${splitIdx}`,
          distanceMeters: Math.round(accumDist),
          durationSec: Math.round(durSec),
          paceSecPerKm,
          elevationDelta: elevDelta,
        });

        splitIdx++;
        accumDist = 0;
        splitStartTime = curr.timestamp;
        splitStartAlt = curr.altitude ?? splitStartAlt;
      }
    }
  }

  return splits;
}
