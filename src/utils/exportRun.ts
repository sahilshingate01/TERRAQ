import type { RunActivity } from '@/types/domain';

/**
 * Serializes a recorded run activity into standard GPX 1.1 XML format.
 */
export function serializeRunToGpx(run: RunActivity): string {
  const escapedTitle = run.title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const trkpts = run.points
    .map((p) => {
      const ele =
        typeof p.altitude === 'number' && Number.isFinite(p.altitude)
          ? `<ele>${p.altitude.toFixed(1)}</ele>`
          : '';
      return `      <trkpt lat="${p.latitude.toFixed(6)}" lon="${p.longitude.toFixed(6)}">${ele}<time>${new Date(p.timestamp).toISOString()}</time></trkpt>`;
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="TERRAQ Run & Conquer">',
    '  <metadata>',
    `    <name>${escapedTitle}</name>`,
    `    <time>${new Date(run.startedAt).toISOString()}</time>`,
    '  </metadata>',
    '  <trk>',
    `    <name>${escapedTitle}</name>`,
    '    <trkseg>',
    trkpts,
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
  ].join('\n');
}
