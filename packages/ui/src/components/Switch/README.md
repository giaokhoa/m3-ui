# Switch parity notes

The React Switch follows the Material 3 Compose visual and selection contract while React Aria Components owns native switch semantics, controlled/uncontrolled state, form behavior, keyboard interaction and normalized press events.

## Pinned AndroidX baseline

- Repository: `https://android.googlesource.com/platform/frameworks/support`
- Revision: `b31421bc22fc24b2f987f9858e397c2d426ee1b8`
- Module: `compose/material3/material3`
- [Drag and animated press change](https://github.com/androidx/androidx/commit/fe454c7f8a2b54027679854b6238683a4f81a555)
- [Click handling and animation reversal correction](https://github.com/androidx/androidx/commit/02d69c659693e30564c4cd13b22c86e48ff11dd0)

### Source files

- `src/commonMain/kotlin/androidx/compose/material3/Switch.kt`
- `src/commonMain/kotlin/androidx/compose/material3/tokens/SwitchTokens.kt`
- `src/androidDeviceTest/kotlin/androidx/compose/material3/SwitchTest.kt`
- `src/androidDeviceTest/kotlin/androidx/compose/material3/SwitchScreenshotTest.kt`

## Geometry and motion

| Part / state | Geometry |
| --- | --- |
| Track | 52 × 32px, full shape, 2px outline |
| Interactive minimum | 48px; the default visual slot is 52 × 48px |
| Thumb state layer | 40px |
| Unchecked thumb | 16px; 24px when it contains content |
| Checked thumb | 24px |
| Pressed or dragged thumb | 28px |
| Thumb content guidance | 16px |
| Thumb centers | 16px unchecked and 36px checked from inline start |
| Thumb travel | 20px |

These centers produce unchecked offsets of 8px without content or 4px with content, a checked offset of 24px, and pressed offsets of 2px / 22px. CSS positions the center independently of the animated thumb size, matching the current `ThumbNode` measurement contract. Logical positioning mirrors `placeRelative` in RTL, including the centered state layer.

Entering and leaving a press, changing selection, and settling a released/canceled drag use generated standard `FastSpatial` timing. Pointer position follows a recognized drag immediately while thumb size continues animating. A new click does not wait for an existing transition to finish; reversing a controlled selection redirects the CSS transition from its currently painted position. `UIProvider` reduced motion removes interpolation while retaining the same final geometry and feedback. Explicit `full` preserves Material timing.

`SwitchColors` resolves track/thumb/border/icon colors only from `enabled × checked`. Generated hover/focus/pressed handle and track colors are not promoted into runtime behavior because `SwitchImpl` does not consume those generated interaction colors. Disabled token colors and opacity are composited over the active `surface` role rather than transparency.

## Dragging and React Aria ownership

Dragging begins on the visual switch slot. The adjacent label retains normal click behavior. The adapter measures the currently painted thumb and track, follows the active primary pointer horizontally, clamps to the two endpoints and captures the pointer once a drag is recognized. It commits through RAC's public render-prop `ToggleState` only when the resulting selection differs from the current authoritative value. The following browser click is canceled so the drag produces one selection request.

Releasing returns geometry to RAC's authoritative selection. This also rolls back a rejected controlled update when the parent does not render again. Pointer cancellation, lost capture, window blur, disabling or making the switch read-only abort the drag without a selection change. Listener and capture cleanup are scoped to the active gesture and unmount. Keyboard and form operations continue through the existing native input.

The official React Aria skill and current [Switch](https://react-aria.adobe.com/Switch) / [useMove](https://react-aria.adobe.com/useMove) capabilities were checked against installed RAC 1.21.1 and React Aria 3.52.1. RAC already supplies the semantic host and selection state. `useMove` does not distinguish pointer cancellation from successful release in `onMoveEnd` and stops pointer-down propagation from a visual child to its semantic parent. The small `SwitchDragArea` therefore owns measured drag geometry and click arbitration only; it does not implement a second press, hover, focus or keyboard engine.

## Ripple and focus

The thumb owns the normal unbounded Material indication with a fixed 20px radius / 40px state-layer diameter. Shared Ripple consumes RAC's current hover/focus state and normalized PressEvents. Simultaneous states follow the repository's web precedence, `disabled > pressed > hovered > focused > default`.

With `ThemeProvider rippleFocus="inset-ring"`, focus indication moves to the full 52 × 32px track. Hover and press indication stay on the thumb. Drag recognition does not create separate synthetic press events; RAC ends its existing press when it observes the canceled post-drag click or pointer cancellation.

## Intentional web translations

- RAC `Switch` provides `role="switch"`, controlled/uncontrolled selection, keyboard interaction, form naming, native reset and the hidden input. Its API and semantic host remain unchanged.
- Visible `children` are a web convenience label; Compose `Switch` does not render adjacent text. `thumbContent` inherits the Material icon color inside the aria-hidden visual control.
- RAC `isReadOnly` maps the no-change capability of Compose `onCheckedChange = null` while retaining native semantics and the normal 52 × 48px web interaction layout.
- Drag recognition uses 4 CSS pixels of web gesture slop; vertical touch panning remains available. Release chooses the nearest endpoint at the halfway position. Native Android fling velocity/gesture physics are not ported into a second web gesture framework.
- `LocalMinimumInteractiveComponentSize` has no public ThemeProvider equivalent yet.
- Standard Compose springs are sampled into CSS `linear()` curves; custom runtime MotionScheme instances are not dynamically translated.

## Verification

Unit coverage locks generated geometry, theme-role mappings, surface compositing and FastSpatial timing. Public Storybook/Chromium tests cover pointer and keyboard toggling; mouse and touch dragging; cancellation and vertical page panning; both endpoints; one change callback; controlled acceptance/rejection without a rerender; uncontrolled native form values and reset; clicks during settling; external reversal during animation; changing disabled/read-only state; RTL geometry and state-layer centering; and automatic, reduced and explicit full motion. Existing geometry, disabled color, thumb content and opacity/inset-focus checks remain in place.

The source decision and red/green evidence are recorded in `docs/research/material-2026-12-05/switch.md`. Integrated screenshots and the final independent review are tracked by parent #479.
