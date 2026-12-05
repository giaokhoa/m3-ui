import { useUI } from '../../../provider/UIContext';
import { usePrefersReducedMotion } from '../../../internal/motion/usePrefersReducedMotion';
import clsx from 'clsx';
import {
  Activity,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import type { DragToResizeState } from '../../adaptive/dragToResizeState';
import {
  PaneExpansionUnspecified,
  type PaneExpansionState,
} from '../../adaptive/paneExpansionState';
import type { LayoutBounds, PaneScaffoldDirective } from '../../adaptive/paneScaffoldDirective';
import {
  getPaneAdaptedValue,
  hasLevitatedPaneWithScrim,
  isPaneInteractable,
  type ThreePaneScaffoldHorizontalOrder,
  type ThreePaneScaffoldRole,
  type ThreePaneScaffoldValue,
} from '../../adaptive/threePaneScaffold';
import {
  MutableThreePaneScaffoldState,
  threePaneScaffoldValuesEqual,
  type ThreePaneScaffoldState,
  type ThreePaneScaffoldStateSnapshot,
} from '../../adaptive/threePaneScaffoldState';
import { hasReactNodeContent } from '../../reactNode';
import {
  getDragToResizeHandleAriaState,
  type DragToResizeHandleAriaStrings,
} from './dragToResizeSemantics';
import { calculateLevitatedPanePlacement } from './LevitatedPane.layout';
import { calculateLevitatedPaneResizePlacement } from './LevitatedPane.resizeLayout';
import {
  getLevitatedResizeStates,
  getLevitatedResizeStatesSnapshot,
  subscribeLevitatedResizeStates,
} from './levitatedResizeStateStore';
import {
  calculatePaneExpansionDragHandleFadeFrame,
  calculatePaneExpansionDragHandlePlacement,
  calculatePaneExpansionSpacerMiddleOffset,
  updatePaneExpansionDragHandleFadeOffsets,
} from './paneExpansionDragHandle.layout';
import {
  getPaneExpansionHandleAriaState,
  type PaneExpansionHandleAriaStrings,
} from './paneExpansionSemantics';
import { applyPaneMargins, type PaneMargins } from './paneMargins';
import {
  calculateThreePaneScaffoldTransitionDurationWithSpecs,
  calculateThreePaneScaffoldTransitionFrameWithSpecs,
  type PaneTransitionSpecs,
} from './paneTransitions';
import type { PanePreferredSize } from './preferredPaneSize';
import { requestPaneDestinationFocus } from './ThreePaneScaffold.focus';
import {
  calculateThreePaneScaffoldLayout,
  type PanePlacement,
  type ThreePaneScaffoldLayout,
} from './ThreePaneScaffold.layout';
import {
  getPredictiveBackLayerStyle,
  usePredictiveBackScale,
} from './ThreePaneScaffold.predictiveBack';
import {
  deriveThreePaneScaffoldRenderFrame,
  emptyCommittedThreePaneScaffoldFrame,
} from './ThreePaneScaffold.renderFrame';
import {
  type PaneTransitionFrame,
  type ThreePaneScaffoldTransitionLayoutOptions,
} from './ThreePaneScaffold.transition';
import {
  calculateThreePaneScaffoldVisibilityInterruptionDurationMs,
  createThreePaneScaffoldVisibilityInterruption,
  type ThreePaneScaffoldTransitionSnapshot,
} from './ThreePaneScaffold.visibilityInterruption';
import { useDefaultPaneExpansionState } from './useDefaultPaneExpansionState';
import './three-pane-scaffold.css';

export type LevitatedPaneDragHandle =
  | ReactNode
  | ((state: DragToResizeState) => ReactNode);

interface ThreePaneScaffoldCommonProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  directive: PaneScaffoldDirective;
  paneOrder: ThreePaneScaffoldHorizontalOrder;
  primaryPane: ReactNode;
  secondaryPane: ReactNode;
  tertiaryPane?: ReactNode;
  preferredWidths?: Partial<Record<ThreePaneScaffoldRole, PanePreferredSize>>;
  preferredHeights?: Partial<Record<ThreePaneScaffoldRole, PanePreferredSize>>;
  /** AndroidX PaneMargins analogue keyed by pane role. */
  paneMargins?: Partial<Record<ThreePaneScaffoldRole, PaneMargins>>;
  /**
   * Per-role web-native equivalents of AnimatedPane enter/exit/bounds specs.
   * Omit this prop to retain the parity-tested Material motion engine exactly.
   */
  paneTransitions?: PaneTransitionSpecs;
  paneExpansionState?: PaneExpansionState;
  paneExpansionDragHandle?: ReactNode | ((state: PaneExpansionState) => ReactNode);
  /** Browser equivalent of paneExpansionDraggable minTouchTargetSize. */
  paneExpansionDragHandleMinTouchTargetSize?: number;
  paneExpansionHandleAriaLabel?: string;
  /** Localized formatters for anchored pane-expansion state and next-anchor action text. */
  paneExpansionHandleAriaStrings?: Partial<PaneExpansionHandleAriaStrings>;
  /**
   * Accessible pane names keyed by scaffold role. Defaults mirror the pinned
   * AndroidX pane-title strings; override these when the application localizes
   * accessibility copy.
   */
  paneAriaLabels?: Partial<Record<ThreePaneScaffoldRole, string>>;
  /**
   * Web equivalent of AnimatedPane.dragToResizeHandle, keyed by pane role.
   * When omitted for a resizable levitated pane, the whole pane is the pointer
   * drag target like AndroidX AnimatedPane.
   */
  levitatedPaneDragHandles?: Partial<Record<ThreePaneScaffoldRole, LevitatedPaneDragHandle>>;
  /** Optional web accessible-name override for the levitated resize action. */
  levitatedPaneDragHandleAriaLabel?: string;
  /** Localized formatters for levitated resize-handle state and next action text. */
  levitatedPaneDragHandleAriaStrings?: Partial<DragToResizeHandleAriaStrings>;
}

/** Exactly one owner: a controlled target value or a caller-owned controller. */
export type ThreePaneScaffoldProps = ThreePaneScaffoldCommonProps & (
  | {
      /** Updates animate through renderer-owned internal state. */
      value: ThreePaneScaffoldValue;
      scaffoldState?: never;
    }
  | {
      value?: never;
      /** Explicit seeking/animation lifecycle owned by the caller. */
      scaffoldState: ThreePaneScaffoldState;
    }
);

interface ScaffoldGeometry {
  width: number;
  height: number;
  viewportLeft: number;
  viewportTop: number;
  direction: 'ltr' | 'rtl';
}

interface PointerDrag {
  pointerId: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  accumulated: number;
  dragging: boolean;
}

interface ResizePointerDrag {
  pointerId: number;
  state: DragToResizeState;
  lastX: number;
  lastY: number;
  accumulated: number;
  clickMovementX: number;
  clickMovementY: number;
  dragging: boolean;
  canClickToResize: boolean;
}

const emptyGeometry: ScaffoldGeometry = {
  width: 0,
  height: 0,
  viewportLeft: 0,
  viewportTop: 0,
  direction: 'ltr',
};

// Browser gesture-arbitration threshold. This is a platform input adaptation,
// not a Material layout metric or token.
const BrowserPointerSlop = 4;
const ResizeInteractiveSelector = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'label',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="tab"]',
  '[role="treeitem"]',
].join(', ');

function sameGeometry(a: ScaffoldGeometry, b: ScaffoldGeometry) {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.viewportLeft === b.viewportLeft &&
    a.viewportTop === b.viewportTop &&
    a.direction === b.direction
  );
}

function paneStyle(placement: PanePlacement | undefined): CSSProperties | undefined {
  if (placement === undefined) return undefined;
  return {
    left: placement.left,
    top: placement.top,
    width: placement.width,
    height: placement.height,
  };
}

function transitionPaneStyle(frame: PaneTransitionFrame): CSSProperties {
  const clipInset = ((1 - frame.inlineClipFraction) * 100) / 2;
  return {
    ...paneStyle(frame.placement),
    opacity: frame.opacity,
    transform: frame.translateX === 0 ? undefined : `translateX(${frame.translateX}px)`,
    clipPath:
      frame.inlineClipFraction >= 1
        ? undefined
        : `inset(0 ${clipInset}% 0 ${clipInset}%)`,
    willChange: 'left, top, width, height, transform, opacity, clip-path',
  };
}

function getPlacement(layout: ThreePaneScaffoldLayout, role: ThreePaneScaffoldRole) {
  return layout[role];
}

function isInteractiveResizeDescendant(
  target: EventTarget | null,
  currentTarget: HTMLDivElement,
) {
  if (!(target instanceof Element)) return false;
  let element: Element | null = target;
  while (element !== null && element !== currentTarget) {
    if (element.matches(ResizeInteractiveSelector)) return true;
    if (element instanceof HTMLElement && element.tabIndex >= 0) return true;
    element = element.parentElement;
  }
  return false;
}

export function ThreePaneScaffold({
  directive,
  value,
  scaffoldState,
  paneOrder,
  primaryPane,
  secondaryPane,
  tertiaryPane,
  preferredWidths,
  preferredHeights,
  paneMargins,
  paneTransitions,
  paneExpansionState,
  paneExpansionDragHandle,
  paneExpansionDragHandleMinTouchTargetSize = 48,
  paneExpansionHandleAriaLabel: paneExpansionHandleAriaLabelProp,
  paneExpansionHandleAriaStrings,
  paneAriaLabels,
  levitatedPaneDragHandles,
  levitatedPaneDragHandleAriaLabel,
  levitatedPaneDragHandleAriaStrings,
  className,
  style,
  ...props
}: ThreePaneScaffoldProps) {
  const { direction: uiDirection, messages } = useUI();
  const reducedMotion = usePrefersReducedMotion();
  const paneExpansionHandleAriaLabel = paneExpansionHandleAriaLabelProp ?? messages.layout.expansionHandle;
  const defaultPaneAriaLabels = {
    primary: messages.layout.primaryPane,
    secondary: messages.layout.secondaryPane,
    tertiary: messages.layout.tertiaryPane,
  };
  if ((value === undefined) === (scaffoldState === undefined)) {
    throw new Error('ThreePaneScaffold requires exactly one of value or scaffoldState');
  }

  const internalScaffoldStateRef = useRef<MutableThreePaneScaffoldState | null>(null);
  if (value !== undefined && internalScaffoldStateRef.current === null) {
    internalScaffoldStateRef.current = new MutableThreePaneScaffoldState(value);
  }
  const activeScaffoldState = scaffoldState ?? internalScaffoldStateRef.current!;

  const rootRef = useRef<HTMLDivElement>(null);
  const transitionOwnerRef = useRef<object>({});
  const paneRefs = useRef<Partial<Record<ThreePaneScaffoldRole, HTMLDivElement>>>({});
  const pointerDragRef = useRef<PointerDrag | null>(null);
  const resizePointerDragRef = useRef<ResizePointerDrag | null>(null);
  const dragHandleFadeOffsetsRef = useRef({
    originalOffsetX: PaneExpansionUnspecified,
    targetOffsetX: PaneExpansionUnspecified,
  });
  const committedFrameRef = useRef(emptyCommittedThreePaneScaffoldFrame);
  const [geometry, setGeometry] = useState<ScaffoldGeometry>(emptyGeometry);

  const transitionSource = activeScaffoldState.transition;
  const storeSnapshot = useSyncExternalStore<number | ThreePaneScaffoldStateSnapshot>(
    activeScaffoldState.subscribe,
    transitionSource?.getSnapshot ?? activeScaffoldState.getSnapshot,
    transitionSource?.getSnapshot ?? activeScaffoldState.getSnapshot,
  );
  const publishedState = typeof storeSnapshot === 'number' ? undefined : storeSnapshot;
  const stateFrame = publishedState ?? activeScaffoldState;
  const targetValue = stateFrame.targetState;
  const hasPaneExpansionDragHandleSpec =
    typeof paneExpansionDragHandle === 'function' ||
    hasReactNodeContent(paneExpansionDragHandle);
  const defaultExpansionState = useDefaultPaneExpansionState(
    targetValue,
    hasPaneExpansionDragHandleSpec,
  );
  const expansionState = paneExpansionState ?? defaultExpansionState;
  const dragHandle =
    typeof paneExpansionDragHandle === 'function'
      ? paneExpansionDragHandle(expansionState)
      : paneExpansionDragHandle;
  const hasPaneExpansionDragHandle = hasReactNodeContent(dragHandle);
  const currentValue = stateFrame.currentState;
  const transitionActive = !threePaneScaffoldValuesEqual(currentValue, targetValue);

  const primaryPaneAvailable = hasReactNodeContent(primaryPane);
  const secondaryPaneAvailable = hasReactNodeContent(secondaryPane);
  const tertiaryPaneAvailable = hasReactNodeContent(tertiaryPane);
  const paneAvailability = {
    primary: primaryPaneAvailable,
    secondary: secondaryPaneAvailable,
    tertiary: tertiaryPaneAvailable,
  } as const;
  const paneEntries: Array<[ThreePaneScaffoldRole, ReactNode]> = [
    ['primary', primaryPane],
    ['secondary', secondaryPane],
    ['tertiary', tertiaryPane],
  ];
  const resizeStates = getLevitatedResizeStates(currentValue, targetValue);

  const expansionRevision = useSyncExternalStore(
    expansionState.subscribe,
    expansionState.getSnapshot,
    expansionState.getSnapshot,
  );
  const resizeRevision = useSyncExternalStore(
    (listener) => subscribeLevitatedResizeStates(resizeStates, listener),
    () => getLevitatedResizeStatesSnapshot(resizeStates),
    () => getLevitatedResizeStatesSnapshot(resizeStates),
  );

  // A locale scope can change direction without changing the root's size.
  // Measure computed direction after commit so local DOM/CSS overrides still win.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null || typeof window === 'undefined') return;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      const next: ScaffoldGeometry = {
        width: rect.width,
        height: rect.height,
        viewportLeft: rect.left,
        viewportTop: rect.top,
        direction: getComputedStyle(root).direction === 'rtl' ? 'rtl' : 'ltr',
      };
      setGeometry((current) => (sameGeometry(current, next) ? current : next));
    };

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        window.removeEventListener('resize', measure);
        window.removeEventListener('scroll', measure, true);
      };
    }

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [className, props.dir, style?.direction, uiDirection]);

  useLayoutEffect(() => {
    expansionState.onMeasured(geometry.width, geometry.direction);
  }, [expansionState, geometry.direction, geometry.width]);

  const excludedBounds: LayoutBounds[] = directive.excludedBounds.map((bound) => ({
    left: bound.left - geometry.viewportLeft,
    top: bound.top - geometry.viewportTop,
    right: bound.right - geometry.viewportLeft,
    bottom: bound.bottom - geometry.viewportTop,
  }));

  const layout = calculateThreePaneScaffoldLayout({
    width: geometry.width,
    height: geometry.height,
    directive,
    value: targetValue,
    paneOrder,
    direction: geometry.direction,
    excludedBounds,
    preferredWidths,
    preferredHeights,
    paneMargins,
    paneExpansionState: expansionState,
    paneAvailability,
  });

  const transitionLayout: ThreePaneScaffoldTransitionLayoutOptions = {
    width: geometry.width,
    height: geometry.height,
    directive,
    currentValue,
    targetValue,
    paneOrder,
    direction: geometry.direction,
    excludedBounds,
    preferredWidths,
    preferredHeights,
    paneMargins,
    paneExpansionState: expansionState,
    paneAvailability,
  };
  const calculateTransitionFrameAt = (progressFraction: number) =>
    calculateThreePaneScaffoldTransitionFrameWithSpecs(
      transitionLayout,
      progressFraction,
      paneTransitions,
    );

  const rawTransitionFrame = transitionActive
    ? calculateTransitionFrameAt(reducedMotion ? 1 : stateFrame.progressFraction)
    : undefined;
  const currentTransitionSnapshot: ThreePaneScaffoldTransitionSnapshot | undefined =
    transitionActive
      ? {
          layout: transitionLayout,
          progressFraction: stateFrame.progressFraction,
          runningTimeline: publishedState?.runningTimeline,
        }
      : undefined;
  const animationPlayTimeMs = publishedState?.animationPlayTimeMs ?? (
    transitionActive
      ? calculateThreePaneScaffoldTransitionDurationWithSpecs(
          transitionLayout,
          paneTransitions,
        ) * stateFrame.progressFraction
      : 0
  );
  const initialValueAnimationsClearRevision =
    publishedState?.initialValueAnimationsClearRevision ?? null;

  const candidateFrame = deriveThreePaneScaffoldRenderFrame(
    committedFrameRef.current,
    targetValue,
    currentTransitionSnapshot,
    rawTransitionFrame,
    animationPlayTimeMs,
    initialValueAnimationsClearRevision,
  );
  const transitionFrame = reducedMotion ? rawTransitionFrame : candidateFrame.renderedFrame;

  const expansionLayout = expansionState.getLayoutState(geometry.width, geometry.direction);
  const transitionScrimBlocks =
    hasReactNodeContent(transitionFrame?.scrim) && transitionFrame!.scrimOpacity > 0;
  const hasBlockingScrim = transitionScrimBlocks || hasLevitatedPaneWithScrim(targetValue);

  let measuredDragHandleOffset = PaneExpansionUnspecified;
  if (hasPaneExpansionDragHandle) {
    if (
      expansionState.isDraggingOrSettling &&
      expansionLayout.currentDraggingOffset !== PaneExpansionUnspecified
    ) {
      measuredDragHandleOffset = expansionLayout.currentDraggingOffset;
    } else {
      measuredDragHandleOffset = calculatePaneExpansionSpacerMiddleOffset({
        layout,
        layoutOptions: {
          width: geometry.width,
          height: geometry.height,
          directive,
          value: targetValue,
          paneOrder,
          direction: geometry.direction,
          excludedBounds,
          preferredWidths,
          preferredHeights,
          paneMargins,
          paneExpansionState: expansionState,
          paneAvailability,
        },
      });
    }
  }

  // AnimateWithFading observes the drag handle's lookahead placement offset,
  // after measureAndPlaceDragHandleIfNeeded has coerced the raw spacer midpoint
  // into the content bounds. Keep the raw midpoint separately for expansion
  // state measurement, which happens before that placement clamp upstream.
  const targetDragHandlePlacement =
    hasPaneExpansionDragHandle &&
    measuredDragHandleOffset !== PaneExpansionUnspecified &&
    geometry.width > 0
      ? calculatePaneExpansionDragHandlePlacement({
          offsetX: measuredDragHandleOffset,
          contentWidth: geometry.width,
          partitionSpacerSize: directive.horizontalPartitionSpacerSize,
          minTouchTargetSize: paneExpansionDragHandleMinTouchTargetSize,
        })
      : undefined;
  const targetDragHandleOffset =
    targetDragHandlePlacement?.centerX ?? measuredDragHandleOffset;

  const dragHandleFadeOffsets = updatePaneExpansionDragHandleFadeOffsets(
    dragHandleFadeOffsetsRef.current,
    targetDragHandleOffset,
  );
  const {
    originalOffsetX: dragHandleOriginalOffset,
    targetOffsetX: trackedDragHandleTargetOffset,
  } = dragHandleFadeOffsets;
  const showDragHandle =
    hasPaneExpansionDragHandle &&
    trackedDragHandleTargetOffset !== PaneExpansionUnspecified;
  const dragHandleFadeFrame =
    transitionActive &&
    dragHandleOriginalOffset !== PaneExpansionUnspecified &&
    trackedDragHandleTargetOffset !== PaneExpansionUnspecified
      ? calculatePaneExpansionDragHandleFadeFrame({
          currentOffsetX: dragHandleOriginalOffset,
          targetOffsetX: trackedDragHandleTargetOffset,
          progressFraction: stateFrame.progressFraction,
        })
      : undefined;
  const dragHandleOffset =
    dragHandleFadeFrame?.offsetX ?? trackedDragHandleTargetOffset;
  const dragHandleOpacity = dragHandleFadeFrame?.opacity ?? 1;
  const dragHandleInteractionBlocked = hasBlockingScrim;

  const dragHandlePlacement =
    showDragHandle &&
    dragHandleOffset !== PaneExpansionUnspecified &&
    geometry.width > 0
      ? calculatePaneExpansionDragHandlePlacement({
          offsetX: dragHandleOffset,
          contentWidth: geometry.width,
          partitionSpacerSize: directive.horizontalPartitionSpacerSize,
          minTouchTargetSize: paneExpansionDragHandleMinTouchTargetSize,
        })
      : undefined;

  useLayoutEffect(() => {
    committedFrameRef.current = candidateFrame;
    dragHandleFadeOffsetsRef.current = dragHandleFadeOffsets;
  });

  useLayoutEffect(() => {
    if (transitionSource === undefined || geometry.width <= 0) {
      return;
    }
    return transitionSource.attach(
      transitionOwnerRef.current,
      (from, to, operation) => {
        if (reducedMotion) return 0;
        const committedFrame = committedFrameRef.current;
        const localExcludedBounds: LayoutBounds[] = directive.excludedBounds.map((bound) => ({
          left: bound.left - geometry.viewportLeft,
          top: bound.top - geometry.viewportTop,
          right: bound.right - geometry.viewportLeft,
          bottom: bound.bottom - geometry.viewportTop,
        }));
        const destinationLayout: ThreePaneScaffoldTransitionLayoutOptions = {
          width: geometry.width,
          height: geometry.height,
          directive,
          currentValue: from,
          targetValue: to,
          paneOrder,
          direction: geometry.direction,
          excludedBounds: localExcludedBounds,
          preferredWidths,
          preferredHeights,
          paneMargins,
          paneExpansionState: expansionState,
          paneAvailability: {
            primary: primaryPaneAvailable,
            secondary: secondaryPaneAvailable,
            tertiary: tertiaryPaneAvailable,
          },
        };
        const renderedClearRevision = committedFrame.initialValueAnimationsClearRevision;
        if (
          renderedClearRevision !== null &&
          operation.initialValueAnimationsClearRevision !== renderedClearRevision
        ) {
          return calculateThreePaneScaffoldTransitionDurationWithSpecs(
            destinationLayout,
            paneTransitions,
          );
        }
        const activeInterruption = committedFrame.visibilityInterruption;
        if (
          activeInterruption !== undefined &&
          committedFrame.retargetTargetValue !== null &&
          threePaneScaffoldValuesEqual(committedFrame.retargetTargetValue, to) &&
          threePaneScaffoldValuesEqual(operation.currentState, from) &&
          threePaneScaffoldValuesEqual(operation.targetState, to)
        ) {
          return calculateThreePaneScaffoldVisibilityInterruptionDurationMs(
            activeInterruption,
            operation.animationPlayTimeMs,
          );
        }
        const previousSnapshot = committedFrame.transitionSnapshot;
        const renderedFrame = committedFrame.renderedFrame;
        if (
          previousSnapshot !== undefined &&
          renderedFrame !== undefined &&
          threePaneScaffoldValuesEqual(previousSnapshot.layout.targetValue, from) &&
          !threePaneScaffoldValuesEqual(from, to)
        ) {
          return createThreePaneScaffoldVisibilityInterruption({
            renderedFrame,
            previousSnapshot,
            destinationLayout,
            previousInterruption:
              committedFrame.visibilityInterruption === undefined
                ? undefined
                : {
                    interruption: committedFrame.visibilityInterruption,
                    elapsedMs: committedFrame.animationPlayTimeMs,
                  },
          }).durationMs;
        }
        return calculateThreePaneScaffoldTransitionDurationWithSpecs(
          destinationLayout,
          paneTransitions,
        );
      },
    );
  }, [
    reducedMotion,
    transitionSource,
    geometry.width,
    geometry.height,
    geometry.viewportLeft,
    geometry.viewportTop,
    geometry.direction,
    directive,
    paneOrder,
    preferredWidths,
    preferredHeights,
    paneMargins,
    paneTransitions,
    expansionState,
    expansionRevision,
    resizeRevision,
    primaryPaneAvailable,
    secondaryPaneAvailable,
    tertiaryPaneAvailable,
  ]);

  useLayoutEffect(() => {
    if (value === undefined || internalScaffoldStateRef.current === null) return;
    void internalScaffoldStateRef.current.animateTo(value);
  }, [geometry.width, value]);

  useLayoutEffect(() => {
    if (
      !directive.shouldAutoFocusCurrentDestination ||
      targetValue.currentDestination === undefined
    ) {
      return;
    }
    const pane = paneRefs.current[targetValue.currentDestination];
    if (pane !== undefined) requestPaneDestinationFocus(pane);
  }, [directive.shouldAutoFocusCurrentDestination, targetValue.currentDestination]);

  useLayoutEffect(() => {
    if (expansionState.isDraggingOrSettling) return;
    expansionState.onExpansionOffsetMeasured(measuredDragHandleOffset);
  }, [expansionState, measuredDragHandleOffset]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      hasBlockingScrim ||
      !event.isPrimary ||
      event.button !== 0 ||
      dragHandleOffset === PaneExpansionUnspecified
    ) {
      return;
    }
    pointerDragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      accumulated: 0,
      dragging: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.lastX;
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    drag.velocity = (delta / elapsed) * 1000;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    if (!drag.dragging) {
      drag.accumulated += delta;
      if (Math.abs(drag.accumulated) < BrowserPointerSlop) return;
      drag.dragging = true;
      expansionState.onExpansionOffsetMeasured(measuredDragHandleOffset);
      expansionState.beginDrag();
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      expansionState.dispatchRawDelta(drag.accumulated);
      drag.accumulated = 0;
      event.preventDefault();
      return;
    }

    expansionState.dispatchRawDelta(delta);
    event.preventDefault();
  };

  const finishPointerDrag = (event: ReactPointerEvent<HTMLDivElement>, velocity: number) => {
    const drag = pointerDragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    pointerDragRef.current = null;
    if (drag.dragging) expansionState.endDrag(velocity);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      hasBlockingScrim ||
      dragHandleOffset === PaneExpansionUnspecified ||
      (event.key !== 'Enter' && event.key !== ' ')
    ) {
      return;
    }
    if (expansionState.nextAnchor === null) return;
    event.preventDefault();
    expansionState.moveToNextAnchor();
  };

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Pointer clicks keep their drag behavior. Assistive technologies commonly
    // synthesize a detail=0 click for the semantic activation action.
    if (hasBlockingScrim || event.detail !== 0 || expansionState.nextAnchor === null) return;
    event.preventDefault();
    expansionState.moveToNextAnchor();
  };

  const beginResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    state: DragToResizeState,
  ) => {
    if (!event.isPrimary || event.button !== 0) return;
    resizePointerDragRef.current = {
      pointerId: event.pointerId,
      state,
      lastX: event.clientX,
      lastY: event.clientY,
      accumulated: 0,
      clickMovementX: 0,
      clickMovementY: 0,
      dragging: false,
      canClickToResize: !isInteractiveResizeDescendant(event.target, event.currentTarget),
    };
  };

  const moveResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = resizePointerDragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.lastX;
    const deltaY = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.clickMovementX += deltaX;
    drag.clickMovementY += deltaY;
    if (
      Math.hypot(drag.clickMovementX, drag.clickMovementY) >= BrowserPointerSlop
    ) {
      drag.canClickToResize = false;
    }
    const axisDelta = drag.state.orientation === 'horizontal' ? deltaX : deltaY;

    if (!drag.dragging) {
      drag.accumulated += axisDelta;
      if (Math.abs(drag.accumulated) < BrowserPointerSlop) return;
      drag.dragging = true;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      drag.state.dispatchRawDelta(drag.accumulated, geometry.direction);
      drag.accumulated = 0;
      event.preventDefault();
      return;
    }

    drag.state.dispatchRawDelta(axisDelta, geometry.direction);
    event.preventDefault();
  };

  const finishResize = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = resizePointerDragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    resizePointerDragRef.current = null;
    if (!cancelled && !drag.dragging && drag.canClickToResize) {
      drag.state.moveToNextState();
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const resizeKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
    state: DragToResizeState,
  ) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    state.moveToNextState();
  };

  const resizeClick = (
    event: ReactMouseEvent<HTMLDivElement>,
    state: DragToResizeState,
  ) => {
    if (event.detail !== 0) return;
    event.preventDefault();
    state.moveToNextState();
  };

  let staticScrim: ReactNode | undefined;
  if (!transitionActive) {
    for (const [role] of paneEntries) {
      const adaptedValue = getPaneAdaptedValue(targetValue, role);
      if (
        adaptedValue.type === 'levitated' &&
        hasReactNodeContent(adaptedValue.scrim)
      ) {
        staticScrim = adaptedValue.scrim;
        break;
      }
    }
  }
  const renderedScrim = transitionFrame?.scrim ?? staticScrim;
  const scrimOpacity =
    transitionFrame?.scrimOpacity ?? (hasReactNodeContent(staticScrim) ? 1 : 0);

  const dragHandleAriaState = getPaneExpansionHandleAriaState(
    expansionState,
    { ...messages.paneExpansion, ...paneExpansionHandleAriaStrings },
  );
  const dragHandleAriaDescription =
    [dragHandleAriaState.valueText, dragHandleAriaState.description]
      .filter((value): value is string => value !== undefined)
      .join('. ') || undefined;
  const predictiveBackScale = usePredictiveBackScale(stateFrame, activeScaffoldState, reducedMotion);

  return (
    <div
      {...props}
      ref={rootRef}
      className={clsx('three-pane-scaffold', className)}
      data-predictive-back-scale={predictiveBackScale}
      style={style}
    >
      <div
        className="three-pane-scaffold__predictive-back-layer"
        style={getPredictiveBackLayerStyle(predictiveBackScale)}
      >
        {paneEntries.map(([role, content]) => {
          const adaptedValue = getPaneAdaptedValue(targetValue, role);
          const frame = transitionFrame?.[role];
          if (!hasReactNodeContent(content)) return null;

          // AndroidX disposes Hidden pane composition while SaveableStateProvider
          // retains pane-local state. React 19.2 Activity is the native analogue:
          // hidden children keep state/DOM identity but their Effects are cleaned up.
          const staticallyHidden = frame === undefined && adaptedValue.type === 'hidden';

          let placement: PanePlacement | undefined;
          if (frame !== undefined) {
            placement = frame.placement;
          } else if (adaptedValue.type === 'levitated') {
            const basePlacement = calculateLevitatedPanePlacement({
              width: geometry.width,
              height: geometry.height,
              directive,
              alignment: adaptedValue.alignment,
              direction: geometry.direction,
              preferredWidth: preferredWidths?.[role],
              preferredHeight: preferredHeights?.[role],
            });
            const resized = adaptedValue.dragToResizeState?.measure({
              measuringWidth: basePlacement.width,
              measuringHeight: basePlacement.height,
              scaffoldWidth: geometry.width,
              scaffoldHeight: geometry.height,
              direction: geometry.direction,
            });
            const unmarginedPlacement =
              resized === undefined
                ? basePlacement
                : calculateLevitatedPaneResizePlacement({
                    rawWidth: resized.width,
                    rawHeight: resized.height,
                    scaffoldWidth: geometry.width,
                    scaffoldHeight: geometry.height,
                    alignment: adaptedValue.alignment,
                    direction: geometry.direction,
                  });
            placement = applyPaneMargins(
              unmarginedPlacement,
              paneMargins?.[role],
              geometry.width,
              geometry.height,
              geometry.direction,
            );
          } else if (!staticallyHidden) {
            placement = getPlacement(layout, role);
          }
          if (placement === undefined && !staticallyHidden) return null;

          const frameLevitated = frame?.levitated ?? adaptedValue.type === 'levitated';
          const interactable = !staticallyHidden && isPaneInteractable(targetValue, role);
          const paneAriaLabel = paneAriaLabels?.[role] ?? defaultPaneAriaLabels[role];
          const paneResizeState =
            adaptedValue.type === 'levitated' ? adaptedValue.dragToResizeState : undefined;
          const paneResizeAriaState =
            paneResizeState === undefined
              ? undefined
              : getDragToResizeHandleAriaState(
                  paneResizeState,
                  { ...messages.paneResize, ...levitatedPaneDragHandleAriaStrings },
                );
          const paneResizeActionLabel =
            levitatedPaneDragHandleAriaLabel ?? paneResizeAriaState?.actionDescription;
          const resizeHandleSpec = levitatedPaneDragHandles?.[role];
          const resizeHandle =
            paneResizeState === undefined
              ? undefined
              : typeof resizeHandleSpec === 'function'
                ? resizeHandleSpec(paneResizeState)
                : resizeHandleSpec;
          const hasResizeHandle =
            paneResizeState !== undefined && hasReactNodeContent(resizeHandle);
          const hasPaneResizeAction = paneResizeState !== undefined && !hasResizeHandle;
          const paneResizeHandlers =
            hasPaneResizeAction && paneResizeState !== undefined
              ? {
                  onLostPointerCapture: (event: ReactPointerEvent<HTMLDivElement>) =>
                    finishResize(event, true),
                  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) =>
                    finishResize(event, true),
                  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) =>
                    beginResize(event, paneResizeState),
                  onPointerMove: moveResize,
                  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => finishResize(event),
                }
              : {};

          return (
            <Activity key={role} mode={staticallyHidden ? 'hidden' : 'visible'}>
              <div
                {...paneResizeHandlers}
                ref={(node) => {
                  if (node === null) delete paneRefs.current[role];
                  else paneRefs.current[role] = node;
                }}
                className={clsx(
                  'three-pane-scaffold__pane',
                  frameLevitated && 'three-pane-scaffold__pane--levitated',
                  hasResizeHandle && 'three-pane-scaffold__pane--has-resize-handle',
                  hasPaneResizeAction && 'three-pane-scaffold__pane--resize-target',
                )}
                role={interactable ? 'region' : undefined}
                aria-label={interactable ? paneAriaLabel : undefined}
                data-pane-role={role}
                data-pane-adapted-value={adaptedValue.type}
                data-pane-interactable={interactable}
                data-pane-motion={frame?.motion}
                data-resize-state={paneResizeState?.value}
                inert={!interactable || undefined}
                style={frame === undefined ? paneStyle(placement) : transitionPaneStyle(frame)}
              >
                {hasResizeHandle ? (
                  <div
                    className="three-pane-scaffold__levitated-resize-handle"
                    data-orientation={paneResizeState.orientation}
                    data-resize-state={paneResizeState.value}
                    role="button"
                    aria-label={paneResizeActionLabel}
                    aria-description={paneResizeAriaState?.stateDescription}
                    tabIndex={0}
                    onClick={(event) => resizeClick(event, paneResizeState)}
                    onKeyDown={(event) => resizeKeyDown(event, paneResizeState)}
                    onLostPointerCapture={(event) => finishResize(event, true)}
                    onPointerCancel={(event) => finishResize(event, true)}
                    onPointerDown={(event) => beginResize(event, paneResizeState)}
                    onPointerMove={moveResize}
                    onPointerUp={(event) => finishResize(event)}
                  >
                    {resizeHandle}
                  </div>
                ) : null}
                {hasPaneResizeAction && paneResizeState !== undefined ? (
                  <button
                    type="button"
                    className="three-pane-scaffold__levitated-resize-action"
                    data-orientation={paneResizeState.orientation}
                    data-resize-state={paneResizeState.value}
                    aria-label={paneResizeActionLabel}
                    aria-description={paneResizeAriaState?.stateDescription}
                    onClick={(event) => {
                      event.stopPropagation();
                      paneResizeState.moveToNextState();
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    {paneResizeActionLabel}
                  </button>
                ) : null}
                {hasResizeHandle ? (
                  <div className="three-pane-scaffold__levitated-content">{content}</div>
                ) : (
                  content
                )}
              </div>
            </Activity>
          );
        })}
        {showDragHandle && dragHandleOffset !== PaneExpansionUnspecified ? (
          <div
            className="three-pane-scaffold__drag-handle"
            role="button"
            aria-label={paneExpansionHandleAriaLabel}
            aria-description={dragHandleAriaDescription}
            inert={dragHandleInteractionBlocked || undefined}
            tabIndex={dragHandleInteractionBlocked ? -1 : 0}
            style={{
              left: dragHandlePlacement?.centerX ?? dragHandleOffset,
              minWidth: dragHandlePlacement?.minWidth,
              opacity: dragHandleOpacity,
            }}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            onPointerCancel={(event) => finishPointerDrag(event, 0)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(event) => finishPointerDrag(event, pointerDragRef.current?.velocity ?? 0)}
            onLostPointerCapture={(event) => finishPointerDrag(event, 0)}
          >
            {dragHandle}
          </div>
        ) : null}
        {hasReactNodeContent(renderedScrim) ? (
          <div className="three-pane-scaffold__scrim" style={{ opacity: scrimOpacity }}>
            {renderedScrim}
          </div>
        ) : null}
      </div>
    </div>
  );
}
