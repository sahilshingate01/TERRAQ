import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { FACTIONS, getTierLabel } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Territory } from '@/types/domain';
import { haversineDistanceMeters } from '@/utils/geo';

interface TerritoryInspectorModalProps {
  territory: Territory | null;
  currentUserId?: string | null;
  runnerLocation: { latitude: number; longitude: number };
  onClose: () => void;
  onTargetRun: (territory: Territory) => void;
}

export function TerritoryInspectorModal({
  territory,
  currentUserId,
  runnerLocation,
  onClose,
  onTargetRun,
}: TerritoryInspectorModalProps) {
  const cardBg = useThemeColor({}, 'card');
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');

  if (!territory) return null;

  const faction = territory.ownerFaction ? FACTIONS[territory.ownerFaction] : null;
  const isMine = currentUserId && territory.ownerId === currentUserId;
  const distanceMeters = Math.round(haversineDistanceMeters(runnerLocation, territory.center));

  const actionLabel = !territory.ownerId
    ? 'Run to Claim Sector'
    : isMine
      ? 'Run to Fortify Sector'
      : 'Launch Siege Run';

  return (
    <Modal visible={!!territory} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <ThemedText type="subtitle">{territory.name}</ThemedText>
                <Badge
                  label={
                    !territory.ownerId
                      ? 'NEUTRAL'
                      : isMine
                        ? 'CONTROLLED'
                        : 'RIVAL TURF'
                  }
                  variant={!territory.ownerId ? 'neutral' : isMine ? 'success' : 'danger'}
                />
              </View>
              <ThemedText type="caption">
                {territory.district} • {territory.areaSqKm.toFixed(2)} km² • {distanceMeters}m away
              </ThemedText>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={textColor} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Owner & Fortification Bar */}
            <View style={[styles.infoBox, { backgroundColor: surfaceBg }]}>
              <View style={styles.ownerRow}>
                <View style={styles.ownerLeft}>
                  <Ionicons
                    name={territory.ownerId ? 'shield-checkmark' : 'flag-outline'}
                    size={20}
                    color={faction ? faction.color : '#64748B'}
                  />
                  <View>
                    <ThemedText type="defaultSemiBold">
                      {territory.ownerName ?? 'Unclaimed Territory'}
                    </ThemedText>
                    <ThemedText type="caption">
                      {faction
                        ? `${faction.name} • Tier ${territory.tier} ${getTierLabel(territory.tier)}`
                        : `Requires >= ${territory.minQualifyingMeters}m qualifying GPS route`}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText type="heading">
                  {territory.ownerId ? `${territory.strength}/${territory.maxStrength}` : '0 HP'}
                </ThemedText>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, territory.strength)}%`,
                      backgroundColor: faction ? faction.color : '#64748B',
                    },
                  ]}
                />
              </View>
            </View>

            {/* Conquest Rules Breakdown */}
            <View style={styles.rulesRow}>
              <View style={[styles.rulePill, { backgroundColor: surfaceBg }]}>
                <ThemedText type="caption">Min Route</ThemedText>
                <ThemedText type="defaultSemiBold">{territory.minQualifyingMeters} m</ThemedText>
              </View>
              <View style={[styles.rulePill, { backgroundColor: surfaceBg }]}>
                <ThemedText type="caption">Captures</ThemedText>
                <ThemedText type="defaultSemiBold">{territory.captureCount}</ThemedText>
              </View>
              <View style={[styles.rulePill, { backgroundColor: surfaceBg }]}>
                <ThemedText type="caption">Armor</ThemedText>
                <ThemedText type="defaultSemiBold">+{(territory.tier - 1) * 4}</ThemedText>
              </View>
            </View>

            {/* Recent Territory Activity */}
            <ThemedText type="defaultSemiBold" style={styles.sectionLabel}>
              Territory Ledger
            </ThemedText>
            {territory.history.length === 0 ? (
              <ThemedText type="caption">
                No verified captures yet. Be the first runner to claim this sector!
              </ThemedText>
            ) : (
              territory.history.slice(0, 4).map((ev) => (
                <View key={ev.id} style={[styles.eventRow, { borderBottomColor: borderColor }]}>
                  <Badge
                    label={ev.action}
                    variant={
                      ev.action === 'CONQUERED'
                        ? 'danger'
                        : ev.action === 'CLAIMED'
                          ? 'primary'
                          : 'success'
                    }
                  />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="caption" style={{ fontWeight: '600', color: textColor }}>
                      {ev.actorName}
                    </ThemedText>
                    <ThemedText type="caption">{ev.note}</ThemedText>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              title={actionLabel}
              variant="primary"
              icon={<Ionicons name="navigate" size={16} color="#FFFFFF" />}
              onPress={() => onTargetRun(territory)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Layout.radius.xl,
    borderTopRightRadius: Layout.radius.xl,
    borderTopWidth: 1,
    padding: Layout.spacing.lg,
    maxHeight: '78%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: Layout.spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    gap: Layout.spacing.md,
    paddingBottom: Layout.spacing.md,
  },
  infoBox: {
    padding: Layout.spacing.md,
    borderRadius: Layout.radius.lg,
    gap: 10,
  },
  ownerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ownerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  rulesRow: {
    flexDirection: 'row',
    gap: Layout.spacing.sm,
  },
  rulePill: {
    flex: 1,
    padding: Layout.spacing.sm,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
  },
  sectionLabel: {
    marginTop: 4,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  footer: {
    paddingTop: Layout.spacing.sm,
  },
});
