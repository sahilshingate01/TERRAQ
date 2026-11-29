import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConquestFeed } from '@/components/ConquestFeed';
import { FairPlayModal } from '@/components/FairPlayModal';
import { RunHudPanel } from '@/components/RunHudPanel';
import { RunResultModal } from '@/components/RunResultModal';
import { TerritoryInspectorModal } from '@/components/TerritoryInspectorModal';
import { TerritoryMap } from '@/components/TerritoryMap';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FACTIONS } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Territory } from '@/types/domain';
import { formatDistance } from '@/utils/geo';

export default function ConquerMapScreen() {
  const {
    isHydrated,
    currentUser,
    territories,
    currentLocation,
    preferences,
    activeRun,
    lastCompletedRun,
    clearLastCompletedRun,
    refreshGpsLocation,
    regenerateGridAtLocation,
    startRun,
    pauseRun,
    resumeRun,
    cancelRun,
    finishRun,
  } = useGame();

  const [inspectedTerritory, setInspectedTerritory] = useState<Territory | null>(null);
  const [targetTerritoryId, setTargetTerritoryId] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');

  const ownedCount = useMemo(
    () => territories.filter((t) => currentUser && t.ownerId === currentUser.id).length,
    [currentUser, territories]
  );
  const totalControlledArea = useMemo(
    () =>
      territories
        .filter((t) => currentUser && t.ownerId === currentUser.id)
        .reduce((acc, t) => acc + t.areaSqKm, 0),
    [currentUser, territories]
  );
  const neutralCount = useMemo(
    () => territories.filter((t) => !t.ownerId).length,
    [territories]
  );

  const targetTerritory = useMemo(
    () => territories.find((t) => t.id === (activeRun.targetTerritoryId ?? targetTerritoryId)) ?? null,
    [activeRun.targetTerritoryId, targetTerritoryId, territories]
  );

  if (!isHydrated) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="defaultSemiBold">Initializing TERRAQ Territory Grid...</ThemedText>
      </ThemedView>
    );
  }

  if (!currentUser) {
    return (
      <ThemedView style={styles.center}>
        <Ionicons name="flag" size={44} color={primaryColor} />
        <ThemedText type="subtitle" style={{ marginTop: 12 }}>
          Sign In to Conquer Territories
        </ThemedText>
        <ThemedText type="caption" style={{ textAlign: 'center', maxWidth: 280, marginVertical: 8 }}>
          Create a runner profile or sign in as Demo Runner to claim sectors and compete locally.
        </ThemedText>
        <Button title="Open Runner Sign-In" onPress={() => router.push('/auth')} />
      </ThemedView>
    );
  }

  const faction = FACTIONS[currentUser.faction];

  const handleSyncRealGps = async () => {
    const coords = await refreshGpsLocation();
    if (!coords) {
      Alert.alert(
        'GPS Unavailable',
        'Location permission is disabled or GPS fix is unavailable. You can still use the Route Simulator!'
      );
      return;
    }
    Alert.alert(
      'GPS Fix Acquired',
      `Center territory grid at (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})?`,
      [
        { text: 'Keep Current Grid', style: 'cancel' },
        {
          text: 'Generate Local Sectors',
          onPress: () => regenerateGridAtLocation(coords.latitude, coords.longitude),
        },
      ]
    );
  };

  const handleStartLive = async () => {
    const res = await startRun({ targetTerritoryId });
    if (!res.ok && res.error) {
      Alert.alert('GPS Run Tracker', res.error);
    }
  };

  const handleStartSimulated = async (preset: 'CONQUEST_LOOP' | 'FORTIFY_PATROL' | 'VEHICLE_CHEAT') => {
    const fallbackTarget = targetTerritoryId ?? territories.find((t) => t.ownerId !== currentUser.id)?.id ?? territories[0]?.id;
    setTargetTerritoryId(fallbackTarget ?? null);
    await startRun({ targetTerritoryId: fallbackTarget, simulatedPreset: preset });
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Runner Status Strip */}
          <Card style={styles.runnerStrip}>
            <View style={styles.runnerRow}>
              <View style={[styles.factionDot, { backgroundColor: faction.color }]} />
              <View style={{ flex: 1 }}>
                <ThemedText type="defaultSemiBold">
                  {currentUser.displayName} • Lv.{currentUser.level} {currentUser.rankTitle}
                </ThemedText>
                <ThemedText type="caption">
                  {faction.name} • {currentUser.xp} XP • {formatDistance(currentUser.totalDistanceMeters, preferences.distanceUnit)}
                </ThemedText>
              </View>
              <Pressable onPress={handleSyncRealGps} style={[styles.gpsPill, { backgroundColor: surfaceColor }]}>
                <Ionicons name="navigate-circle" size={16} color={primaryColor} />
                <ThemedText type="caption" style={{ fontWeight: '700', color: primaryColor }}>
                  GPS Sync
                </ThemedText>
              </Pressable>
            </View>
          </Card>

          {/* Interactive Territory Map */}
          <TerritoryMap
            territories={territories}
            center={currentLocation}
            runnerLocation={currentLocation}
            routePoints={activeRun.points}
            selectedTerritoryId={inspectedTerritory?.id}
            targetTerritoryId={targetTerritory?.id}
            currentUserId={currentUser.id}
            showGridOverlay={preferences.showGridOverlay}
            height={380}
            onSelectTerritory={(t) => setInspectedTerritory(t)}
            onRecenter={() => {
              refreshGpsLocation().catch(() => undefined);
            }}
          />

          {/* Quick Territory Control Stats */}
          <View style={styles.summaryRow}>
            <Card style={styles.summaryPill}>
              <ThemedText type="heading" style={{ color: faction.color }}>
                {ownedCount}
              </ThemedText>
              <ThemedText type="caption">Held Sectors</ThemedText>
            </Card>
            <Card style={styles.summaryPill}>
              <ThemedText type="heading">{totalControlledArea.toFixed(2)}</ThemedText>
              <ThemedText type="caption">Area (km²)</ThemedText>
            </Card>
            <Card style={styles.summaryPill}>
              <ThemedText type="heading">{neutralCount}</ThemedText>
              <ThemedText type="caption">Open Turf</ThemedText>
            </Card>
          </View>

          {/* Live GPS Run HUD / Launcher */}
          <RunHudPanel
            activeRun={activeRun}
            targetTerritory={targetTerritory}
            unit={preferences.distanceUnit}
            onStartLive={handleStartLive}
            onStartSimulated={handleStartSimulated}
            onPause={pauseRun}
            onResume={resumeRun}
            onCancel={cancelRun}
            onFinish={async () => {
              await finishRun();
            }}
          />

          {/* Faction Legend & Fair-Play Trigger */}
          <Card style={styles.legendCard}>
            <View style={styles.legendHeader}>
              <ThemedText type="defaultSemiBold">Tap any hex on the map to inspect or target</ThemedText>
              <Pressable onPress={() => setShowRulesModal(true)}>
                <Badge label="Conquest Rules" variant="accent" />
              </Pressable>
            </View>
            <View style={styles.legendRow}>
              {(Object.keys(FACTIONS) as Array<keyof typeof FACTIONS>).map((fid) => (
                <View key={fid} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: FACTIONS[fid].color }]} />
                  <ThemedText type="caption">{FACTIONS[fid].name.split(' ')[0]}</ThemedText>
                </View>
              ))}
            </View>
          </Card>

          <ConquestFeed territories={territories} limit={4} />
        </ScrollView>
      </SafeAreaView>

      <FairPlayModal visible={showRulesModal} onClose={() => setShowRulesModal(false)} />

      <TerritoryInspectorModal
        territory={inspectedTerritory}
        currentUserId={currentUser.id}
        runnerLocation={currentLocation}
        onClose={() => setInspectedTerritory(null)}
        onTargetRun={(territory) => {
          setTargetTerritoryId(territory.id);
          setInspectedTerritory(null);
        }}
      />

      <RunResultModal
        summary={lastCompletedRun}
        unit={preferences.distanceUnit}
        onClose={clearLastCompletedRun}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Layout.spacing.lg,
  },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  runnerStrip: {
    padding: Layout.spacing.sm + 4,
  },
  runnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  factionDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  gpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Layout.radius.full,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Layout.spacing.sm,
  },
  summaryPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Layout.spacing.sm + 2,
  },
  legendCard: {
    gap: 8,
  },
  legendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
});
