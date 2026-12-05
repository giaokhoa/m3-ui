# BottomSheet current Material partial-anchor contract

Parent: [#479](https://github.com/giaokhoa/m3-ui/issues/479) · Implementation: [#490](https://github.com/giaokhoa/m3-ui/issues/490) · PR: [#491](https://github.com/giaokhoa/m3-ui/pull/491)

## Source and baseline finding

AndroidX commit [02b1dbcaeba872cf5c0f92b5e8eac799c3733431](https://github.com/androidx/androidx/commit/02b1dbcaeba872cf5c0f92b5e8eac799c3733431), included in reviewed core `b31421bc22fc24b2f987f9858e397c2d426ee1b8`, changes `BottomSheet.kt`'s deterministic partial anchor to expose `min(viewportHeight / 2, sheetHeight / 2)`. It requires nonzero sheet height and removes the short-sheet promotion to `Expanded`. The release note describes short sheets requiring two Android Back actions under the previous converged-anchor behavior. The deterministic flag is enabled by default; deprecated Kotlin factories retain their separate legacy behavior.

At implementation base `ec346dd374ceec8a723bccea32d22238e9842cb0`, the web implementation still exposed `min(viewportHeight / 2, sheetHeight)` and promoted coincident partial/expanded anchors. A 200px sheet in an 800px container was fully visible and reported `Expanded`.

## Implemented behavior

`SheetState` and `BottomSheet` retain ownership of live measurements and anchors. The default now follows these independently worked source examples:

| Viewport height | Measured sheet height | Partial visible height | Partial offset | Expanded offset |
| --- | --- | --- | --- | --- |
| 800px | 200px | 100px | 700px | 600px |
| 800px | 600px | 300px | 500px | 200px |
| 800px | 1200px | 400px | 400px | 0px |
| 800px | 0px | No partial anchor | Absent | Absent |

The browser still caps the rendered sheet to its containing block. The oversized-content unit case independently verifies the anchor function's viewport cap.

A valid partial state remains partial as content or container dimensions change. Reconciliation acts only when the current anchor disappears. It selects an enabled available fallback and routes the change through the existing `confirmValueChange` boundary. If an empty persistent sheet has no available fallback, its requested state is retained until content returns. A caller veto likewise remains authoritative.

State changes trigger fresh measurement before reconciliation. The browser regression demonstrated why this matters: after an already measured sheet became empty, a later `show()` previously restored `PartiallyExpanded` without an anchor. The corrected lifecycle keeps that empty sheet hidden when permitted and accepts a content-and-open update made in the same React event.

## Explicit web adaptations

- `partialExpandedHeight` remains an explicit visible-height override, clamped to the measured sheet and viewport. It does not acquire the generic half-content default.
- `BottomSheetScaffold` still passes its explicit peek height through that override. Its 56px default, custom peek heights, reserved body space, and snackbar placement remain the existing contract.
- When an explicit peek and expanded offset coincide, measurement and a stationary release preserve the selected logical state. A moving drag advances between distinct positions without adding a duplicate stop.
- The public supplied `SheetState`, enabled values, confirmation callback, and imperative methods remain the web control boundary. No deprecated Kotlin factory or feature-flag API is added.
- React Aria continues to own modal focus, portal placement, scroll locking, Escape/outside interaction, and focus restoration. The short-modal proof uses one Escape action as the existing browser dismissal contract; it does not implement Android Back handling.
- Anchor arithmetic depends on measured content and viewport dimensions. It remains runtime behavior and introduces no canonical token, generated CSS, elevation, or gesture-engine change.

## Regression evidence

The accepted seams were the exported sheet state/anchor boundary and rendered public BottomSheet/ModalBottomSheet/BottomSheetScaffold behavior.

Observed red-to-green cycles:

1. The 800px/200px example failed with partial offset 600px instead of 700px; corrected default arithmetic passed.
2. Empty content incorrectly retained a partial anchor at 800px; excluding the zero-height partial anchor passed.
3. A removed partial anchor failed to reconcile through the confirmation callback; available enabled fallback selection passed.
4. A stationary release at an explicit full-height peek changed the state to `Expanded`; preserving the selected coincident state passed.
5. The real browser empty-content → `show()` case restored `PartiallyExpanded` without an anchor; remeasurement on state changes passed.

Focused unit coverage includes short/tall/oversized/empty geometry, explicit peek height, removed anchors, confirmation veto, persistent empty content, enabled values, drag thresholds, coincident offsets, and existing elevation/default/scaffold metrics. Browser coverage includes real pointer settling, short-sheet handle actions, content/container resize, explicit peeks, supplied controllers, empty-content recovery, short-modal single Escape dismissal and veto, focus restoration, and the existing scaffold contracts.

The focused package run passed 21 tests across `SheetState.test.ts`, `BottomSheet.defaults.test.ts`, and `BottomSheetScaffold.test.ts`. All 27 focused Chromium tests passed across `bottom-sheet-anchors.visual.spec.ts`, `bottom-sheet.visual.spec.ts`, and `bottom-sheet-scaffold.visual.spec.ts`; the seven new cases also enforced a clean browser runtime-error guard. The token prerequisite build, UI package build, UI typecheck, and Storybook typecheck passed. The parent initiative owns the complete integrated CI and independent Standards/Spec review before merge.
