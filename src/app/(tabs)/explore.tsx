import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { TerritoryInspectorModal } from '@/components/TerritoryInspectorModal';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FACTIONS, getTierLabel } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Territory } from '@/types/domain';
import { haversineDistanceMeters } from '@/utils/geo';

const FILTERS = ['All', 'Owned', 'Neutral', 'Rival', 'Weakened'] as const;

export default function TerritoriesExplorerScreen() {
  const { territories, currentUser, currentLocation, startRun } = useGame();
  const [selectedFilter, setSelectedFilter] = useState<(typeof FILTERS)[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | null>(null);

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'textMuted');

  const filtered = useMemo(() => {
    return territories
      .map((t) => ({
        territory: t,
        distanceM: Math.round(haversineDistanceMeters(currentLocation, t.center)),
      }))
      .filter(({ territory }) => {
        const matchesQuery =
          territory.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          territory.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (territory.ownerName ?? 'neutral').toLowerCase().includes(searchQuery.toLowerCase());
        if (!matchesQuery) return false;

        if (selectedFilter === 'Owned') return currentUser && territory.ownerId === currentUser.id;
        if (selectedFilter === 'Neutral') return territory.ownerId === null;
        if (selectedFilter === 'Rival')
          return territory.ownerId !== null && (!currentUser || territory.ownerId !== currentUser.id);
        if (selectedFilter === 'Weakened') return territory.ownerId !== null && territory.strength < 60;
        return true;
      })
      .sort((a, b) => a.distanceM - b.distanceM);
  }, [currentLocation, currentUser, searchQuery, selectedFilter, territories]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <View style={styles.searchContainer}>
          <View style={[styles.searchBox, { backgroundColor: surfaceColor, borderColor }]}>
            <Ionicons name="search" size={18} color={placeholderColor} />
            <TextInput
              placeholder="Search sector, district, or owner..."
              placeholderTextColor={placeholderColor}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: textColor }]}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={placeholderColor} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.filterSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}>
            {FILTERS.map((cat) => {
              const isSelected = selectedFilter === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedFilter(cat)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected ? primaryColor : surfaceColor,
                      borderColor: isSelected ? primaryColor : borderColor,
                    },
                  ]}>
                  <ThemedText
                    type="caption"
                    style={{
                      color: isSelected ? '#FFFFFF' : textColor,
                      fontWeight: isSelected ? '700' : '500',
                    }}>
                    {cat}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filtered.map(({ territory, distanceM }) => {
            const faction = territory.ownerFaction ? FACTIONS[territory.ownerFaction] : null;
            const isMine = currentUser && territory.ownerId === currentUser.id;
            return (
              <Card
                key={territory.id}
                onPress={() => setSelectedTerritory(territory)}
                style={styles.itemCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <ThemedText type="defaultSemiBold">{territory.name}</ThemedText>
                    <ThemedText type="caption">
                      {territory.district} • {territory.areaSqKm.toFixed(2)} km² • {distanceM}m away
                    </ThemedText>
                  </View>
                  <Badge
                    label={
                      !territory.ownerId
                        ? 'NEUTRAL'
                        : isMine
                          ? `OWNED • T${territory.tier}`
                          : `RIVAL • T${territory.tier}`
                    }
                    variant={!territory.ownerId ? 'neutral' : isMine ? 'success' : 'danger'}
                  />
                </View>

                <View style={styles.ownerRow}>
                  <ThemedText type="caption">
                    {territory.ownerName
                      ? `${territory.ownerName} (${getTierLabel(territory.tier)})`
                      : `Open to claim • Min ${territory.minQualifyingMeters}m route`}
                  </ThemedText>
                  <ThemedText type="caption" style={{ fontWeight: '700' }}>
                    {territory.ownerId ? `${territory.strength}/${territory.maxStrength} HP` : '0 HP'}
                  </ThemedText>
                </View>

                <ProgressBar
                  progress={territory.ownerId ? territory.strength / territory.maxStrength : 0}
                  color={faction ? faction.color : '#64748B'}
                  height={6}
                />
              </Card>
            );
          })}
          {filtered.length === 0 ? (
            <ThemedText type="caption" style={styles.emptyText}>
              No territories match the current filter.
            </ThemedText>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      <TerritoryInspectorModal
        territory={selectedTerritory}
        currentUserId={currentUser?.id}
        runnerLocation={currentLocation}
        onClose={() => setSelectedTerritory(null)}
        onTargetRun={async (territory) => {
          setSelectedTerritory(null);
          await startRun({ targetTerritoryId: territory.id, simulatedPreset: 'CONQUEST_LOOP' });
          router.navigate('/(tabs)');
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  searchContainer: {
    paddingHorizontal: Layout.spacing.md,
    paddingTop: Layout.spacing.sm,
    paddingBottom: Layout.spacing.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.sm,
    paddingVertical: Layout.spacing.xs + 2,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    gap: Layout.spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: Layout.fontSize.sm,
    padding: 0,
  },
  filterSection: {
    paddingVertical: Layout.spacing.xs,
  },
  filterScroll: {
    paddingHorizontal: Layout.spacing.md,
    gap: Layout.spacing.xs,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Layout.radius.full,
    borderWidth: 1,
  },
  listContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.sm,
  },
  itemCard: {
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: 8,
  },
  ownerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 24,
  },
});
