/**
 * TERRAQ Design Palette & Theme Tokens
 */

const tintColorLight = '#0D9488';
const tintColorDark = '#14B8A6';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    background: '#F8FAFC',
    card: '#FFFFFF',
    surface: '#F1F5F9',
    border: '#E2E8F0',
    tint: tintColorLight,
    icon: '#64748B',
    tabIconDefault: '#94A3B8',
    tabIconSelected: tintColorLight,
    primary: '#0D9488',
    primaryLight: '#CCFBF1',
    success: '#16A34A',
    successLight: '#DCFCE7',
    warning: '#D97706',
    warningLight: '#FEF3C7',
    danger: '#DC2626',
    dangerLight: '#FEE2E2',
    accent: '#0284C7',
    accentLight: '#E0F2FE',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    background: '#0B0F19',
    card: '#111827',
    surface: '#1E293B',
    border: '#1F2937',
    tint: tintColorDark,
    icon: '#94A3B8',
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorDark,
    primary: '#14B8A6',
    primaryLight: '#134E4A',
    success: '#22C55E',
    successLight: '#14532D',
    warning: '#F59E0B',
    warningLight: '#78350F',
    danger: '#EF4444',
    dangerLight: '#7F1D1D',
    accent: '#38BDF8',
    accentLight: '#0C4A6E',
  },
};

export type ColorTheme = typeof Colors.light;
