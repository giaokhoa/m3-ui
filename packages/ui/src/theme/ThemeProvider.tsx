import '@m3-ui/tokens/theme.css';
import '@m3-ui/tokens/motion-scheme.css';
import {
  useContext,
  useMemo,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PropsWithChildren,
} from 'react';
import { UNSAFE_PortalProvider, useIsSSR } from 'react-aria';
import { createPortal } from 'react-dom';
import { getBaselineColorScheme } from './baseline';
import { schemeToCssVariables } from './cssVariables';
import { createDynamicColorScheme } from './dynamic';
import { ThemeContext, type RippleFocusIndication } from './ThemeContext';
import type { ColorScheme, DynamicSchemeVariant, MotionScheme, ThemeMode, ThemeShapes, ThemeTypography } from './types';
import { UIProviderPresenceContext, useUI } from '../provider/UIContext';
import { getMotionStyle } from '../provider/motion';
import { usePrefersReducedMotion } from '../internal/motion/usePrefersReducedMotion';

export {
  useTheme,
  type RippleFocusIndication,
  type ThemeContextValue,
} from './ThemeContext';

const defaultFontStylesheet =
  'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap';

export type ThemeStyle = CSSProperties &
  Record<`--${string}`, string | number | undefined>;

export interface ThemeProviderProps
  extends PropsWithChildren<
    Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'style'>
  > {
  mode?: ThemeMode;
  sourceColor?: string;
  /** Optional Material color algorithm used when sourceColor is supplied. */
  schemeVariant?: DynamicSchemeVariant;
  /** Partial or complete semantic role overrides layered over the selected scheme. */
  colorScheme?: Partial<ColorScheme>;
  /** Self-hosted fonts can opt out of automatic Google Fonts loading. */
  loadExternalFonts?: boolean;
  /** Optional custom font stacks for the canonical plain and brand families. */
  typography?: ThemeTypography;
  /** Optional canonical corner scale substitutions inherited by components. */
  shapes?: ThemeShapes;
  /** Material motion curve selected for this theme scope. */
  motionScheme?: MotionScheme;
  contrastLevel?: number;
  /**
   * Stable externally rendered portal target. Pass `null` during SSR and the
   * matching element on the first client render when the host is owned by the
   * application document. The caller is responsible for applying the same
   * theme scope attributes/custom properties to an external container.
   */
  portalContainer?: HTMLDivElement | null;
  /**
   * Global Material ripple focus treatment. `opacity` matches the default
   * AndroidX RippleThemeConfiguration; `inset-ring` maps to
   * RippleDefaults.InsetFocusRingThemeConfiguration.
   */
  rippleFocus?: RippleFocusIndication;
  style?: ThemeStyle;
}

export function ThemeProvider({
  mode,
  sourceColor,
  schemeVariant,
  colorScheme,
  loadExternalFonts,
  typography,
  shapes,
  motionScheme,
  contrastLevel = 0,
  portalContainer: externalPortalContainer,
  rippleFocus = 'opacity',
  children,
  style,
  ...props
}: ThemeProviderProps) {
  const parentTheme = useContext(ThemeContext);
  const resolvedMode = mode ?? parentTheme?.mode ?? 'light';
  const resolvedSourceColor = sourceColor ?? parentTheme?.sourceColor;
  const resolvedVariant = schemeVariant ?? parentTheme?.schemeVariant ?? 'tonalSpot';
  const resolvedMotion = motionScheme ?? parentTheme?.motionScheme ?? 'standard';
  const resolvedFontLoading = loadExternalFonts ?? parentTheme?.loadExternalFonts ?? true;
  const resolvedTypography = useMemo(
    () => ({ ...parentTheme?.typography, ...typography }), [parentTheme?.typography, typography],
  );
  const resolvedShapes = useMemo(
    () => ({ ...parentTheme?.shapes, ...shapes }), [parentTheme?.shapes, shapes],
  );
  const resolvedColorOverrides = useMemo(
    () => ({ ...parentTheme?.colorSchemeOverrides, ...colorScheme }),
    [parentTheme?.colorSchemeOverrides, colorScheme],
  );
  const { locale, direction } = useUI();
  const hasUIProvider = useContext(UIProviderPresenceContext);
  const scopeLocale = hasUIProvider ? locale : undefined;
  const scopeDirection = hasUIProvider ? direction : undefined;
  const reducedMotion = usePrefersReducedMotion();
  // Match the server tree during hydration; React Aria unlocks portals after it.
  const isSSR = useIsSSR();
  const scheme = useMemo(
    () => ({
      ...(resolvedSourceColor
        ? createDynamicColorScheme(resolvedSourceColor, resolvedMode, contrastLevel, resolvedVariant)
        : getBaselineColorScheme(resolvedMode)),
      ...resolvedColorOverrides,
    }),
    [resolvedSourceColor, resolvedMode, contrastLevel, resolvedVariant, resolvedColorOverrides],
  );

  const themeStyle = useMemo<ThemeStyle>(
    () => ({
      ...getMotionStyle(reducedMotion),
      ...(resolvedSourceColor || Object.keys(resolvedColorOverrides).length ? schemeToCssVariables(scheme) : {}),
      ...Object.fromEntries(Object.entries(resolvedTypography).filter(([, value]) => value !== undefined).map(([name, value]) => [`--font-family-${name}`, value])),
      ...Object.fromEntries(Object.entries(resolvedShapes).filter(([, value]) => value !== undefined).map(([name, value]) => [`--m3-shape-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value])),
      ...style,
    }),
    [resolvedSourceColor, resolvedColorOverrides, resolvedTypography, resolvedShapes, scheme, style, reducedMotion],
  );

  const value = useMemo(
    () => ({
      mode: resolvedMode, sourceColor: resolvedSourceColor,
      schemeVariant: resolvedVariant, motionScheme: resolvedMotion,
      colorSchemeOverrides: resolvedColorOverrides, typography: resolvedTypography,
      shapes: resolvedShapes, loadExternalFonts: resolvedFontLoading,
      contrastLevel, rippleFocus, scheme,
    }),
    [resolvedMode, resolvedSourceColor, resolvedVariant, resolvedMotion, resolvedColorOverrides,
      resolvedTypography, resolvedShapes, resolvedFontLoading, contrastLevel, rippleFocus, scheme],
  );
  const [internalPortalContainer, setInternalPortalContainer] =
    useState<HTMLDivElement | null>(null);
  const portalContainer =
    externalPortalContainer === undefined
      ? internalPortalContainer
      : externalPortalContainer;

  return (
    <ThemeContext.Provider value={value}>
      <UNSAFE_PortalProvider getContainer={() => portalContainer}>
        {resolvedFontLoading ? (
          <link href={defaultFontStylesheet} precedence="m3-font" rel="stylesheet" />
        ) : null}
        <div
          lang={scopeLocale}
          dir={scopeDirection}
          {...props}
          data-m3-theme=""
          data-m3-motion-scheme={resolvedMotion}
          data-theme={resolvedMode}
          data-m3-motion={reducedMotion ? 'reduced' : 'full'}
          style={themeStyle}
        >
          {children}
        </div>
        {externalPortalContainer !== undefined || isSSR
          ? null
          : createPortal(
              <div
                ref={setInternalPortalContainer}
                lang={props.lang ?? scopeLocale}
                dir={props.dir ?? scopeDirection}
                data-m3-motion={reducedMotion ? 'reduced' : 'full'}
                data-m3-theme=""
                data-m3-motion-scheme={resolvedMotion}
                data-m3-theme-portal=""
                data-theme={resolvedMode}
                style={themeStyle}
              />,
              document.body,
            )}
      </UNSAFE_PortalProvider>
    </ThemeContext.Provider>
  );
}
