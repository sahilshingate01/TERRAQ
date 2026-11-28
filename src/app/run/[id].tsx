import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { SplitBreakdownCard } from '@/components/SplitBreakdownCard';
import { TerritoryMap } from '@/components/TerritoryMap';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { formatDistance, formatDuration, formatPace } from '@/utils/geo';
import { computeRunSplits } from '@/utils/splits';

export default function RunDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { runs, territories, preferences, currentUser } = useGame();
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');

  const run = runs.find((r) => r.id === id);

  if (!run) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="subtitle">Activity Not Found</ThemedText>
        <ThemedText type="caption">This run record could not be located.</ThemedText>
      </ThemedView>
    );
  }

  const center =
    run.points[Math.floor(run.points.length / 2)] ??
    territories[0]?.center ?? { latitude: 18.5204, longitude: 73.8567 };

  const statusVariant =
    run.validation.status === 'VERIFIED'
      ? 'success'
      : run.validation.status === 'FLAGGED'
        ? 'warning'
        : 'danger';

  return (
    <>
      <Stack.Screen options={{ title: run.title }} />
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <TerritoryMap
            territories={territories}
            center={center}
            runnerLocation={run.points[run.points.length - 1] ?? center}
            routePoints={run.points}
            currentUserId={currentUser?.id}
            height={250}
            interactive={true}
          />

          <Card style={styles.card}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="heading">{run.title}</ThemedText>
                <ThemedText type="caption">
                  {new Date(run.startedAt).toLocaleString()} • {run.points.length} GPS samples
                </ThemedText>
              </View>
              <Badge label={run.validation.status} variant={statusVariant} />
            </View>

            <View style={[styles.metricsGrid, { backgroundColor: surfaceColor }]}>
              <View style={styles.cell}>
                <ThemedText type="heading">
                  {formatDistance(run.distanceMeters, preferences.distanceUnit)}
                </ThemedText>
                <ThemedText type="caption">Distance</ThemedText>
              </View>
              <View style={styles.cell}>
                <ThemedText type="heading">{formatDuration(run.durationSec)}</ThemedText>
                <ThemedText type="caption">Duration</ThemedText>
              </View>
              <View style={styles.cell}>
                <ThemedText type="heading">
                  {formatPace(run.avgPaceSecPerKm, preferences.distanceUnit)}
                </ThemedText>
                <ThemedText type="caption">Avg Pace</ThemedText>
              </View>
              <View style={styles.cell}>
                <ThemedText type="heading">{run.maxSpeedKmh.toFixed(1)}</ThemedText>
                <ThemedText type="caption">Max km/h</ThemedText>
              </View>
            </View>

            <View style={styles.metaRow}>
              <ThemedText type="caption">Elevation Gain: +{run.elevationGainMeters}m</ThemedText>
              <ThemedText type="caption">Est. Burn: {run.calories} kcal</ThemedText>
            </View>
          </Card>

          <SplitBreakdownCard
            splits={computeRunSplits(run.points)}
            unit={preferences.distanceUnit}
          />

          {/* Territory Conquest Impact */}
          <Card style={styles.card}>
            <ThemedText type="subtitle">Territory Impacts</ThemedText>
            {run.impacts.length === 0 ? (
              <ThemedText type="caption">
                No territory ownership changes were triggered by this activity.
              </ThemedText>
            ) : (
              run.impacts.map((imp) => (
                <View key={imp.territoryId} style={[styles.impactItem, { borderColor }]}>
                  <Badge
                    label={imp.type}
                    variant={
                      imp.type === 'CONQUERED'
                        ? 'danger'
                        : imp.type === 'CLAIMED'
                          ? 'primary'
                          : 'success'
                    }
                  />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="defaultSemiBold">{imp.territoryName}</ThemedText>
                    <ThemedText type="caption">
                      New Strength: {imp.newStrength}/100 ({imp.strengthDelta >= 0 ? `+${imp.strengthDelta}` : imp.strengthDelta} HP) • +{imp.xpEarned} XP
                    </ThemedText>
                  </View>
                </View>
              ))
            )}
          </Card>

          {/* Anti-Cheat Validation Audit */}
          <Card style={styles.card}>
            <View style={styles.headerRow}>
              <ThemedText type="subtitle">Anti-Cheat Audit</ThemedText>
              <Badge label={`Trust ${run.validation.trustScore}%`} variant={statusVariant} />
            </View>
            <ThemedText type="caption">{run.validation.summary}</ThemedText>
            <ThemedText type="code">Digest: {run.validation.integrityHash}</ThemedText>

            {run.validation.checks.map((chk) => (
              <View key={chk.id} style={styles.checkRow}>
                <Ionicons
                  name={chk.passed ? 'checkmark-circle' : 'close-circle'}
                  size={18}
                  color={chk.passed ? '#16A34A' : '#DC2626'}
                />
                <View style={{ flex: 1 }}>
                  <ThemedText type="defaultSemiBold" style={{ fontSize: 13 }}>
                    {chk.label}
                  </ThemedText>
                  <ThemedText type="caption">{chk.detail}</ThemedText>
                </View>
              </View>
            ))}
          </Card>
        </ScrollView>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  card: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metricsGrid: {
    flexDirection: 'row',
    borderRadius: Layout.radius.md,
    paddingVertical: 10,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  impactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: Layout.radius.md,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
});
