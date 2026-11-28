import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CreateChallengeModal } from '@/components/CreateChallengeModal';
import { FactionWarCard } from '@/components/FactionWarCard';
import { ProgressBar } from '@/components/ProgressBar';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FACTIONS } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import {
  buildLeaderboard,
  LeaderboardMetric,
  LeaderboardScope,
} from '@/engine/leaderboard';
import { useThemeColor } from '@/hooks/useThemeColor';

const SCOPES: Array<{ id: LeaderboardScope; label: string }> = [
  { id: 'NEARBY', label: 'Nearby (5km)' },
  { id: 'DISTRICT', label: 'District' },
  { id: 'GLOBAL', label: 'Global' },
];

const METRICS: Array<{ id: LeaderboardMetric; label: string }> = [
  { id: 'TERRITORIES', label: 'Sectors' },
  { id: 'AREA', label: 'Area' },
  { id: 'DISTANCE', label: 'Distance' },
  { id: 'SCORE', label: 'Score' },
];

export default function CompeteScreen() {
  const {
    currentUser,
    territories,
    runs,
    competitions,
    joinCompetition,
    leaveCompetition,
    createCompetition,
  } = useGame();

  const [tab, setTab] = useState<'LEADERBOARD' | 'EVENTS'>('LEADERBOARD');
  const [scope, setScope] = useState<LeaderboardScope>('NEARBY');
  const [metric, setMetric] = useState<LeaderboardMetric>('TERRITORIES');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');

  const leaderboard = useMemo(() => {
    if (!currentUser) return [];
    return buildLeaderboard(currentUser, territories, runs, scope, metric);
  }, [currentUser, metric, runs, scope, territories]);

  const formatMetricValue = (entry: (typeof leaderboard)[number]) => {
    switch (metric) {
      case 'TERRITORIES':
        return `${entry.territoriesOwned} sectors`;
      case 'AREA':
        return `${entry.areaControlledSqKm.toFixed(2)} km²`;
      case 'DISTANCE':
        return `${entry.verifiedDistanceKm.toFixed(1)} km`;
      case 'SCORE':
        return `${entry.conquestScore} pts`;
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        {/* Top Segment */}
        <View style={styles.segmentWrap}>
          <View style={[styles.segmentBar, { backgroundColor: surfaceColor, borderColor }]}>
            {(['LEADERBOARD', 'EVENTS'] as const).map((t) => {
              const active = tab === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTab(t)}
                  style={[styles.segmentBtn, active && { backgroundColor: primaryColor }]}>
                  <ThemedText
                    type="defaultSemiBold"
                    style={{ color: active ? '#FFFFFF' : textColor, fontSize: 13 }}>
                    {t === 'LEADERBOARD' ? 'Location Leaderboards' : 'Community Events'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <FactionWarCard territories={territories} />
          {tab === 'LEADERBOARD' ? (
            <>
              {/* Scope Filter */}
              <View style={styles.pillRow}>
                {SCOPES.map((s) => {
                  const active = scope === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setScope(s.id)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: active ? primaryColor : surfaceColor,
                          borderColor: active ? primaryColor : borderColor,
                        },
                      ]}>
                      <ThemedText
                        type="caption"
                        style={{ color: active ? '#FFFFFF' : textColor, fontWeight: '600' }}>
                        {s.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {/* Metric Selector */}
              <View style={styles.pillRow}>
                {METRICS.map((m) => {
                  const active = metric === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setMetric(m.id)}
                      style={[
                        styles.metricChip,
                        {
                          backgroundColor: active ? surfaceColor : 'transparent',
                          borderColor: active ? primaryColor : borderColor,
                        },
                      ]}>
                      <ThemedText
                        type="caption"
                        style={{ color: active ? primaryColor : textColor, fontWeight: '600' }}>
                        {m.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {/* Leaderboard Entries */}
              {leaderboard.map((entry) => {
                const faction = FACTIONS[entry.faction];
                return (
                  <Card
                    key={entry.userId}
                    style={[
                      styles.leaderCard,
                      entry.isCurrentUser && { borderColor: primaryColor, borderWidth: 1.5 },
                    ]}>
                    <View style={[styles.rankCircle, { backgroundColor: surfaceColor }]}>
                      <ThemedText type="defaultSemiBold">#{entry.rank}</ThemedText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <ThemedText type="defaultSemiBold">{entry.displayName}</ThemedText>
                        {entry.isCurrentUser ? <Badge label="YOU" variant="primary" /> : null}
                      </View>
                      <ThemedText type="caption">
                        {faction.name} • {entry.distanceFromUserKm === 0 ? 'Your GPS' : `${entry.distanceFromUserKm} km away`}
                      </ThemedText>
                    </View>
                    <View style={styles.metricRight}>
                      <ThemedText type="defaultSemiBold" style={{ color: faction.color }}>
                        {formatMetricValue(entry)}
                      </ThemedText>
                      <ThemedText type="caption">{entry.conquestScore} XP</ThemedText>
                    </View>
                  </Card>
                );
              })}
            </>
          ) : (
            <>
              <Button
                title="Create Community Challenge"
                variant="secondary"
                icon={<Ionicons name="add-circle-outline" size={16} color={primaryColor} />}
                onPress={() => setShowCreateModal(true)}
              />
              {competitions.map((comp) => {
                const myEntry = currentUser
                  ? comp.participants.find((p) => p.userId === currentUser.id)
                  : undefined;
                const progress = myEntry ? myEntry.progress / comp.targetValue : 0;
                const daysLeft = Math.max(
                  1,
                  Math.ceil((comp.endsAt - Date.now()) / (24 * 3600 * 1000))
                );
                const sorted = [...comp.participants].sort((a, b) => b.progress - a.progress);

                return (
                  <Card key={comp.id} style={styles.compCard}>
                    <View style={styles.compHeader}>
                      <View style={{ flex: 1 }}>
                        <ThemedText type="heading">{comp.title}</ThemedText>
                        <ThemedText type="caption">
                          {comp.district} • {daysLeft}d left • Reward: +{comp.rewardXp} XP
                        </ThemedText>
                      </View>
                      <Badge label={comp.category} variant="accent" />
                    </View>

                    <ThemedText type="caption">{comp.description}</ThemedText>

                    {myEntry ? (
                      <View style={styles.progressWrap}>
                        <View style={styles.progressHeader}>
                          <ThemedText type="caption" style={{ fontWeight: '600' }}>
                            Your Progress: {myEntry.progress} / {comp.targetValue} {comp.unit}
                          </ThemedText>
                          <ThemedText type="caption" style={{ color: primaryColor, fontWeight: '700' }}>
                            {Math.min(100, Math.round(progress * 100))}%
                          </ThemedText>
                        </View>
                        <ProgressBar progress={progress} height={8} />
                      </View>
                    ) : null}

                    {/* Top Participants */}
                    <View style={[styles.rosterBox, { backgroundColor: surfaceColor }]}>
                      <ThemedText type="caption" style={{ fontWeight: '700' }}>
                        Top Contenders ({sorted.length})
                      </ThemedText>
                      {sorted.slice(0, 3).map((p, idx) => (
                        <View key={p.userId} style={styles.rosterRow}>
                          <ThemedText type="caption">
                            {idx + 1}. {p.displayName}
                          </ThemedText>
                          <ThemedText type="caption" style={{ fontWeight: '700' }}>
                            {p.progress} {comp.unit}
                          </ThemedText>
                        </View>
                      ))}
                    </View>

                    {myEntry ? (
                      <Button
                        title="Leave Competition"
                        size="sm"
                        variant="outline"
                        onPress={() => leaveCompetition(comp.id)}
                      />
                    ) : (
                      <Button
                        title={`Join Challenge (${comp.rewardBadge})`}
                        size="sm"
                        variant="primary"
                        icon={<Ionicons name="trophy-outline" size={15} color="#FFFFFF" />}
                        onPress={() => joinCompetition(comp.id)}
                      />
                    )}
                  </Card>
                );
              })}
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      <CreateChallengeModal
        visible={showCreateModal}
        district={currentUser?.homeDistrict ?? 'Local Grid'}
        onClose={() => setShowCreateModal(false)}
        onCreate={(input) => createCompetition(input)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  segmentWrap: {
    paddingHorizontal: Layout.spacing.md,
    paddingTop: Layout.spacing.sm,
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: Layout.radius.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
  },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.sm + 2,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Layout.radius.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  leaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricRight: {
    alignItems: 'flex-end',
  },
  compCard: {
    gap: 10,
  },
  compHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  progressWrap: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rosterBox: {
    padding: Layout.spacing.sm + 2,
    borderRadius: Layout.radius.md,
    gap: 4,
  },
  rosterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
