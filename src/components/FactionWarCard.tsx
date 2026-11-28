import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { FACTIONS } from '@/constants/Factions';
import { FactionId, Territory } from '@/types/domain';

interface FactionWarCardProps {
  territories: Territory[];
}

export function FactionWarCard({ territories }: FactionWarCardProps) {
  const breakdown = useMemo(() => {
    const counts: Record<FactionId, number> = {
      emerald: 0,
      cobalt: 0,
      crimson: 0,
      amber: 0,
    };
    let claimed = 0;
    for (const t of territories) {
      if (t.ownerFaction) {
        counts[t.ownerFaction]++;
        claimed++;
      }
    }
    return { counts, claimed, total: territories.length };
  }, [territories]);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="heading">Faction Turf Control</ThemedText>
        <ThemedText type="caption">
          {breakdown.claimed}/{breakdown.total} Claimed
        </ThemedText>
      </View>

      {/* Segmented Dominance Bar */}
      <View style={styles.bar}>
        {(Object.keys(FACTIONS) as FactionId[]).map((fid) => {
          const count = breakdown.counts[fid];
          if (count === 0) return null;
          return (
            <View
              key={fid}
              style={{
                flex: count,
                height: '100%',
                backgroundColor: FACTIONS[fid].color,
              }}
            />
          );
        })}
        {breakdown.total - breakdown.claimed > 0 ? (
          <View
            style={{
              flex: breakdown.total - breakdown.claimed,
              height: '100%',
              backgroundColor: 'rgba(148, 163, 184, 0.35)',
            }}
          />
        ) : null}
      </View>

      <View style={styles.legend}>
        {(Object.keys(FACTIONS) as FactionId[]).map((fid) => (
          <View key={fid} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: FACTIONS[fid].color }]} />
            <ThemedText type="caption">
              {FACTIONS[fid].name.split(' ')[0]}: {breakdown.counts[fid]}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bar: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
