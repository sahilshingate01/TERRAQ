import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { FACTIONS } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { FactionId } from '@/types/domain';

interface FactionSelectorProps {
  value: FactionId;
  onChange: (faction: FactionId) => void;
}

export function FactionSelector({ value, onChange }: FactionSelectorProps) {
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');

  return (
    <View style={styles.grid}>
      {(Object.keys(FACTIONS) as FactionId[]).map((fid) => {
        const info = FACTIONS[fid];
        const selected = value === fid;
        return (
          <Pressable
            key={fid}
            onPress={() => onChange(fid)}
            style={[
              styles.item,
              {
                backgroundColor: selected ? info.lightColor : surfaceBg,
                borderColor: selected ? info.color : borderColor,
                borderWidth: selected ? 2 : 1,
              },
            ]}>
            <View style={[styles.dot, { backgroundColor: info.color }]} />
            <ThemedText type="defaultSemiBold" style={styles.name}>
              {info.name}
            </ThemedText>
            <ThemedText type="caption" numberOfLines={2}>
              {info.motto}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.sm,
  },
  item: {
    flexBasis: '48%',
    flexGrow: 1,
    padding: Layout.spacing.sm + 2,
    borderRadius: Layout.radius.md,
    gap: 4,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  name: {
    fontSize: Layout.fontSize.sm,
  },
});
