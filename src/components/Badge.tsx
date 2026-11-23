import React from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';

import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'neutral';

export type BadgeProps = ViewProps & {
  label: string;
  variant?: BadgeVariant;
};

export function Badge({ label, variant = 'primary', style, ...rest }: BadgeProps) {
  const primary = useThemeColor({}, 'primary');
  const primaryLight = useThemeColor({}, 'primaryLight');
  const success = useThemeColor({}, 'success');
  const successLight = useThemeColor({}, 'successLight');
  const warning = useThemeColor({}, 'warning');
  const warningLight = useThemeColor({}, 'warningLight');
  const danger = useThemeColor({}, 'danger');
  const dangerLight = useThemeColor({}, 'dangerLight');
  const accent = useThemeColor({}, 'accent');
  const accentLight = useThemeColor({}, 'accentLight');
  const surface = useThemeColor({}, 'surface');
  const textMuted = useThemeColor({}, 'textSecondary');

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return { bg: primaryLight, text: primary };
      case 'success':
        return { bg: successLight, text: success };
      case 'warning':
        return { bg: warningLight, text: warning };
      case 'danger':
        return { bg: dangerLight, text: danger };
      case 'accent':
        return { bg: accentLight, text: accent };
      case 'neutral':
      default:
        return { bg: surface, text: textMuted };
    }
  };

  const { bg, text } = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]} {...rest}>
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Layout.radius.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: Layout.fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
