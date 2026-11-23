import React from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export type CardProps = ViewProps & {
  onPress?: () => void;
  bordered?: boolean;
};

export function Card({ style, children, onPress, bordered = true, ...rest }: CardProps) {
  const cardBg = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  const cardStyle = [
    styles.card,
    { backgroundColor: cardBg },
    bordered && { borderColor, borderWidth: 1 },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
        {...rest}>
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Layout.radius.lg,
    padding: Layout.spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
