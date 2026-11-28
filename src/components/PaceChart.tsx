import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export interface ChartPoint {
  label: string;
  value: number;
  highlight?: boolean;
}

interface PaceChartProps {
  title: string;
  subtitle: string;
  data: ChartPoint[];
  unitLabel: string;
}

export function PaceChart({ title, subtitle, data, unitLabel }: PaceChartProps) {
  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <ThemedText type="heading">{title}</ThemedText>
          <ThemedText type="caption">{subtitle}</ThemedText>
        </View>
        <ThemedText type="caption" style={{ fontWeight: '700' }}>
          Peak: {maxVal.toFixed(1)} {unitLabel}
        </ThemedText>
      </View>

      <View style={styles.barsRow}>
        {data.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.value / maxVal) * 100));
          return (
            <View key={`${item.label}_${idx}`} style={styles.barCol}>
              <ThemedText type="caption" style={styles.barValue}>
                {item.value > 0 ? item.value.toFixed(1) : ''}
              </ThemedText>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${pct}%`,
                      backgroundColor: item.highlight ? primaryColor : surfaceColor,
                      borderColor: primaryColor,
                      borderWidth: item.highlight ? 0 : 1,
                    },
                  ]}
                />
              </View>
              <ThemedText type="caption" style={styles.barLabel}>
                {item.label}
              </ThemedText>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  barsRow: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 10,
    marginBottom: 2,
  },
  barTrack: {
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 10,
    marginTop: 4,
  },
});
