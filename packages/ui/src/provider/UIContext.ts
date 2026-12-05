import { createContext, useContext } from 'react';
import { useLocale } from 'react-aria';
import { defaultMessages, type UIMessages } from './messages';

export type MotionPolicy = 'auto' | 'reduced' | 'full';
export type UIDirection = 'ltr' | 'rtl';

/** Lightweight preferences: importing this module does not load theme colors or portals. */
export interface UIContextValue {
  messages: UIMessages;
  motion: MotionPolicy;
}

export const UIContext = createContext<UIContextValue>({ messages: defaultMessages, motion: 'auto' });

/** Internal scope marker; fallback preferences do not claim ownership of native DOM direction. */
export const UIProviderPresenceContext = createContext(false);

export interface UIPreferences extends UIContextValue {
  readonly locale: string;
  readonly direction: UIDirection;
}

/** Reads the nearest React Aria locale and the inherited library preferences. */
export function useUI(): UIPreferences {
  const context = useContext(UIContext);
  const { locale, direction } = useLocale();
  return { ...context, locale, direction };
}
