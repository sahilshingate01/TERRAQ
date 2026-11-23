import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function NotFoundScreen() {
  const primaryColor = useThemeColor({}, 'primary');

  return (
    <>
      <Stack.Screen options={{ title: 'Route Not Found' }} />
      <ThemedView style={styles.container}>
        <Ionicons name="alert-circle-outline" size={64} color={primaryColor} />
        <ThemedText type="title" style={styles.title}>
          Screen Not Found
        </ThemedText>
        <ThemedText type="caption" style={styles.description}>
          The requested view or screen path does not exist in the TERRAQ navigation hierarchy.
        </ThemedText>

        <Link href="/" style={[styles.link, { borderColor: primaryColor }]}>
          <ThemedText type="link" style={{ color: primaryColor, fontWeight: '600' }}>
            Return to Dashboard
          </ThemedText>
        </Link>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Layout.spacing.lg,
    gap: Layout.spacing.sm,
  },
  title: {
    marginTop: Layout.spacing.sm,
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: Layout.spacing.md,
  },
  link: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Layout.radius.lg,
    borderWidth: 1,
    marginTop: Layout.spacing.sm,
  },
});
