import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import {
  BRAND_COLORS,
  NEUTRAL_SCALE,
  SEMANTIC_PALETTE,
  SCRIBBLE_IT_BRAND,
} from '@scribble-it/design-tokens';

export type ThemePreferenceMode = 'system' | 'dark' | 'light';

export interface MobileThemePalette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryPressed: string;
  accentCyan: string;
  navy: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

export const DARK_PALETTE: MobileThemePalette = {
  isDark: true,
  background: NEUTRAL_SCALE[950],
  surface: NEUTRAL_SCALE[900],
  surfaceElevated: NEUTRAL_SCALE[800],
  border: NEUTRAL_SCALE[700],
  textPrimary: NEUTRAL_SCALE[50],
  textSecondary: NEUTRAL_SCALE[200],
  textMuted: NEUTRAL_SCALE[400],
  primary: BRAND_COLORS.njureBlue,
  primaryPressed: '#006BE0',
  accentCyan: BRAND_COLORS.accentCyan,
  navy: BRAND_COLORS.deepNavy,
  success: SEMANTIC_PALETTE.success[500],
  warning: SEMANTIC_PALETTE.warning[500],
  danger: SEMANTIC_PALETTE.danger[500],
  info: SEMANTIC_PALETTE.info[500],
};

export const LIGHT_PALETTE: MobileThemePalette = {
  isDark: false,
  background: BRAND_COLORS.surface,
  surface: NEUTRAL_SCALE[0],
  surfaceElevated: NEUTRAL_SCALE[100],
  border: NEUTRAL_SCALE[200],
  textPrimary: BRAND_COLORS.deepNavy,
  textSecondary: NEUTRAL_SCALE[700],
  textMuted: NEUTRAL_SCALE[500],
  primary: BRAND_COLORS.njureBlue,
  primaryPressed: '#0054B8',
  accentCyan: '#0891B2',
  navy: BRAND_COLORS.deepNavy,
  success: SEMANTIC_PALETTE.success[600],
  warning: SEMANTIC_PALETTE.warning[600],
  danger: SEMANTIC_PALETTE.danger[600],
  info: SEMANTIC_PALETTE.info[600],
};

export const ThemePreferenceContext = createContext<ThemePreferenceMode>('system');

export function useMobileTheme(): MobileThemePalette {
  const preference = useContext(ThemePreferenceContext);
  const systemScheme = useColorScheme();
  const effectiveDark =
    preference === 'dark' ? true : preference === 'light' ? false : systemScheme !== 'light';
  return effectiveDark ? DARK_PALETTE : LIGHT_PALETTE;
}

export { SCRIBBLE_IT_BRAND, BRAND_COLORS };
