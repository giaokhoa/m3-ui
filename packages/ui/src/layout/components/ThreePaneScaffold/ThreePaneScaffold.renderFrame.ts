import type { ThreePaneScaffoldValue } from '../../adaptive/threePaneScaffold';
import { threePaneScaffoldValuesEqual } from '../../adaptive/threePaneScaffoldState';
import { createThreePaneScaffoldSeekingRemeasureSource } from './ThreePaneScaffold.seekingRemeasure';
import type { ThreePaneScaffoldTransitionFrame } from './ThreePaneScaffold.transition';
import {
  createThreePaneScaffoldVisibilityInterruption,
  sampleThreePaneScaffoldVisibilityInterruption,
  updateThreePaneScaffoldVisibilityInterruptionLayout,
  type ThreePaneScaffoldTransitionSnapshot,
  type ThreePaneScaffoldVisibilityInterruption,
} from './ThreePaneScaffold.visibilityInterruption';

/** Renderer history belongs to a committed frame, never to a render attempt. */
export interface CommittedThreePaneScaffoldFrame {
  readonly targetValue: ThreePaneScaffoldValue | null;
  readonly transitionSnapshot: ThreePaneScaffoldTransitionSnapshot | undefined;
  readonly animationPlayTimeMs: number;
  readonly initialValueAnimationsClearRevision: number | null;
  readonly renderedFrame: ThreePaneScaffoldTransitionFrame | undefined;
  readonly visibilityInterruption: ThreePaneScaffoldVisibilityInterruption | undefined;
  readonly retargetTargetValue: ThreePaneScaffoldValue | null;
}

export const emptyCommittedThreePaneScaffoldFrame: CommittedThreePaneScaffoldFrame = {
  targetValue: null,
  transitionSnapshot: undefined,
  animationPlayTimeMs: 0,
  initialValueAnimationsClearRevision: null,
  renderedFrame: undefined,
  visibilityInterruption: undefined,
  retargetTargetValue: null,
};

/** Pure candidate frame; the renderer publishes this only from its layout effect. */
export function deriveThreePaneScaffoldRenderFrame(
  committed: CommittedThreePaneScaffoldFrame,
  targetValue: ThreePaneScaffoldValue,
  transitionSnapshot: ThreePaneScaffoldTransitionSnapshot | undefined,
  rawTransitionFrame: ThreePaneScaffoldTransitionFrame | undefined,
  animationPlayTimeMs: number,
  initialValueAnimationsClearRevision: number | null,
): CommittedThreePaneScaffoldFrame {
  const previous = initialValueAnimationsClearRevision !== null &&
    committed.initialValueAnimationsClearRevision !== null &&
    committed.initialValueAnimationsClearRevision !== initialValueAnimationsClearRevision
    ? emptyCommittedThreePaneScaffoldFrame
    : committed;
  let visibilityInterruption = previous.visibilityInterruption;
  let retargetTargetValue = previous.retargetTargetValue;
  let renderedFrame = rawTransitionFrame;

  if (transitionSnapshot !== undefined && rawTransitionFrame !== undefined) {
    const previousTargetValue = previous.targetValue;
    const previousSnapshot = previous.transitionSnapshot;
    const destinationLayout = transitionSnapshot.layout;
    const progressFraction = transitionSnapshot.progressFraction;
    if (
      previousTargetValue !== null &&
      !threePaneScaffoldValuesEqual(previousTargetValue, targetValue) &&
      previousSnapshot !== undefined &&
      previous.renderedFrame !== undefined
    ) {
      visibilityInterruption = createThreePaneScaffoldVisibilityInterruption({
        renderedFrame: previous.renderedFrame,
        previousSnapshot,
        destinationLayout,
        previousInterruption: visibilityInterruption === undefined
          ? undefined
          : { interruption: visibilityInterruption, elapsedMs: previous.animationPlayTimeMs },
      });
      retargetTargetValue = targetValue;
    }

    if (
      visibilityInterruption === undefined &&
      previousTargetValue !== null &&
      threePaneScaffoldValuesEqual(previousTargetValue, targetValue) &&
      previousSnapshot !== undefined &&
      previous.renderedFrame !== undefined
    ) {
      const remeasureSource = createThreePaneScaffoldSeekingRemeasureSource(previousSnapshot);
      const remeasured = updateThreePaneScaffoldVisibilityInterruptionLayout({
        interruption: remeasureSource,
        renderedFrame: previous.renderedFrame,
        destinationLayout,
        elapsedMs: animationPlayTimeMs,
        progressFraction,
      });
      if (remeasured !== remeasureSource) {
        visibilityInterruption = remeasured;
        retargetTargetValue = targetValue;
      }
    }

    if (
      visibilityInterruption !== undefined &&
      previous.renderedFrame !== undefined &&
      retargetTargetValue !== null &&
      threePaneScaffoldValuesEqual(retargetTargetValue, targetValue)
    ) {
      visibilityInterruption = updateThreePaneScaffoldVisibilityInterruptionLayout({
        interruption: visibilityInterruption,
        renderedFrame: previous.renderedFrame,
        destinationLayout,
        elapsedMs: animationPlayTimeMs,
        progressFraction,
      });
      renderedFrame = sampleThreePaneScaffoldVisibilityInterruption(
        visibilityInterruption,
        animationPlayTimeMs,
        progressFraction,
      );
    }
  } else {
    visibilityInterruption = undefined;
    retargetTargetValue = null;
  }

  return {
    targetValue,
    transitionSnapshot,
    animationPlayTimeMs,
    initialValueAnimationsClearRevision,
    renderedFrame,
    visibilityInterruption,
    retargetTargetValue,
  };
}
