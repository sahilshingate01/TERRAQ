import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

interface FairPlayModalProps {
  visible: boolean;
  onClose: () => void;
}

const RULES = [
  {
    icon: 'flag-outline' as const,
    title: 'Claiming Neutral Sectors',
    detail: 'Cover at least 160m inside or along a neutral territory hex. Completing a closed running loop grants a +25% capture bonus.',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Fortifying Owned Turf',
    detail: 'Revisit your territories on regular runs to restore Shield HP up to 100 and upgrade Tier from Outpost (T1) to Sovereign Keep (T5).',
  },
  {
    icon: 'flash-outline' as const,
    title: 'Siege & Conquest',
    detail: 'Running through rival sectors inflicts siege damage reduced by their Tier armor. Dropping rival HP to 0 flips ownership to you.',
  },
  {
    icon: 'lock-closed-outline' as const,
    title: 'Anti-Cheat Verification',
    detail: 'Every run is audited for human speed limits (< 22 km/h sustained), GPS continuity (no teleports), hardware mock flags, and signal accuracy.',
  },
];

export function FairPlayModal({ visible, onClose }: FairPlayModalProps) {
  const cardBg = useThemeColor({}, 'card');
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'primary');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: cardBg, borderColor }]}>
          <ThemedText type="subtitle">Conquest & Fair-Play Rules</ThemedText>
          <ThemedText type="caption">
            How verified GPS runs transform into territory control
          </ThemedText>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            {RULES.map((rule) => (
              <View key={rule.title} style={[styles.item, { backgroundColor: surfaceBg }]}>
                <Ionicons name={rule.icon} size={20} color={primaryColor} />
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="defaultSemiBold" style={{ fontSize: 14 }}>
                    {rule.title}
                  </ThemedText>
                  <ThemedText type="caption">{rule.detail}</ThemedText>
                </View>
              </View>
            ))}
          </ScrollView>

          <Button title="Got It" onPress={onClose} />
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
    gap: 10,
    maxHeight: '80%',
  },
  list: {
    gap: 10,
    paddingVertical: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: Layout.radius.md,
  },
});
