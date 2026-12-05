import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import type { SwitchRenderProps } from 'react-aria-components';

interface SwitchDragAreaProps
  extends Pick<SwitchRenderProps, 'state' | 'isDisabled' | 'isReadOnly'> {
  children: ReactNode;
}

interface DragSession {
  cancel: (event?: Event) => void;
  dispose: () => void;
}

/** Adds only the missing Switch drag geometry; RAC still owns press and selection. */
export function SwitchDragArea({
  state,
  isDisabled,
  isReadOnly,
  children,
}: SwitchDragAreaProps) {
  const [progress, setProgress] = useState<number>();
  const selection = useRef(state);
  const session = useRef<DragSession | null>(null);
  const pendingClickCleanup = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    selection.current = state;
    if (isDisabled || isReadOnly) session.current?.cancel();
  }, [state, isDisabled, isReadOnly]);

  useEffect(() => () => {
    const active = session.current;
    session.current = null;
    active?.dispose();
    pendingClickCleanup.current?.();
  }, []);

  function onPointerDown(event: ReactPointerEvent<HTMLSpanElement>) {
    if (isDisabled || isReadOnly || event.button !== 0 || !event.isPrimary) return;
    session.current?.cancel();
    pendingClickCleanup.current?.();
    pendingClickCleanup.current = null;

    const slot = event.currentTarget;
    const track = slot.querySelector<HTMLElement>('.switch__track')!;
    const thumb = slot.querySelector<HTMLElement>('.switch__thumb-shell')!;
    const trackBox = track.getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    const scale = trackBox.width / track.offsetWidth;
    const travel = (track.offsetWidth - track.offsetHeight) * scale;
    if (travel <= 0) return;

    const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    const center = (thumbBox.left + thumbBox.right) / 2;
    const start = direction === 1 ? center - trackBox.left : trackBox.right - center;
    const initialProgress = (start - track.offsetHeight * scale / 2) / travel;
    const { clientX, clientY, pointerId } = event;
    const document = slot.ownerDocument;
    const window = document.defaultView;
    let dragging = false;
    let currentProgress = initialProgress;

    function dispose() {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
      window?.removeEventListener('blur', cancel);
      if (slot.hasPointerCapture(pointerId)) slot.releasePointerCapture(pointerId);
    }

    function finish(commit: boolean) {
      session.current = null;
      dispose();
      if (dragging) {
        // The browser's click following a drag must not toggle RAC a second time.
        // RAC observes this canceled click and ends its existing press itself.
        if (commit) {
          // The click synthesized after pointerup may target the label rather
          // than the thumb. Capture at the label boundary, not only this slot.
          const label = slot.closest('label');
          if (label) {
            const suppress = (event: MouseEvent) => {
              if (event.detail === 0) return; // Keyboard activation is independent.
              event.preventDefault();
              event.stopPropagation();
              cleanup();
            };
            const timeout = window?.setTimeout(() => cleanup(), 0);
            const cleanup = () => {
              label.removeEventListener('click', suppress, true);
              if (timeout !== undefined) window?.clearTimeout(timeout);
              if (pendingClickCleanup.current === cleanup) pendingClickCleanup.current = null;
            };
            label.addEventListener('click', suppress, true);
            pendingClickCleanup.current?.();
            pendingClickCleanup.current = cleanup;
          }
          const next = currentProgress >= 0.5;
          if (next !== selection.current.isSelected) selection.current.setSelected(next);
          slot.closest('label')?.querySelector('input')?.focus({ preventScroll: true });
        }
      }
      // Releasing always returns to RAC's authoritative value, including rejected
      // controlled updates and a reversal of an already running CSS transition.
      setProgress(undefined);
    }

    function cancel(event?: Event) {
      if (event && 'pointerId' in event && event.pointerId !== pointerId) return;
      finish(false);
    }

    function move(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      const deltaX = event.clientX - clientX;
      const deltaY = event.clientY - clientY;
      if (!dragging) {
        // Web gesture slop: preserve clicks and vertical page scrolling.
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 4) return;
        if (Math.abs(deltaY) > Math.abs(deltaX)) {
          finish(false);
          return;
        }
        dragging = true;
        slot.setPointerCapture(pointerId);
      }
      currentProgress = Math.min(1, Math.max(0, initialProgress + direction * deltaX / travel));
      setProgress(currentProgress);
      if (event.cancelable) event.preventDefault();
    }

    function end(event: PointerEvent) {
      if (event.pointerId === pointerId) finish(true);
    }

    session.current = { cancel, dispose };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
    window?.addEventListener('blur', cancel);
  }

  return (
    <span
      className="switch__control-slot"
      aria-hidden="true"
      data-dragging={progress !== undefined || undefined}
      style={progress === undefined ? undefined : { '--_switch-drag-progress': progress } as CSSProperties}
      onPointerDown={onPointerDown}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) session.current?.cancel(event.nativeEvent);
      }}
    >
      {children}
    </span>
  );
}
