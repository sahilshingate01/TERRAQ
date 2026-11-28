import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { FACTIONS } from '@/constants/Factions';
import { Territory } from '@/types/domain';

interface ConquestFeedProps {
  territories: Territory[];
  limit?: number;
}

export function ConquestFeed({ territories, limit = 5 }: ConquestFeedProps) {
  const events = useMemo(() => {
    const sectorNames = new Map(territories.map((t) => [t.id, t.name]));
    return territories
      .flatMap((t) =>
        t.history.map((h) => ({
          ...h,
          sectorName: sectorNames.get(h.territoryId) ?? h.territoryId,
        }))
      )
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }, [limit, territories]);

  return (
    <Card style={styles.card}>
      <ThemedText type="defaultSemiBold">Local Conquest Feed</ThemedText>
      {events.length === 0 ? (
        <ThemedText type="caption">No sector events recorded yet.</ThemedText>
      ) : (
        events.map((ev) => {
          const faction = FACTIONS[ev.faction];
          return (
            <View key={ev.id} style={styles.row}>
              <View style={[styles.dot, { backgroundColor: faction.color }]} />
              <View style={{ flex: 1 }}>
                <ThemedText type="caption" style={{ fontWeight: '700' }}>
                  {ev.actorName} • {ev.sectorName}
                </ThemedText>
                <ThemedText type="caption">{ev.note}</ThemedText>
              </View>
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
            </View>
          );
        })
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
