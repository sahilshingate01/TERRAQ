import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { ActiveRunState } from '@/context/GameContext';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { summarizeRunTelemetry, SimulatedRoutePreset } from '@/services/gpsTracker';
import { Territory } from '@/types/domain';
import { formatDistance, formatDuration, formatPace } from '@/utils/geo';

interface RunHudPanelProps {
  activeRun: ActiveRunState;
  targetTerritory: Territory | null;
  unit: 'km' | 'mi';
  onStartLive: () => void;
  onStartSimulated: (preset: SimulatedRoutePreset) => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onCancel: () => void;
}

export function RunHudPanel({
  activeRun,
  targetTerritory,
  unit,
  onStartLive,
  onStartSimulated,
  onPause,
  onResume,
  onFinish,
  onCancel,
}: RunHudPanelProps) {
  const surfaceColor = useThemeColor({}, 'surface');
  const primaryColor = useThemeColor({}, 'primary');
  const telemetry = summarizeRunTelemetry(activeRun.points);

  if (!activeRun.isRecording) {
    return (
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <ThemedText type="heading">Launch Conquest Run</ThemedText>
            <ThemedText type="caption">
              {targetTerritory
                ? `Target Sector: ${targetTerritory.name} (${targetTerritory.ownerName ?? 'Neutral'})`
                : 'Tap any sector on the map or run freely'}
            </ThemedText>
          </View>
          <Badge label="GPS READY" variant="primary" />
        </View>

        <Button
          title="Start Live GPS Run"
          variant="primary"
          icon={<Ionicons name="play" size={16} color="#FFFFFF" />}
          onPress={onStartLive}
        />

        <View style={[styles.simBox, { backgroundColor: surfaceColor }]}>
          <ThemedText type="caption" style={{ fontWeight: '600' }}>
            Indoor / Emulator Route Simulator
          </ThemedText>
          <View style={styles.simRow}>
            <Button
              title="Claim / Raid Loop"
              size="sm"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => onStartSimulated('CONQUEST_LOOP')}
            />
            <Button
              title="Test Anti-Cheat"
              size="sm"
              variant="outline"
              style={{ flex: 1 }}
              onPress={() => onStartSimulated('VEHICLE_CHEAT')}
            />
          </View>
        </View>
      </Card>
    );
  }

  const speedOk = telemetry.currentSpeedKmh <= 22;

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <ThemedText type="heading">
            {activeRun.isSimulated ? 'Simulated GPS Run' : 'Live GPS Tracking'}
          </ThemedText>
          <ThemedText type="caption">
            {targetTerritory ? `Sector: ${targetTerritory.name}` : 'Free Roam'} • {activeRun.points.length} waypoints
          </ThemedText>
        </View>
        <Badge
          label={activeRun.isPaused ? 'PAUSED' : speedOk ? 'VALID PACE' : 'SPEED ALERT'}
          variant={activeRun.isPaused ? 'warning' : speedOk ? 'success' : 'danger'}
        />
      </View>

      <View style={[styles.hudGrid, { backgroundColor: surfaceColor }]}>
        <View style={styles.hudCell}>
          <ThemedText type="heading" style={{ color: primaryColor }}>
            {formatDuration(activeRun.elapsedSec)}
          </ThemedText>
          <ThemedText type="caption">Elapsed</ThemedText>
        </View>
        <View style={styles.hudCell}>
          <ThemedText type="heading">
            {formatDistance(telemetry.distanceMeters, unit)}
          </ThemedText>
          <ThemedText type="caption">Distance</ThemedText>
        </View>
        <View style={styles.hudCell}>
          <ThemedText type="heading">
            {formatPace(telemetry.avgPaceSecPerKm, unit)}
          </ThemedText>
          <ThemedText type="caption">Avg Pace</ThemedText>
        </View>
        <View style={styles.hudCell}>
          <ThemedText type="heading">
            {telemetry.currentSpeedKmh.toFixed(1)}
          </ThemedText>
          <ThemedText type="caption">km/h</ThemedText>
        </View>
      </View>

      <View style={styles.actionRow}>
        {activeRun.isPaused ? (
          <Button
            title="Resume"
            variant="secondary"
            style={{ flex: 1 }}
            icon={<Ionicons name="play" size={16} color={primaryColor} />}
            onPress={onResume}
          />
        ) : (
          <Button
            title="Pause"
            variant="secondary"
            style={{ flex: 1 }}
            icon={<Ionicons name="pause" size={16} color={primaryColor} />}
            onPress={onPause}
          />
        )}
        <Button
          title="Finish & Claim"
          variant="primary"
          style={{ flex: 1.4 }}
          icon={<Ionicons name="flag" size={16} color="#FFFFFF" />}
          onPress={onFinish}
        />
        <Button
          title="Drop"
          variant="outline"
          onPress={onCancel}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Layout.spacing.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  simBox: {
    padding: Layout.spacing.sm,
    borderRadius: Layout.radius.md,
    gap: 8,
  },
  simRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hudGrid: {
    flexDirection: 'row',
    borderRadius: Layout.radius.md,
    paddingVertical: Layout.spacing.sm + 2,
  },
  hudCell: {
    flex: 1,
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
