import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FactionSelector } from '@/components/FactionSelector';
import { ProgressBar } from '@/components/ProgressBar';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { computeRankFromXp, FACTIONS } from '@/constants/Factions';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { formatDistance } from '@/utils/geo';

export default function RunnerProfileScreen() {
  const {
    currentUser,
    territories,
    preferences,
    updateRunnerProfile,
    updatePreferences,
    logoutRunner,
    resetDemoWorld,
  } = useGame();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser?.displayName ?? '');
  const [editDistrict, setEditDistrict] = useState(currentUser?.homeDistrict ?? 'Local Grid');

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');

  if (!currentUser) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="subtitle">No Active Runner Session</ThemedText>
        <Button
          title="Register or Sign In"
          onPress={() => router.push('/auth')}
          style={{ marginTop: 12 }}
        />
      </ThemedView>
    );
  }

  const faction = FACTIONS[currentUser.faction];
  const rank = computeRankFromXp(currentUser.xp);
  const heldTerritories = territories.filter((t) => t.ownerId === currentUser.id).length;
  const xpProgress = Math.min(1, currentUser.xp / rank.nextXp);

  const handleSaveProfile = async () => {
    await updateRunnerProfile({
      displayName: editName.trim() || currentUser.displayName,
      homeDistrict: editDistrict.trim() || currentUser.homeDistrict,
    });
    setEditing(false);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Runner Dossier Header */}
          <Card style={styles.profileCard}>
            <View style={styles.avatarRow}>
              <View style={[styles.avatar, { backgroundColor: faction.lightColor, borderColor: faction.color }]}>
                <Ionicons name="person" size={30} color={faction.color} />
              </View>
              <View style={styles.profileMeta}>
                <ThemedText type="heading">{currentUser.displayName}</ThemedText>
                <ThemedText type="caption">
                  @{currentUser.username} • {currentUser.homeDistrict}
                </ThemedText>
                <View style={styles.badgeRow}>
                  <Badge label={`Lv.${rank.level} ${rank.rankTitle}`} variant="primary" />
                  <Badge label={faction.name} variant="accent" />
                </View>
              </View>
              <Pressable
                onPress={() => {
                  setEditName(currentUser.displayName);
                  setEditDistrict(currentUser.homeDistrict);
                  setEditing((v) => !v);
                }}>
                <Ionicons name={editing ? 'close' : 'create-outline'} size={22} color={primaryColor} />
              </Pressable>
            </View>

            {/* XP Progress */}
            <View style={styles.xpWrap}>
              <View style={styles.xpHeader}>
                <ThemedText type="caption">Experience Progress</ThemedText>
                <ThemedText type="caption" style={{ fontWeight: '700' }}>
                  {currentUser.xp} / {rank.nextXp} XP
                </ThemedText>
              </View>
              <ProgressBar progress={xpProgress} color={faction.color} height={8} />
            </View>

            {/* Career Stats */}
            <View style={[styles.statsBar, { backgroundColor: surfaceColor }]}>
              <View style={styles.statCell}>
                <ThemedText type="heading">{heldTerritories}</ThemedText>
                <ThemedText type="caption">Sectors</ThemedText>
              </View>
              <View style={styles.statCell}>
                <ThemedText type="heading">{currentUser.conquestsWon}</ThemedText>
                <ThemedText type="caption">Conquests</ThemedText>
              </View>
              <View style={styles.statCell}>
                <ThemedText type="heading">{currentUser.verifiedRuns}</ThemedText>
                <ThemedText type="caption">Verified</ThemedText>
              </View>
              <View style={styles.statCell}>
                <ThemedText type="heading">
                  {formatDistance(currentUser.totalDistanceMeters, preferences.distanceUnit)}
                </ThemedText>
                <ThemedText type="caption">Distance</ThemedText>
              </View>
            </View>
          </Card>

          {/* Profile Editor */}
          {editing ? (
            <Card style={styles.editCard}>
              <ThemedText type="defaultSemiBold">Edit Runner Profile</ThemedText>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                placeholder="Display Name"
                style={[styles.input, { backgroundColor: surfaceColor, borderColor, color: textColor }]}
              />
              <TextInput
                value={editDistrict}
                onChangeText={setEditDistrict}
                placeholder="Home District"
                style={[styles.input, { backgroundColor: surfaceColor, borderColor, color: textColor }]}
              />
              <FactionSelector
                value={currentUser.faction}
                onChange={(f) => updateRunnerProfile({ faction: f })}
              />
              <Button title="Save Profile" onPress={handleSaveProfile} />
            </Card>
          ) : null}

          {/* Badges */}
          <ThemedText type="subtitle">Unlocked Badges</ThemedText>
          <Card style={styles.badgesCard}>
            <View style={styles.badgesWrap}>
              {currentUser.badges.map((badge) => (
                <Badge key={badge} label={badge} variant="success" />
              ))}
            </View>
          </Card>

          {/* GPS & Platform Settings */}
          <ThemedText type="subtitle">Tracker & Map Preferences</ThemedText>
          <Card style={styles.settingsGroup}>
            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Distance Units ({preferences.distanceUnit.toUpperCase()})</ThemedText>
                <ThemedText type="caption">Switch between kilometers and miles</ThemedText>
              </View>
              <Switch
                value={preferences.distanceUnit === 'mi'}
                onValueChange={(v) => updatePreferences({ distanceUnit: v ? 'mi' : 'km' })}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">High-Accuracy GPS</ThemedText>
                <ThemedText type="caption">BestForNavigation satellite polling</ThemedText>
              </View>
              <Switch
                value={preferences.highAccuracyGps}
                onValueChange={(v) => updatePreferences({ highAccuracyGps: v })}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Tactical Grid Overlay</ThemedText>
                <ThemedText type="caption">Render coordinate grid lines over map</ThemedText>
              </View>
              <Switch
                value={preferences.showGridOverlay}
                onValueChange={(v) => updatePreferences({ showGridOverlay: v })}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingItem}>
              <View style={styles.settingTextContainer}>
                <ThemedText type="defaultSemiBold">Haptic Conquest Alerts</ThemedText>
                <ThemedText type="caption">Vibrate on territory claim or run finish</ThemedText>
              </View>
              <Switch
                value={preferences.hapticFeedback}
                onValueChange={(v) => updatePreferences({ hapticFeedback: v })}
                trackColor={{ false: '#767577', true: primaryColor }}
              />
            </View>
          </Card>

          <View style={styles.accountActions}>
            <Button
              title="Switch / Register Account"
              variant="secondary"
              onPress={() => router.push('/auth')}
            />
            <Button
              title="Reset Territory Grid Demo"
              variant="outline"
              onPress={() =>
                Alert.alert(
                  'Reset Grid',
                  'Restore default seeded territories, runs, and demo profile?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Reset', style: 'destructive', onPress: () => resetDemoWorld() },
                  ]
                )
              }
            />
            <Button
              title="Sign Out"
              variant="outline"
              icon={<Ionicons name="log-out-outline" size={16} color={textColor} />}
              onPress={async () => {
                await logoutRunner();
                router.replace('/auth');
              }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  profileCard: {
    gap: Layout.spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 4,
  },
  xpWrap: {
    gap: 6,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsBar: {
    flexDirection: 'row',
    borderRadius: Layout.radius.md,
    paddingVertical: 10,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  editCard: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Layout.fontSize.sm,
  },
  badgesCard: {
    padding: Layout.spacing.md,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  divider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
    marginVertical: 4,
  },
  accountActions: {
    gap: 10,
    marginBottom: 12,
  },
});
