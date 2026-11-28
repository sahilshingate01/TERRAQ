import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FactionSelector } from '@/components/FactionSelector';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useGame } from '@/context/GameContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import { FactionId } from '@/types/domain';

export default function AuthScreen() {
  const { registerRunner, loginRunner, loginAsDemo } = useGame();
  const [mode, setMode] = useState<'login' | 'register'>('register');

  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [homeDistrict, setHomeDistrict] = useState('Local Grid');
  const [faction, setFaction] = useState<FactionId>('emerald');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textMuted');

  const handleSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerRunner({
          username,
          displayName,
          email,
          password,
          faction,
          homeDistrict,
        });
        if (!res.ok) {
          setError(res.error ?? 'Registration failed.');
          return;
        }
      } else {
        const res = await loginRunner(identifier, password);
        if (!res.ok) {
          setError(res.error ?? 'Sign-in failed.');
          return;
        }
      }
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    await loginAsDemo();
    router.replace('/(tabs)');
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.hero}>
              <View style={[styles.logoBox, { backgroundColor: surfaceBg }]}>
                <Ionicons name="flag" size={30} color={primaryColor} />
              </View>
              <ThemedText type="title">TERRAQ</ThemedText>
              <ThemedText type="caption" style={styles.subtitle}>
                Run & Conquer • GPS Territory Conquest Platform
              </ThemedText>
            </View>

            {/* Mode Switcher */}
            <View style={[styles.switcher, { backgroundColor: surfaceBg, borderColor }]}>
              {(['register', 'login'] as const).map((m) => {
                const active = mode === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setMode(m);
                      setError(null);
                    }}
                    style={[
                      styles.switchTab,
                      active && { backgroundColor: primaryColor },
                    ]}>
                    <ThemedText
                      type="defaultSemiBold"
                      style={{ color: active ? '#FFFFFF' : textColor, fontSize: 14 }}>
                      {m === 'register' ? 'Create Runner' : 'Sign In'}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <Card style={styles.formCard}>
              {mode === 'register' ? (
                <>
                  <View style={styles.field}>
                    <ThemedText type="caption">Runner Handle</ThemedText>
                    <TextInput
                      value={username}
                      onChangeText={setUsername}
                      placeholder="e.g. apex_runner"
                      placeholderTextColor={mutedColor}
                      autoCapitalize="none"
                      style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                    />
                  </View>

                  <View style={styles.field}>
                    <ThemedText type="caption">Display Name</ThemedText>
                    <TextInput
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder="e.g. Maya Lin"
                      placeholderTextColor={mutedColor}
                      style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                    />
                  </View>

                  <View style={styles.field}>
                    <ThemedText type="caption">Email</ThemedText>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="maya@example.com"
                      placeholderTextColor={mutedColor}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                    />
                  </View>

                  <View style={styles.field}>
                    <ThemedText type="caption">Home Sector / City</ThemedText>
                    <TextInput
                      value={homeDistrict}
                      onChangeText={setHomeDistrict}
                      placeholder="Local Grid"
                      placeholderTextColor={mutedColor}
                      style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                    />
                  </View>

                  <View style={styles.field}>
                    <ThemedText type="caption">Choose Your Faction</ThemedText>
                    <FactionSelector value={faction} onChange={setFaction} />
                  </View>
                </>
              ) : (
                <View style={styles.field}>
                  <ThemedText type="caption">Username or Email</ThemedText>
                  <TextInput
                    value={identifier}
                    onChangeText={setIdentifier}
                    placeholder="strider_one or alex@terraq.run"
                    placeholderTextColor={mutedColor}
                    autoCapitalize="none"
                    style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                  />
                </View>
              )}

              <View style={styles.field}>
                <ThemedText type="caption">Password (min 6 chars)</ThemedText>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={mutedColor}
                  secureTextEntry
                  style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
                />
              </View>

              {error ? (
                <ThemedText type="caption" style={styles.errorText}>
                  {error}
                </ThemedText>
              ) : null}

              <Button
                title={mode === 'register' ? 'Register & Enter Grid' : 'Sign In'}
                loading={busy}
                onPress={handleSubmit}
              />

              <Button
                title="Continue as Demo Runner (Alex Mercer)"
                variant="outline"
                onPress={handleDemo}
              />
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.md,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: Layout.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: Layout.radius.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Layout.radius.md,
    alignItems: 'center',
  },
  formCard: {
    gap: Layout.spacing.md,
    padding: Layout.spacing.lg,
  },
  field: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Layout.fontSize.sm,
  },
  errorText: {
    color: '#DC2626',
    fontWeight: '600',
  },
});
