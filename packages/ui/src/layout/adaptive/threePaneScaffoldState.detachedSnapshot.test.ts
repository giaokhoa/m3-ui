import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaneAdaptedValue, type ThreePaneScaffoldValue } from './threePaneScaffold';
import {
  MutableThreePaneScaffoldState,
  type ThreePaneScaffoldStateSnapshot,
} from './threePaneScaffoldState';

const primary: ThreePaneScaffoldValue = {
  primary: PaneAdaptedValue.Expanded,
  secondary: PaneAdaptedValue.Hidden,
  tertiary: PaneAdaptedValue.Hidden,
};
const both: ThreePaneScaffoldValue = { ...primary, secondary: PaneAdaptedValue.Expanded };

function installFrames() {
  let nextId = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++nextId, callback);
    return nextId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  return (time: number) => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(time));
  };
}

const operations = {
  snapTo: (state: MutableThreePaneScaffoldState) => state.snapTo(primary),
  seekTo: (state: MutableThreePaneScaffoldState) => state.seekTo(0.5, primary),
  animateTo: (state: MutableThreePaneScaffoldState) => state.animateTo(primary),
};

afterEach(() => vi.unstubAllGlobals());

describe('detached scaffold transition snapshots', () => {
  it.each(['snapTo', 'seekTo', 'animateTo'] as const)(
    'publishes %s cancellation before notifying and stays current after reattachment',
    async (operation) => {
      const flush = installFrames();
      const state = new MutableThreePaneScaffoldState(primary);
      const detach = state.transition.attach({}, () => 400);
      const running = state.animateTo(both);
      flush(0);
      flush(40);
      const before = state.transition.getSnapshot();
      expect(before.animationPlayTimeMs).toBe(40);
      expect(before.runningTimeline).toEqual({ durationMs: 400, startFraction: 0, progressMs: 40 });
      const published: ThreePaneScaffoldStateSnapshot[] = [];
      state.subscribe(() => {
        const snapshot = state.transition.getSnapshot();
        expect(snapshot.animationPlayTimeMs).toBe(state.animationPlayTimeMs);
        expect(snapshot.runningTimeline).toEqual(state.defaultAnimationTimeline);
        expect(snapshot.initialValueAnimationsClearRevision).toBe(state.initialValueAnimationsClearRevision);
        published.push(snapshot);
      });

      detach();
      await operations[operation](state);
      await running;

      const after = state.transition.getSnapshot();
      expect(published).toEqual([after]);
      expect(after).not.toBe(before);
      expect(after).toEqual({
        ...before,
        animationPlayTimeMs: operation === 'snapTo' ? 40 : 0,
        initialValueAnimationsClearRevision: operation === 'snapTo' ? 0 : 1,
        runningTimeline: undefined,
      });
      expect(before.animationPlayTimeMs).toBe(40);
      expect(before.runningTimeline?.progressMs).toBe(40);
      // An unbound operation still cannot change the parked current/target values.
      expect(state.currentState).toBe(primary);
      expect(state.targetState).toBe(both);
      const detachAgain = state.transition.attach({}, () => 400);
      expect(state.transition.getSnapshot()).toBe(after);
      expect(published).toHaveLength(1);
      detachAgain();
    },
  );

  it.each(['snapTo', 'seekTo', 'animateTo'] as const)(
    'retains snapshot identity for an attached settled %s with no observable change',
    async (operation) => {
      const state = new MutableThreePaneScaffoldState(primary);
      const detach = state.transition.attach({}, () => 400);
      const before = state.transition.getSnapshot();
      const listener = vi.fn();
      state.subscribe(listener);
      await operations[operation](state);
      expect(state.transition.getSnapshot()).toBe(before);
      expect(listener).not.toHaveBeenCalled();
      detach();
    },
  );

  it('retains snapshot identity when an unbound snap has nothing to cancel', () => {
    const state = new MutableThreePaneScaffoldState(primary);
    const before = state.transition.getSnapshot();
    const listener = vi.fn();
    state.subscribe(listener);
    state.snapTo(both);
    expect(state.transition.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it.each(['seekTo', 'animateTo'] as const)(
    'publishes the initial-animation clearing revision of an idle unbound %s',
    async (operation) => {
      const state = new MutableThreePaneScaffoldState(primary);
      const before = state.transition.getSnapshot();
      const listener = vi.fn();
      state.subscribe(listener);
      await operations[operation](state);
      expect(state.transition.getSnapshot()).toEqual({
        ...before,
        initialValueAnimationsClearRevision: 1,
      });
      expect(listener).toHaveBeenCalledTimes(1);
    },
  );
});
