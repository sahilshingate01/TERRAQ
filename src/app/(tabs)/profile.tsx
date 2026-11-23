import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function ProfileScreen() {
  const [notifications, setNotifications] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const [lowDataMode, setLowDataMode] = useState(false);

  const colorScheme = useColorScheme();
  const primaryColor = useThemeColor({}, 'primary');
  const textColor = useThemeColor({}, 'text');
  const surfaceColor = useThemeColor({}, 'surface');
  const textMuted = useThemeColor({}, 'textSecondary');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* User Account Card */}
          <Card style={styles.profileCard}>
            <View style={styles.avatarRow}>
              <View style={[styles.avatar, { backgroundColor: surfaceColor }]}>
                <Ionicons name="person" size={32} color={primaryColor} />
              </View>
              <View style={styles.profileMeta}>
                <ThemedText type="heading">Field Commander</ThemedText>
                <ThemedText type="caption">ops@terraq.internal</ThemedText>
                <Badge label="ADMIN PRIVILEGES" variant="primary" style={styles.adminBadge} />
              </View>
            </View>
          </Card>

          {/* System & Telemetry Preferences */}
          <ThemedText type="subtitle" style={styles.sectionHeader}>
            Preferences
          </ThemedText>

          <Card style={styles.settingsGroup}>
            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Push Alerts</ThemedText>
                <ThemedText type="caption">Notify on critical telemetry anomalies</ThemedText>
              </View>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Auto-Sync Telemetry</ThemedText>
                <ThemedText type="caption">Background interval poll every 30s</ThemedText>
              </View>
              <Switch
                value={autoSync}
                onValueChange={setAutoSync}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Low-Bandwidth Mode</ThemedText>
                <ThemedText type="caption">Compress raw JSON logs over cellular</ThemedText>
              </View>
              <Switch
                value={lowDataMode}
                onValueChange={setLowDataMode}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>
          </Card>

          {/* Device & Environment */}
          <ThemedText type="subtitle" style={styles.sectionHeader}>
            Environment Info
          </ThemedText>

          <Card style={styles.settingsGroup}>
            <View style={styles.infoRow}>
              <ThemedText type="caption">Current Interface Theme</ThemedText>
              <ThemedText type="defaultSemiBold" style={{ textTransform: 'capitalize' }}>
                {colorScheme}
              </ThemedText>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <ThemedText type="caption">App Version</ThemedText>
              <ThemedText type="code">v1.0.0 (build 1)</ThemedText>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <ThemedText type="caption">Expo Runtime</ThemedText>
              <ThemedText type="code">SDK 58.0</ThemedText>
            </View>
          </Card>

          {/* Action Button */}
          <Button
            title="Disconnect Terminal"
            variant="outline"
            size="md"
            icon={<Ionicons name="log-out-outline" size={16} color={textColor} />}
            onPress={() => Alert.alert('Disconnect', 'Are you sure you want to disconnect from TERRAQ relay?')}
            style={styles.disconnectBtn}
          />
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
  profileCard: {
    padding: Layout.spacing.lg,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: Layout.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
  },
  adminBadge: {
    marginTop: 6,
  },
  sectionHeader: {
    marginTop: Layout.spacing.xs,
  },
  settingsGroup: {
    padding: Layout.spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  settingTextContainer: {
    flex: 1,
    paddingRight: Layout.spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
    marginVertical: 4,
  },
  disconnectBtn: {
    marginTop: Layout.spacing.sm,
  },
});
