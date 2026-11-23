import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  style,
  icon,
  ...rest
}: ButtonProps) {
  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  const getContainerStyle = () => {
    switch (variant) {
      case 'primary':
        return { backgroundColor: primaryColor };
      case 'secondary':
        return { backgroundColor: surfaceColor };
      case 'outline':
        return { backgroundColor: 'transparent', borderColor, borderWidth: 1 };
      case 'ghost':
        return { backgroundColor: 'transparent' };
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'primary':
        return '#FFFFFF';
      case 'secondary':
      case 'outline':
      case 'ghost':
        return textColor;
    }
  };

  const sizeStyles = {
    sm: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: Layout.radius.md },
    md: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: Layout.radius.lg },
    lg: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: Layout.radius.xl },
  };

  const textSizes = {
    sm: Layout.fontSize.xs,
    md: Layout.fontSize.sm,
    lg: Layout.fontSize.md,
  };

  return (
    <Pressable
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        getContainerStyle(),
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <>
          {icon && <>{icon}</>}
          <Text
            style={[
              styles.text,
              { color: getTextColor(), fontSize: textSizes[size] },
              icon ? { marginLeft: 8 } : null,
            ]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
