import { useContext, useMemo, type PropsWithChildren } from 'react';
import { I18nProvider, useLocale } from 'react-aria';
import { usePrefersReducedMotion } from '../internal/motion/usePrefersReducedMotion';
import { UIContext, UIProviderPresenceContext, useUI, type MotionPolicy } from './UIContext';
import { mergeMessages, type UIMessageOverrides } from './messages';
import { getMotionStyle } from './motion';

export interface UIProviderProps extends PropsWithChildren {
  /** Inherits the nearest React Aria locale when omitted. Pass the request locale for SSR. */
  locale?: string;
  /** Partial groups merge with the nearest provider; English is the root fallback. */
  messages?: UIMessageOverrides;
  /** Omitted nested values inherit; the root default is auto. */
  motion?: MotionPolicy;
}

function UIScope({ children }: PropsWithChildren) {
  const { locale, direction } = useUI();
  const reduced = usePrefersReducedMotion();
  return (
    <div
      lang={locale}
      dir={direction}
      data-m3-ui=""
      data-m3-motion={reduced ? 'reduced' : 'full'}
      style={{ display: 'contents', ...getMotionStyle(reduced) }}
    >
      {children}
    </div>
  );
}

/** Application-level locale, library messages and web motion preferences. */
export function UIProvider({ locale, messages, motion, children }: UIProviderProps) {
  const parent = useContext(UIContext);
  const inheritedLocale = useLocale().locale;
  const value = useMemo(
    () => ({
      messages: messages ? mergeMessages(parent.messages, messages) : parent.messages,
      motion: motion ?? parent.motion,
    }),
    [messages, motion, parent],
  );

  return (
    <I18nProvider locale={locale ?? inheritedLocale}>
      <UIContext.Provider value={value}>
        <UIProviderPresenceContext.Provider value>
          <UIScope>{children}</UIScope>
        </UIProviderPresenceContext.Provider>
      </UIContext.Provider>
    </I18nProvider>
  );
}
