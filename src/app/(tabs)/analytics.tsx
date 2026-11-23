import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

const TIMEFRAMES = ['1H', '24H', '7D', '30D', 'ALL'];

export default function AnalyticsScreen() {
  const [selectedTimeframe, setSelectedTimeframe] = useState('24H');

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Timeframe Filter Bar */}
          <View style={styles.timeframeRow}>
            {TIMEFRAMES.map((tf) => {
              const active = selectedTimeframe === tf;
              return (
                <Pressable
                  key={tf}
                  onPress={() => setSelectedTimeframe(tf)}
                  style={[
                    styles.timeframeBtn,
                    {
                      backgroundColor: active ? primaryColor : surfaceColor,
                      borderColor: active ? primaryColor : borderColor,
                    },
                  ]}>
                  <ThemedText
                    type="caption"
                    style={{ color: active ? '#FFFFFF' : textColor, fontWeight: active ? '700' : '500' }}>
                    {tf}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          {/* Primary Telemetry Graph Card */}
          <Card style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <View>
                <ThemedText type="heading">Environmental Flux</ThemedText>
                <ThemedText type="caption">Moisture & Temperature Aggregate</ThemedText>
              </View>
              <Badge label="Aggregated" variant="neutral" />
            </View>

            {/* Simulated Visual Graph Bars */}
            <View style={styles.barsContainer}>
              {[40, 65, 55, 80, 95, 70, 85, 60, 75, 90, 82, 88].map((val, idx) => (
                <View key={idx} style={styles.barCol}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${val}%`,
                        backgroundColor: idx === 4 || idx === 9 ? primaryColor : surfaceColor,
                      },
                    ]}
                  />
                  <ThemedText type="caption" style={styles.barLabel}>
                    {idx * 2}h
                  </ThemedText>
                </View>
              ))}
            </View>

            <View style={styles.chartFooter}>
              <View style={styles.footerLegend}>
                <View style={[styles.legendDot, { backgroundColor: primaryColor }]} />
                <ThemedText type="caption">Peak Saturation</ThemedText>
              </View>
              <View style={styles.footerLegend}>
                <View style={[styles.legendDot, { backgroundColor: surfaceColor }]} />
                <ThemedText type="caption">Nominal Reading</ThemedText>
              </View>
            </View>
          </Card>

          {/* Diagnostic Stats */}
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Sensory Channel Health
          </ThemedText>

          <Card style={styles.statRowCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="sunny-outline" size={20} color="#F59E0B" />
            </View>
            <View style={styles.statDetails}>
              <ThemedText type="defaultSemiBold">Solar Energy Generation</ThemedText>
              <ThemedText type="caption">Photovoltaic array avg. 4.8 kWh / day</ThemedText>
            </View>
            <Badge label="+14%" variant="success" />
          </Card>

          <Card style={styles.statRowCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="speedometer-outline" size={20} color="#0284C7" />
            </View>
            <View style={styles.statDetails}>
              <ThemedText type="defaultSemiBold">Atmospheric Pressure</ThemedText>
              <ThemedText type="caption">1,013.2 hPa • Stable isobar conditions</ThemedText>
            </View>
            <Badge label="1013.2" variant="neutral" />
          </Card>

          <Card style={styles.statRowCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="layers-outline" size={20} color="#10B981" />
            </View>
            <View style={styles.statDetails}>
              <ThemedText type="defaultSemiBold">Strata Density Analysis</ThemedText>
              <ThemedText type="caption">Depth profiles updated across all 6 sectors</ThemedText>
            </View>
            <Badge label="Complete" variant="success" />
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  timeframeRow: {
    flexDirection: 'row',
    gap: Layout.spacing.xs,
  },
  timeframeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  chartCard: {
    padding: Layout.spacing.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.lg,
  },
  barsContainer: {
    height: 160,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
    minHeight: 8,
  },
  barLabel: {
    fontSize: 9,
    marginTop: 4,
  },
  chartFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Layout.spacing.md,
    marginTop: Layout.spacing.sm,
  },
  footerLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    marginTop: Layout.spacing.xs,
  },
  statRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(150, 150, 150, 0.08)',
  },
  statDetails: {
    flex: 1,
  },
});
