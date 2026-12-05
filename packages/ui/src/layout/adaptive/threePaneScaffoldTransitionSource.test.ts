import { describe, expect, it, vi } from 'vitest';
import { PaneAdaptedValue } from './threePaneScaffold';
import { MutableThreePaneScaffoldState } from './threePaneScaffoldState';

const primary = {
  primary: PaneAdaptedValue.Expanded,
  secondary: PaneAdaptedValue.Hidden,
  tertiary: PaneAdaptedValue.Hidden,
};
const both = { ...primary, secondary: PaneAdaptedValue.Expanded };

describe('ThreePaneScaffold transition source', () => {
  it('publishes stable immutable snapshots before notifying subscribers', () => {
    const state = new MutableThreePaneScaffoldState(primary);
    const source = state.transition;
    const initial = source.getSnapshot();
    expect(source.getSnapshot()).toBe(initial);
    expect(Object.isFrozen(initial)).toBe(true);
    const detach = source.attach({}, () => 0);
    const seen: unknown[] = [];
    const unsubscribe = state.subscribe(() => seen.push(source.getSnapshot()));

    state.seekTo(0.25, both, true);
    const seeking = source.getSnapshot();
    expect(seeking).not.toBe(initial);
    expect(source.getSnapshot()).toBe(seeking);
    expect(seen.at(-1)).toBe(seeking);
    expect(seeking).toMatchObject({
      currentState: primary,
      targetState: both,
      progressFraction: 0.25,
      isPredictiveBackInProgress: true,
      animationPlayTimeMs: 0,
    });
    expect(initial.targetState).toBe(primary);
    expect(initial.progressFraction).toBe(0);

    state.snapTo(both);
    expect(source.getSnapshot()).toMatchObject({
      currentState: both,
      targetState: both,
      progressFraction: 0,
      isPredictiveBackInProgress: false,
    });
    expect(seeking.progressFraction).toBe(0.25);
    expect(seeking.currentState).toBe(primary);
    unsubscribe();
    detach();
    const count = seen.length;
    state.seekTo(0.5, primary);
    expect(seen).toHaveLength(count);
  });

  it('gives the duration owner the current operation snapshot without changing a published frame', async () => {
    const state = new MutableThreePaneScaffoldState(primary);
    const source = state.transition;
    const published = source.getSnapshot();
    let resolveAnimation!: () => void;
    const finished = new Promise<void>((resolve) => { resolveAnimation = resolve; });
    const operations: unknown[] = [];
    const detach = source.attach({}, (from, to, operation) => {
      operations.push({ from, to, operation, published: source.getSnapshot() });
      return 240;
    });
    const animation = state.animateTo(both, {
      animation: async ({ update }) => {
        update(0.5, 120);
        await finished;
        update(1, 240);
      },
    });
    expect(operations[0]).toMatchObject({
      from: primary,
      to: both,
      operation: { currentState: primary, targetState: both },
      published,
    });
    expect(source.getSnapshot()).toMatchObject({ progressFraction: 0.5, animationPlayTimeMs: 120 });
    expect(published.targetState).toBe(primary);
    resolveAnimation();
    await animation;
    expect(source.getSnapshot()).toMatchObject({ currentState: both, targetState: both, progressFraction: 0 });
    detach();
  });

  it('publishes the retained operation state even when duration setup rejects', async () => {
    const state = new MutableThreePaneScaffoldState(primary);
    const source = state.transition;
    const detach = source.attach({}, () => Number.NaN);
    const seen: unknown[] = [];
    const unsubscribe = state.subscribe(() => seen.push(source.getSnapshot()));
    await expect(state.animateTo(both)).rejects.toThrow(RangeError);
    expect(source.getSnapshot()).toMatchObject({
      currentState: state.currentState,
      targetState: state.targetState,
      progressFraction: state.progressFraction,
      isPredictiveBackInProgress: false,
    });
    expect(seen.at(-1)).toBe(source.getSnapshot());
    unsubscribe();
    detach();
  });

  it('publishes running-clock and duration changes without mutating previous snapshots', async () => {
    let nextFrame = 0;
    const frames = new Map<number, FrameRequestCallback>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    const flush = (time: number) => {
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback(time));
    };
    try {
      const state = new MutableThreePaneScaffoldState(primary);
      const source = state.transition;
      const owner = {};
      let detach = source.attach(owner, () => 400);
      const running = state.animateTo(both);
      flush(0);
      flush(40);
      const previous = source.getSnapshot();
      expect(previous.runningTimeline).toEqual({ durationMs: 400, startFraction: 0, progressMs: 40 });
      expect(Object.isFrozen(previous.runningTimeline)).toBe(true);
      let observed = previous;
      const unsubscribe = state.subscribe(() => { observed = source.getSnapshot(); });
      detach();
      detach = source.attach(owner, () => 800);
      expect(source.getSnapshot().runningTimeline?.durationMs).toBe(800);
      expect(source.getSnapshot().progressFraction).toBe(previous.progressFraction);
      expect(observed).toBe(source.getSnapshot());
      expect(previous.runningTimeline?.durationMs).toBe(400);
      state.snapTo(both);
      await running;
      expect(source.getSnapshot().runningTimeline).toBeUndefined();
      unsubscribe();
      detach();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
