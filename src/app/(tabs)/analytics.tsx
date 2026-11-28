import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { PaceChart } from '@/components/PaceChart';
import { StatTile } from '@/components/StatTile';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { formatDistance, formatDuration, formatPace } from '@/utils/geo';

const FILTERS = ['ALL', 'VERIFIED', 'CONQUESTS', 'FLAGGED'] as const;

export default function RunningHistoryScreen() {
  const { runs, preferences } = useGame();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (filter === 'VERIFIED') return r.validation.status === 'VERIFIED';
      if (filter === 'FLAGGED') return r.validation.status !== 'VERIFIED';
      if (filter === 'CONQUESTS')
        return r.impacts.some((i) => i.type === 'CLAIMED' || i.type === 'CONQUERED');
      return true;
    });
  }, [filter, runs]);

  const totals = useMemo(() => {
    const verified = runs.filter((r) => r.validation.status === 'VERIFIED');
    const distM = verified.reduce((acc, r) => acc + r.distanceMeters, 0);
    const durS = verified.reduce((acc, r) => acc + r.durationSec, 0);
    const avgPace = distM > 100 ? durS / (distM / 1000) : 0;
    const conquests = verified.reduce(
      (acc, r) =>
        acc + r.impacts.filter((i) => i.type === 'CLAIMED' || i.type === 'CONQUERED').length,
      0
    );
    return { verifiedCount: verified.length, distM, avgPace, conquests };
  }, [runs]);

  const chartData = useMemo(() => {
    const recent = runs.slice(0, 6).reverse();
    if (recent.length === 0) {
      return [
        { label: 'R1', value: 0 },
        { label: 'R2', value: 0 },
        { label: 'R3', value: 0 },
      ];
    }
    return recent.map((r, i) => ({
      label: `R${i + 1}`,
      value: Number((r.distanceMeters / 1000).toFixed(2)),
      highlight: r.validation.status === 'VERIFIED',
    }));
  }, [runs]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Aggregate Telemetry Tiles */}
          <View style={styles.grid}>
            <StatTile
              icon="footsteps"
              iconColor={primaryColor}
              value={formatDistance(totals.distM, preferences.distanceUnit)}
              label="Verified Distance"
              sublabel={`${totals.verifiedCount} verified runs`}
            />
            <StatTile
              icon="speedometer"
              iconColor="#0284C7"
              value={formatPace(totals.avgPace, preferences.distanceUnit)}
              label="Average Pace"
              sublabel={`${totals.conquests} captures`}
            />
          </View>

          {/* Weekly/Recent Distance Chart */}
          <PaceChart
            title="Recent Run Distance"
            subtitle="Verified runs highlighted in teal"
            data={chartData}
            unitLabel="km"
          />

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? primaryColor : surfaceColor,
                      borderColor: active ? primaryColor : borderColor,
                    },
                  ]}>
                  <ThemedText
                    type="caption"
                    style={{ color: active ? '#FFFFFF' : textColor, fontWeight: '600' }}>
                    {f}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          {/* Activity List */}
          <ThemedText type="subtitle">Activity Log</ThemedText>
          {filteredRuns.map((run) => {
            const statusVariant =
              run.validation.status === 'VERIFIED'
                ? 'success'
                : run.validation.status === 'FLAGGED'
                  ? 'warning'
                  : 'danger';
            const impactText =
              run.impacts.length > 0
                ? run.impacts.map((i) => `${i.type} ${i.territoryName}`).join(' • ')
                : 'No territory impact';

            return (
              <Card
                key={run.id}
                onPress={() => router.push({ pathname: '/run/[id]', params: { id: run.id } })}
                style={styles.runCard}>
                <View style={styles.runHeader}>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="defaultSemiBold">{run.title}</ThemedText>
                    <ThemedText type="caption">
                      {new Date(run.startedAt).toLocaleDateString()} • Trust {run.validation.trustScore}%
                    </ThemedText>
                  </View>
                  <Badge label={run.validation.status} variant={statusVariant} />
                </View>

                <View style={[styles.metricsStrip, { backgroundColor: surfaceColor }]}>
                  <View style={styles.metricCell}>
                    <ThemedText type="defaultSemiBold">
                      {formatDistance(run.distanceMeters, preferences.distanceUnit)}
                    </ThemedText>
                    <ThemedText type="caption">Distance</ThemedText>
                  </View>
                  <View style={styles.metricCell}>
                    <ThemedText type="defaultSemiBold">{formatDuration(run.durationSec)}</ThemedText>
                    <ThemedText type="caption">Time</ThemedText>
                  </View>
                  <View style={styles.metricCell}>
                    <ThemedText type="defaultSemiBold">
                      {formatPace(run.avgPaceSecPerKm, preferences.distanceUnit)}
                    </ThemedText>
                    <ThemedText type="caption">Pace</ThemedText>
                  </View>
                </View>

                <View style={styles.impactFooter}>
                  <Ionicons name="flag-outline" size={14} color={primaryColor} />
                  <ThemedText type="caption" style={{ flex: 1 }} numberOfLines={1}>
                    {impactText}
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={16} color={primaryColor} />
                </View>
              </Card>
            );
          })}

          {filteredRuns.length === 0 ? (
            <ThemedText type="caption" style={{ textAlign: 'center', marginTop: 12 }}>
              No activities match this filter yet.
            </ThemedText>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  grid: {
    flexDirection: 'row',
    gap: Layout.spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: Layout.radius.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  runCard: {
    gap: 10,
  },
  runHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  metricsStrip: {
    flexDirection: 'row',
    borderRadius: Layout.radius.md,
    paddingVertical: 8,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  impactFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
