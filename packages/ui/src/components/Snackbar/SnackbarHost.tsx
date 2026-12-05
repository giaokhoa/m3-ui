import clsx from 'clsx';
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren, type ReactNode } from 'react';
import { useUI } from '../../provider/UIContext';
import { Snackbar, SnackbarAction, SnackbarDismissAction } from './Snackbar';

export type SnackbarDuration = 'short' | 'long' | 'indefinite';
export type SnackbarOutcome = 'action' | 'dismissed';
/** A Promise with a stable per-request cancellation handle. */
export type SnackbarTask = Promise<SnackbarOutcome> & { readonly id: number; cancel(): void };
export interface SnackbarRequestOptions {
  duration?: SnackbarDuration;
  actionLabel?: string;
  withDismissAction?: boolean;
}
interface QueueEntry extends Required<Pick<SnackbarRequestOptions, 'duration' | 'withDismissAction'>> {
  id: number;
  message: ReactNode;
  actionLabel?: string;
  resolve: (result: SnackbarOutcome) => void;
}

/** Stable, externally observable FIFO controller; no React state lives in callers. */
export class SnackbarHostState {
  private queue: QueueEntry[] = [];
  private listeners = new Set<() => void>();
  private nextId = 0;
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  readonly getSnapshot = () => this.queue[0] ?? null;
  readonly getServerSnapshot = () => null;
  private notify() { for (const listener of this.listeners) listener(); }

  showSnackbar(message: ReactNode, options: SnackbarRequestOptions = {}): SnackbarTask {
    const id = ++this.nextId;
    const task = new Promise<SnackbarOutcome>((resolve) => {
      this.queue.push({
        id, message, resolve,
        duration: options.duration ?? 'short',
        actionLabel: options.actionLabel,
        withDismissAction: options.withDismissAction ?? false,
      });
      if (this.queue.length === 1) this.notify();
    });
    return Object.assign(task, { id, cancel: () => this.cancel(id) });
  }

  /** Cancels any active or pending request; a completed request is a no-op. */
  cancel(id?: number): void {
    if (id === undefined) {
      const active = this.queue.shift();
      if (active) { active.resolve('dismissed'); this.notify(); }
      return;
    }
    const index = this.queue.findIndex((entry) => entry.id === id);
    if (index === -1) return;
    const [entry] = this.queue.splice(index, 1);
    entry.resolve('dismissed');
    if (index === 0) this.notify();
  }

  /** Completes the currently presented request and advances the queue. */
  finish(outcome: SnackbarOutcome) {
    const active = this.queue.shift();
    if (!active) return;
    active.resolve(outcome);
    this.notify();
  }

  clear() {
    const pending = this.queue.splice(0);
    for (const entry of pending) entry.resolve('dismissed');
    if (pending.length) this.notify();
  }
}

const SnackbarHostContext = createContext<SnackbarHostState | null>(null);

export function SnackbarHostProvider({ children }: PropsWithChildren) {
  const controller = useRef<SnackbarHostState | null>(null);
  if (!controller.current) controller.current = new SnackbarHostState();
  useEffect(() => () => controller.current?.clear(), []);
  return (
    <SnackbarHostContext.Provider value={controller.current}>
      {children}
    </SnackbarHostContext.Provider>
  );
}

/** Call in any descendant of SnackbarHostProvider, including nested routes. */
export function useSnackbarHost(): SnackbarHostState {
  const controller = useContext(SnackbarHostContext);
  if (!controller) throw new Error('useSnackbarHost must be used within SnackbarHostProvider');
  return controller;
}

export interface SnackbarHostProps {
  /** An explicit controller is useful when the Scaffold lives outside the provider subtree. */
  state?: SnackbarHostState;
  className?: string;
}

export function SnackbarHost({ state, className }: SnackbarHostProps) {
  const contextState = useContext(SnackbarHostContext);
  const controller = state ?? contextState;
  if (!controller) throw new Error('SnackbarHost requires SnackbarHostProvider or state');
  const active = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getServerSnapshot);
  const { messages } = useUI();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const doc = document;
    const update = () => setHidden(doc.hidden);
    update();
    doc.addEventListener('visibilitychange', update);
    return () => doc.removeEventListener('visibilitychange', update);
  }, []);
  useEffect(() => {
    if (!active || active.duration === 'indefinite' || hovered || focused || hidden) return;
    // Extending the visible period after hover/focus is safer than expiring
    // while a keyboard/screen-reader user is navigating an action.
    const timeout = setTimeout(
      () => controller.finish('dismissed'), active.duration === 'short' ? 4000 : 10000,
    );
    return () => clearTimeout(timeout);
  }, [active, controller, hovered, focused, hidden]);

  return (
    <div className={clsx('snackbar-host', className)} data-testid="snackbar-host"
      onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      {active ? (
        <Snackbar
          key={active.id}
          action={active.actionLabel ? (
            <SnackbarAction onPress={() => controller.finish('action')}>
              {active.actionLabel}
            </SnackbarAction>
          ) : undefined}
          dismissAction={active.withDismissAction ? (
            <SnackbarDismissAction aria-label={messages.snackbar.dismiss} onPress={() => controller.finish('dismissed')}>
              <span aria-hidden="true">×</span>
            </SnackbarDismissAction>
          ) : undefined}
        >
          {active.message}
        </Snackbar>
      ) : null}
    </div>
  );
}
