import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { Layout } from '@/constants/Layout';

interface StatTileProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  value: string;
  label: string;
  sublabel?: string;
}

export function StatTile({ icon, iconColor, value, label, sublabel }: StatTileProps) {
  return (
    <Card style={styles.tile}>
      <Ionicons name={icon} size={20} color={iconColor} />
      <ThemedText type="heading" style={styles.value}>
        {value}
      </ThemedText>
      <ThemedText type="caption">{label}</ThemedText>
      {sublabel ? (
        <ThemedText type="caption" style={styles.sublabel}>
          {sublabel}
        </ThemedText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: '45%',
    padding: Layout.spacing.md,
    gap: 2,
  },
  value: {
    marginTop: 4,
  },
  sublabel: {
    fontSize: 11,
    opacity: 0.85,
  },
});
