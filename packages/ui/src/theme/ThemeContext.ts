import { createContext, useContext } from 'react';
import type { ColorScheme, DynamicSchemeVariant, MotionScheme, ThemeMode, ThemeShapes, ThemeTypography } from './types';

export type RippleFocusIndication = 'opacity' | 'inset-ring';

export interface ThemeContextValue {
  mode: ThemeMode;
  sourceColor?: string;
  schemeVariant: DynamicSchemeVariant;
  motionScheme: MotionScheme;
  colorSchemeOverrides?: Partial<ColorScheme>;
  typography: ThemeTypography;
  shapes: ThemeShapes;
  loadExternalFonts: boolean;
  contrastLevel: number;
  rippleFocus: RippleFocusIndication;
  scheme: ColorScheme;
}

// Reading theme state must not load dynamic-color or portal orchestration.
export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
