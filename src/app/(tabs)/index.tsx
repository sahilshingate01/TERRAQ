import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function HomeScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const primaryColor = useThemeColor({}, 'primary');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const surfaceColor = useThemeColor({}, 'surface');

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1200);
  }, []);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />
          }>
          {/* Header Banner */}
          <View style={styles.headerRow}>
            <View>
              <ThemedText type="heading">TERRAQ Overview</ThemedText>
              <ThemedText type="caption">Real-time terrain & telemetry intelligence</ThemedText>
            </View>
            <Badge label="SYSTEM OPTIMAL" variant="success" />
          </View>

          {/* Featured Metric Hero Card */}
          <Card style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <View style={[styles.heroIconBadge, { backgroundColor: surfaceColor }]}>
                <Ionicons name="pulse" size={24} color={primaryColor} />
              </View>
              <Badge label="Live Stream" variant="accent" />
            </View>
            <ThemedText type="title" style={styles.heroMetric}>
              99.98%
            </ThemedText>
            <ThemedText type="defaultSemiBold">Operational Reliability</ThemedText>
            <ThemedText type="caption" style={styles.heroSubtext}>
              All 24 sensory nodes and edge processors operating within standard thresholds.
            </ThemedText>
          </Card>

          {/* Quick Metrics Grid */}
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Key Indicators
          </ThemedText>
          <View style={styles.grid}>
            <Card style={styles.gridCard}>
              <Ionicons name="hardware-chip-outline" size={20} color={primaryColor} />
              <ThemedText type="heading" style={styles.metricVal}>
                18 / 18
              </ThemedText>
              <ThemedText type="caption">Active Gateways</ThemedText>
              <Badge label="+2 Synced" variant="success" style={styles.gridBadge} />
            </Card>

            <Card style={styles.gridCard}>
              <Ionicons name="cloud-upload-outline" size={20} color="#0284C7" />
              <ThemedText type="heading" style={styles.metricVal}>
                12 ms
              </ThemedText>
              <ThemedText type="caption">Sync Latency</ThemedText>
              <Badge label="Low Jitter" variant="neutral" style={styles.gridBadge} />
            </Card>

            <Card style={styles.gridCard}>
              <Ionicons name="thermometer-outline" size={20} color="#EA580C" />
              <ThemedText type="heading" style={styles.metricVal}>
                24.6 °C
              </ThemedText>
              <ThemedText type="caption">Avg Temperature</ThemedText>
              <Badge label="Nominal" variant="neutral" style={styles.gridBadge} />
            </Card>

            <Card style={styles.gridCard}>
              <Ionicons name="water-outline" size={20} color="#0D9488" />
              <ThemedText type="heading" style={styles.metricVal}>
                62.4 %
              </ThemedText>
              <ThemedText type="caption">Soil Saturation</ThemedText>
              <Badge label="Healthy" variant="success" style={styles.gridBadge} />
            </Card>
          </View>

          {/* Actions */}
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Quick Actions
          </ThemedText>
          <View style={styles.actionRow}>
            <Button
              title="Run Diagnostics"
              variant="primary"
              size="md"
              style={styles.actionBtn}
              icon={<Ionicons name="play" size={16} color="#FFFFFF" />}
              onPress={() => alert('Diagnostics initiated')}
            />
            <Button
              title="Refresh"
              variant="outline"
              size="md"
              style={styles.actionBtn}
              icon={<Ionicons name="refresh" size={16} color={textColor} />}
              onPress={onRefresh}
            />
          </View>

          {/* Activity Stream */}
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Recent Logs
          </ThemedText>
          <Card style={styles.logCard}>
            <View style={styles.logItem}>
              <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
              <View style={styles.logTextContainer}>
                <ThemedText type="defaultSemiBold">Sensor cluster 04 calibrated</ThemedText>
                <ThemedText type="caption">Automated check completed successfully</ThemedText>
              </View>
              <ThemedText type="caption">2m ago</ThemedText>
            </View>

            <View style={styles.divider} />

            <View style={styles.logItem}>
              <Ionicons name="information-circle" size={18} color="#0284C7" />
              <View style={styles.logTextContainer}>
                <ThemedText type="defaultSemiBold">Firmware bundle v1.2 synced</ThemedText>
                <ThemedText type="caption">Deployed to 6 local field controllers</ThemedText>
              </View>
              <ThemedText type="caption">18m ago</ThemedText>
            </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.xs,
  },
  heroCard: {
    padding: Layout.spacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.sm,
  },
  heroIconBadge: {
    width: 44,
    height: 44,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMetric: {
    marginVertical: Layout.spacing.xs,
  },
  heroSubtext: {
    marginTop: Layout.spacing.xs,
  },
  sectionTitle: {
    marginTop: Layout.spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.md,
  },
  gridCard: {
    flex: 1,
    minWidth: '45%',
    padding: Layout.spacing.md,
  },
  metricVal: {
    marginVertical: 4,
  },
  gridBadge: {
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Layout.spacing.md,
  },
  actionBtn: {
    flex: 1,
  },
  logCard: {
    padding: Layout.spacing.md,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    paddingVertical: 6,
  },
  logTextContainer: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
    marginVertical: 8,
  },
});
