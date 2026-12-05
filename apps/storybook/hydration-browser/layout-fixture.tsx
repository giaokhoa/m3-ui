import { Suspense, useEffect, useState, useTransition } from 'react';
import {
  MutableThreePaneScaffoldState,
  PaneAdaptedValue,
  defaultPaneScaffoldDirective,
  supportingPaneScaffoldOrder,
  type ThreePaneScaffoldState,
} from '@m3-ui/ui/layout/core';
import {
  ThreePaneScaffold,
} from '@m3-ui/ui/layout/advanced';

const currentState = {
  primary: PaneAdaptedValue.Expanded,
  secondary: PaneAdaptedValue.Hidden,
  tertiary: PaneAdaptedValue.Hidden,
};
const targetState = { ...currentState, secondary: PaneAdaptedValue.Expanded };
function createSeekingState(): ThreePaneScaffoldState & { seek: () => void } {
  let revision = 0;
  let seeking = false;
  const listeners = new Set<() => void>();
  return {
    currentState,
    get targetState() { return seeking ? targetState : currentState; },
    get progressFraction() { return seeking ? 0.25 : 0; },
    isPredictiveBackInProgress: false,
    getSnapshot: () => revision,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    seek: () => { seeking = true; revision += 1; for (const listener of listeners) listener(); },
  };
}
function createTransitionAdapter(): ThreePaneScaffoldState & { seek: () => void } {
  const controller = new MutableThreePaneScaffoldState(currentState);
  // A structural public adapter deliberately has no Mutable* prototype. Its
  // optional capability must be enough for attachment, timing and seeking.
  return {
    get currentState() { return controller.currentState; },
    get targetState() { return controller.targetState; },
    get progressFraction() { return controller.progressFraction; },
    get isPredictiveBackInProgress() { return controller.isPredictiveBackInProgress; },
    subscribe: controller.subscribe,
    getSnapshot: controller.getSnapshot,
    transition: controller.transition,
    seek: () => controller.seekTo(0.25, targetState),
  };
}
const directive = {
  ...defaultPaneScaffoldDirective,
  maxHorizontalPartitions: 2,
  horizontalPartitionSpacerSize: '24px',
  shouldAutoFocusCurrentDestination: false,
};
const suspendedWork = new Promise<never>(() => {});

function SuspendedSibling({ suspend }: { suspend: boolean }) {
  if (suspend) {
    // Test-fixture instrumentation confirms that the scaffold above was rendered
    // speculatively before this sibling suspended; nothing commits from that pass.
    console.info('Layout fixture suspended after scaffold render');
    throw suspendedWork;
  }
  return null;
}

export function LayoutFixture({ adapter = false }: { adapter?: boolean }) {
  const [hydrated, setHydrated] = useState(false);
  const [seekingState] = useState(adapter ? createTransitionAdapter : createSeekingState);
  const [resize, setResize] = useState(false);
  const [isPending, startTransition] = useTransition();
  useEffect(() => setHydrated(true), []);
  return (
    <>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <output data-testid="layout-pending">{isPending ? 'pending' : 'ready'}</output>
      <button onClick={seekingState.seek}>Seek to midpoint</button>
      <button onClick={() => startTransition(() => setResize(true))}>Start suspended resize</button>
      <button onClick={() => setResize(false)}>Cancel resize</button>
      <Suspense fallback={<p>Loading layout</p>}>
        <ThreePaneScaffold
          directive={directive}
          scaffoldState={seekingState}
          paneOrder={supportingPaneScaffoldOrder}
          primaryPane={<input aria-label="Retained pane input" defaultValue="Pane state" />}
          secondaryPane={<p>Secondary content</p>}
          preferredWidths={{ secondary: resize ? 500 : 300 }}
          paneExpansionDragHandle={<span>Resize</span>}
          style={{ width: 1000, height: 400 }}
        />
        <SuspendedSibling suspend={resize} />
      </Suspense>
    </>
  );
}
