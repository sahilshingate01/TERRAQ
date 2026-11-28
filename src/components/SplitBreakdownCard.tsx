import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { formatDistance, formatDuration, formatPace } from '@/utils/geo';
import { RunSplit } from '@/utils/splits';

interface SplitBreakdownCardProps {
  splits: RunSplit[];
  unit: 'km' | 'mi';
}

export function SplitBreakdownCard({ splits, unit }: SplitBreakdownCardProps) {
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');

  if (splits.length === 0) return null;

  return (
    <Card style={styles.card}>
      <ThemedText type="subtitle">Split Telemetry</ThemedText>
      <ThemedText type="caption">250m interval pace and elevation deltas</ThemedText>

      <View style={[styles.tableHeader, { backgroundColor: surfaceColor }]}>
        <ThemedText type="caption" style={[styles.col, styles.colLabel]}>
          Segment
        </ThemedText>
        <ThemedText type="caption" style={styles.col}>
          Dist
        </ThemedText>
        <ThemedText type="caption" style={styles.col}>
          Pace
        </ThemedText>
        <ThemedText type="caption" style={styles.col}>
          Elev
        </ThemedText>
      </View>

      {splits.map((s) => (
        <View key={s.splitIndex} style={[styles.row, { borderBottomColor: borderColor }]}>
          <ThemedText type="caption" style={[styles.col, styles.colLabel, { fontWeight: '600' }]}>
            #{s.splitIndex} ({formatDuration(s.durationSec)})
          </ThemedText>
          <ThemedText type="caption" style={styles.col}>
            {formatDistance(s.distanceMeters, unit)}
          </ThemedText>
          <ThemedText type="caption" style={styles.col}>
            {formatPace(s.paceSecPerKm, unit)}
          </ThemedText>
          <ThemedText type="caption" style={styles.col}>
            {s.elevationDelta >= 0 ? `+${s.elevationDelta}m` : `${s.elevationDelta}m`}
          </ThemedText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: Layout.radius.sm,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  col: {
    flex: 1,
    textAlign: 'right',
  },
  colLabel: {
    flex: 1.4,
    textAlign: 'left',
  },
});
