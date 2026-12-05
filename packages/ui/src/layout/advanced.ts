// Generated from scripts/public-exports.mjs. Edit the named allowlist, then run exports:generate.
// advanced interface; client boundary emitted in the package build.
export {
  defaultDragToResizeAnimation,
  DockedEdge,
  DragToResizeState,
  DragToResizeValue,
} from './adaptive/dragToResizeState';
export type {
  DragToResizeAnimation,
  DragToResizeAnimationContext,
  DragToResizeMeasurement,
  DragToResizeSize,
  DragToResizeStateOptions,
} from './adaptive/dragToResizeState';
export type {
  LevitatedPaneCustomAlignment,
  LevitatedPaneOffset,
  LevitatedPaneSize,
} from './adaptive/levitatedPaneAlignment';
export {
  defaultPaneExpansionAnimation,
  PaneExpansionAnchor,
  PaneExpansionState,
  PaneExpansionUnspecified,
} from './adaptive/paneExpansionState';
export type {
  PaneExpansionAnimation,
  PaneExpansionAnimationContext,
  PaneExpansionLayoutState,
  PaneExpansionPersistentData,
  PaneExpansionStateOptions,
} from './adaptive/paneExpansionState';
export {
  getPaneExpansionStateKey,
  PaneExpansionStateKey,
  paneExpansionStateKeyEquals,
} from './adaptive/paneExpansionStateKey';
export type {
  PaneExpansionStateKeyProvider,
} from './adaptive/paneExpansionStateKey';
export {
  calculateHiddenPaneCurrentLeft,
  calculateHidingPaneTargetLeft,
  calculatePaneMotionType,
  calculateSlideInFromLeftOffset,
  calculateSlideInFromRightOffset,
  calculateSlideOutToLeftOffset,
  calculateSlideOutToRightOffset,
  calculateThreePaneMotion,
  PaneMotion,
  PaneMotionDefaults,
  ThreePaneMotion,
} from './adaptive/paneMotion';
export type {
  PaneMotionData,
  PaneMotionPoint,
  PaneMotionSize,
  PaneMotionType,
} from './adaptive/paneMotion';
export {
  calculatePaneMotionDelayedSpringDurationMs,
  calculatePaneMotionSpringDurationMs,
  calculatePaneMotionVectorSpringDurationMs,
  PaneMotionDefaultDisplacementThreshold,
  samplePaneMotionDelayedSpringAtPlayTime,
  samplePaneMotionDelayedVectorSpringAtPlayTime,
  samplePaneMotionSpring,
  samplePaneMotionVectorSpringAtPlayTime,
  samplePaneMotionVectorSpringAtProgress,
} from './adaptive/paneMotionSpring';
export {
  calculatePaneScaffoldDirective,
  calculatePaneScaffoldDirectiveWithTwoPanesOnMediumWidth,
  calculateWindowAdaptiveInfo,
  defaultPaneScaffoldDirective,
  defaultWindowPosture,
  paneScaffoldTokens,
} from './adaptive/paneScaffoldDirective';
export type {
  HingePolicy,
  LayoutBounds,
  PaneScaffoldDirective,
} from './adaptive/paneScaffoldDirective';
export type {
  PaneScaffoldRole,
} from './adaptive/paneScaffoldRole';
export {
  calculateThreePaneScaffoldValue,
  calculateThreePaneScaffoldValueFromDirective,
  getPaneAdaptedValue,
  hasLevitatedPaneWithScrim,
  isPaneInteractable,
  listDetailPaneScaffoldAdaptStrategies,
  listDetailPaneScaffoldOrder,
  ListDetailPaneScaffoldRole,
  PaneAdaptedValue,
  PaneAdaptStrategy,
  PaneAlignment,
  supportingPaneScaffoldAdaptStrategies,
  supportingPaneScaffoldOrder,
  SupportingPaneScaffoldRole,
  threePaneScaffoldDefaultAdaptStrategies,
  ThreePaneScaffoldRole,
} from './adaptive/threePaneScaffold';
export type {
  HidePaneAdaptStrategy,
  LevitatedPaneAlignment,
  LevitatedPaneAlignmentPreset,
  LevitatedPaneScrimContent,
  LevitatePaneAdaptStrategy,
  LevitatePaneAdaptStrategyOptions,
  ReflowPaneAdaptStrategy,
  ThreePaneScaffoldAdaptStrategies,
  ThreePaneScaffoldDestinationItem,
  ThreePaneScaffoldHorizontalOrder,
  ThreePaneScaffoldValue,
} from './adaptive/threePaneScaffold';
export {
  BackNavigationBehavior,
  createListDetailPaneScaffoldNavigator,
  createSupportingPaneScaffoldNavigator,
  ThreePaneScaffoldNavigator,
} from './adaptive/threePaneScaffoldNavigator';
export type {
  PanePredictiveBackEvent,
  PanePredictiveBackSource,
  ThreePaneScaffoldNavigatorOptions,
  ThreePaneScaffoldNavigatorSnapshot,
} from './adaptive/threePaneScaffoldNavigator';
export {
  defaultThreePaneScaffoldProgressAnimation,
  MutableThreePaneScaffoldState,
  threePaneScaffoldValuesEqual,
} from './adaptive/threePaneScaffoldState';
export type {
  MutableThreePaneScaffoldStateOptions,
  ThreePaneScaffoldAnimateOptions,
  ThreePaneScaffoldProgressAnimation,
  ThreePaneScaffoldProgressAnimationContext,
  ThreePaneScaffoldRunningTimeline,
  ThreePaneScaffoldState,
  ThreePaneScaffoldStateSnapshot,
  ThreePaneScaffoldTransitionDurationResolver,
  ThreePaneScaffoldTransitionSource,
} from './adaptive/threePaneScaffoldState';
export {
  usePaneExpansionState,
} from './adaptive/usePaneExpansionState';
export type {
  UsePaneExpansionStateOptions,
} from './adaptive/usePaneExpansionState';
export {
  calculateWindowHeightSizeClass,
  calculateWindowSizeClass,
  calculateWindowWidthSizeClass,
  windowSizeClassBreakpoints,
} from './adaptive/windowSizeClass';
export {
  NavigableListDetailPaneScaffold,
} from './components/ListDetailPaneScaffold/NavigableListDetailPaneScaffold';
export type {
  NavigableListDetailPaneScaffoldProps,
} from './components/ListDetailPaneScaffold/NavigableListDetailPaneScaffold';
export {
  calculateNavigationSuiteType,
} from './components/NavigationSuiteScaffold/NavigationSuiteScaffold';
export {
  NavigationSuiteScaffoldState,
} from './components/NavigationSuiteScaffold/NavigationSuiteScaffoldState';
export {
  scaffoldDefaultContentWindowInsets,
} from './components/Scaffold/Scaffold';
export {
  NavigableSupportingPaneScaffold,
} from './components/SupportingPaneScaffold/NavigableSupportingPaneScaffold';
export type {
  NavigableSupportingPaneScaffoldProps,
} from './components/SupportingPaneScaffold/NavigableSupportingPaneScaffold';
export {
  defaultDragToResizeHandleAriaStrings,
  getDragToResizeHandleAriaState,
} from './components/ThreePaneScaffold/dragToResizeSemantics';
export type {
  DragToResizeHandleAriaStrings,
} from './components/ThreePaneScaffold/dragToResizeSemantics';
export {
  calculateLevitatedPanePlacement,
} from './components/ThreePaneScaffold/LevitatedPane.layout';
export type {
  LevitatedPaneLayoutOptions,
} from './components/ThreePaneScaffold/LevitatedPane.layout';
export {
  LevitatedPaneScrim,
  LevitatedPaneScrimDefaults,
} from './components/ThreePaneScaffold/LevitatedPaneScrim';
export type {
  LevitatedPaneScrimProps,
} from './components/ThreePaneScaffold/LevitatedPaneScrim';
export {
  defaultPaneExpansionHandleAriaStrings,
  describePaneExpansionAnchor,
  getPaneExpansionHandleAriaState,
} from './components/ThreePaneScaffold/paneExpansionSemantics';
export type {
  PaneExpansionHandleAriaStrings,
} from './components/ThreePaneScaffold/paneExpansionSemantics';
export {
  applyPaneMargins,
} from './components/ThreePaneScaffold/paneMargins';
export type {
  PaneMarginInsetBounds,
  PaneMargins,
} from './components/ThreePaneScaffold/paneMargins';
export {
  calculateThreePaneScaffoldTransitionDurationWithSpecs,
  calculateThreePaneScaffoldTransitionFrameWithSpecs,
} from './components/ThreePaneScaffold/paneTransitions';
export type {
  PaneBoundsTransitionSpec,
  PaneTransitionEasing,
  PaneTransitionSpec,
  PaneTransitionSpecs,
  PaneTransitionVisualContext,
  PaneTransitionVisualState,
  PaneTransitionVisualStateResolver,
  PaneVisibilityTransitionSpec,
} from './components/ThreePaneScaffold/paneTransitions';
export {
  preferredPaneSizeProportion,
  resolvePanePreferredSize,
} from './components/ThreePaneScaffold/preferredPaneSize';
export type {
  PanePreferredSize,
  PanePreferredSizeProportion,
} from './components/ThreePaneScaffold/preferredPaneSize';
export {
  calculateThreePaneScaffoldLayout,
} from './components/ThreePaneScaffold/ThreePaneScaffold.layout';
export type {
  PanePlacement,
  ThreePaneScaffoldLayout,
  ThreePaneScaffoldLayoutOptions,
} from './components/ThreePaneScaffold/ThreePaneScaffold.layout';
export {
  ThreePaneScaffold,
} from './components/ThreePaneScaffold/ThreePaneScaffold';
export type {
  LevitatedPaneDragHandle,
  ThreePaneScaffoldProps,
} from './components/ThreePaneScaffold/ThreePaneScaffold';
