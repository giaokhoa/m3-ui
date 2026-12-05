import type { CSSProperties } from 'react';

export type MotionStyle = CSSProperties & Record<`--${string}`, string>;

/** CSS inheritance handles nested scopes; initial re-enables each Material fallback. */
export function getMotionStyle(reduced: boolean): MotionStyle {
  return {
    '--m3-motion-transition': reduced ? 'none' : 'initial',
    '--m3-motion-duration': reduced ? '0ms' : 'initial',
    '--m3-motion-delay': reduced ? '0ms' : 'initial',
    '--m3-motion-animation': reduced ? 'none' : 'initial',
    '--m3-motion-scroll-behavior': reduced ? 'auto' : 'initial',
    '--m3-motion-tooltip-opacity': reduced ? '1' : 'initial',
    '--m3-motion-tooltip-scale': reduced ? '1' : 'initial',
  };
}
