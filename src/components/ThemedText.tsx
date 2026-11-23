import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?:
    | 'default'
    | 'title'
    | 'defaultSemiBold'
    | 'subtitle'
    | 'heading'
    | 'caption'
    | 'code'
    | 'link';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const tintColor = useThemeColor({ light: lightColor, dark: darkColor }, 'tint');
  const textSecondary = useThemeColor({ light: lightColor, dark: darkColor }, 'textSecondary');

  return (
    <Text
      style={[
        { color },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'defaultSemiBold' && styles.defaultSemiBold,
        type === 'subtitle' && styles.subtitle,
        type === 'heading' && styles.heading,
        type === 'caption' && [{ color: textSecondary }, styles.caption],
        type === 'code' && styles.code,
        type === 'link' && [{ color: tintColor }, styles.link],
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: Layout.fontSize.display,
    fontWeight: '700',
    lineHeight: 38,
  },
  subtitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    lineHeight: 28,
  },
  heading: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
    lineHeight: 26,
  },
  caption: {
    fontSize: Layout.fontSize.xs,
    lineHeight: 18,
  },
  code: {
    fontFamily: 'Courier',
    fontSize: Layout.fontSize.sm,
    lineHeight: 20,
  },
  link: {
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    textDecorationLine: 'underline',
  },
});
