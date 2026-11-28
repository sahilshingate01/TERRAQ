import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { CompletedRunSummary } from '@/context/GameContext';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { formatDistance, formatDuration, formatPace } from '@/utils/geo';

interface RunResultModalProps {
  summary: CompletedRunSummary | null;
  unit: 'km' | 'mi';
  onClose: () => void;
}

export function RunResultModal({ summary, unit, onClose }: RunResultModalProps) {
  const cardBg = useThemeColor({}, 'card');
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');

  if (!summary) return null;
  const { run, impacts, totalXpEarned, leveledUp, newLevel, newBadges } = summary;
  const { validation } = run;

  const statusVariant =
    validation.status === 'VERIFIED'
      ? 'success'
      : validation.status === 'FLAGGED'
        ? 'warning'
        : 'danger';

  return (
    <Modal visible={!!summary} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle">{run.title}</ThemedText>
              <ThemedText type="caption">Trust Score: {validation.trustScore}/100</ThemedText>
            </View>
            <Badge label={validation.status} variant={statusVariant} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <ThemedText type="caption">{validation.summary}</ThemedText>

            {/* Telemetry Summary */}
            <View style={[styles.statsRow, { backgroundColor: surfaceBg }]}>
              <View style={styles.statBox}>
                <ThemedText type="heading">{formatDistance(run.distanceMeters, unit)}</ThemedText>
                <ThemedText type="caption">Distance</ThemedText>
              </View>
              <View style={styles.statBox}>
                <ThemedText type="heading">{formatDuration(run.durationSec)}</ThemedText>
                <ThemedText type="caption">Duration</ThemedText>
              </View>
              <View style={styles.statBox}>
                <ThemedText type="heading">{formatPace(run.avgPaceSecPerKm, unit)}</ThemedText>
                <ThemedText type="caption">Avg Pace</ThemedText>
              </View>
            </View>

            {/* XP & Level Rewards */}
            <View style={[styles.rewardBanner, { backgroundColor: surfaceBg }]}>
              <Ionicons name="sparkles" size={20} color="#F59E0B" />
              <View style={{ flex: 1 }}>
                <ThemedText type="defaultSemiBold">+{totalXpEarned} XP Earned</ThemedText>
                <ThemedText type="caption">
                  {leveledUp
                    ? `Promoted to Level ${newLevel}!`
                    : newBadges.length > 0
                      ? `Unlocked: ${newBadges.join(', ')}`
                      : `Integrity Digest: ${validation.integrityHash}`}
                </ThemedText>
              </View>
            </View>

            {/* Territory Impacts */}
            <ThemedText type="defaultSemiBold">Territory Conquest Results</ThemedText>
            {impacts.length === 0 ? (
              <ThemedText type="caption">
                {validation.status === 'VERIFIED'
                  ? 'No territory met the minimum coverage threshold on this route.'
                  : 'Territories were protected because this run did not pass verification.'}
              </ThemedText>
            ) : (
              impacts.map((imp) => (
                <View key={imp.territoryId} style={[styles.impactRow, { borderColor }]}>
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
                      Strength {imp.newStrength}/100 ({imp.strengthDelta >= 0 ? `+${imp.strengthDelta}` : imp.strengthDelta} HP) • +{imp.xpEarned} XP
                    </ThemedText>
                  </View>
                </View>
              ))
            )}

            {/* Anti-Cheat Audit Checks */}
            <ThemedText type="defaultSemiBold">Anti-Cheat Validation Audit</ThemedText>
            {validation.checks.map((chk) => (
              <View key={chk.id} style={styles.checkRow}>
                <Ionicons
                  name={chk.passed ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={chk.passed ? '#16A34A' : '#DC2626'}
                />
                <View style={{ flex: 1 }}>
                  <ThemedText type="caption" style={{ fontWeight: '600' }}>
                    {chk.label}
                  </ThemedText>
                  <ThemedText type="caption">{chk.detail}</ThemedText>
                </View>
              </View>
            ))}
          </ScrollView>

          <Button title="Done" variant="primary" onPress={onClose} style={{ marginTop: 12 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    padding: Layout.spacing.md,
  },
  dialog: {
    borderRadius: Layout.radius.xl,
    borderWidth: 1,
    padding: Layout.spacing.lg,
    maxHeight: '85%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Layout.spacing.sm,
  },
  content: {
    gap: Layout.spacing.md,
    paddingVertical: 4,
  },
  statsRow: {
    flexDirection: 'row',
    borderRadius: Layout.radius.lg,
    padding: Layout.spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Layout.spacing.sm + 4,
    borderRadius: Layout.radius.md,
  },
  impactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Layout.spacing.sm,
    borderWidth: 1,
    borderRadius: Layout.radius.md,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
});
