import '@m3-ui/tokens/theme.css';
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
import type { ThemeMode } from './types';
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
  mode = 'light',
  sourceColor,
  contrastLevel = 0,
  portalContainer: externalPortalContainer,
  rippleFocus = 'opacity',
  children,
  style,
  ...props
}: ThemeProviderProps) {
  const { locale, direction } = useUI();
  const hasUIProvider = useContext(UIProviderPresenceContext);
  const scopeLocale = hasUIProvider ? locale : undefined;
  const scopeDirection = hasUIProvider ? direction : undefined;
  const reducedMotion = usePrefersReducedMotion();
  // Match the server tree during hydration; React Aria unlocks portals after it.
  const isSSR = useIsSSR();
  const scheme = useMemo(
    () =>
      sourceColor
        ? createDynamicColorScheme(sourceColor, mode, contrastLevel)
        : getBaselineColorScheme(mode),
    [sourceColor, mode, contrastLevel],
  );

  const themeStyle = useMemo<ThemeStyle>(
    () => ({
      ...getMotionStyle(reducedMotion),
      ...(sourceColor ? schemeToCssVariables(scheme) : {}),
      ...style,
    }),
    [sourceColor, scheme, style, reducedMotion],
  );

  const value = useMemo(
    () => ({ mode, sourceColor, contrastLevel, rippleFocus, scheme }),
    [mode, sourceColor, contrastLevel, rippleFocus, scheme],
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
        <link
          href={defaultFontStylesheet}
          precedence="m3-font"
          rel="stylesheet"
        />
        <div
          lang={scopeLocale}
          dir={scopeDirection}
          {...props}
          data-m3-theme=""
          data-theme={mode}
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
                data-m3-theme-portal=""
                data-theme={mode}
                style={themeStyle}
              />,
              document.body,
            )}
      </UNSAFE_PortalProvider>
    </ThemeContext.Provider>
  );
}
