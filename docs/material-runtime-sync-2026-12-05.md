# Material runtime review — December 2026

Parent: [#479](https://github.com/giaokhoa/m3-ui/issues/479). Implementation: [#484](https://github.com/giaokhoa/m3-ui/issues/484), [PR #489](https://github.com/giaokhoa/m3-ui/pull/489).

This review reconciles the runtime candidates identified by the December Material audit. Three observable gaps require production changes: the current Material Web Slider track-icon capability, Tooltip caret clearance at rounded viewport corners, and a duplicate single-Slider accessible name exposed by the description probe. Public browser probes establish the remaining equivalences and the deliberate web adaptations below. React Aria retains interaction and overlay ownership.

## Reviewed sources and ownership

- AndroidX Compose Material3: [`b31421bc22fc24b2f987f9858e397c2d426ee1b8`](https://github.com/androidx/androidx/tree/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3).
- Material Web runtime/labs: [`7513f667486a2d37e089779d10ada87f6516e1ec`](https://github.com/material-components/material-web/tree/7513f667486a2d37e089779d10ada87f6516e1ec).
- Material Design published content: version `2026-12-01_23-50-07`, independently recorded by #483.
- Installed interaction owner: `react-aria-components` 1.21.1 and `react-aria` 3.52.1. Official [Slider](https://react-spectrum.adobe.com/react-aria/Slider.html) and [Tooltip](https://react-spectrum.adobe.com/react-aria/Tooltip.html) contracts were checked together with installed `useSlider`, `useSliderThumb`, and `calculatePosition` implementations.

Canonical immutable values remain in DTCG JSON. Style Dictionary compiles their public token and CSS projections. Component code contains only React composition, real caller overrides and geometry that depends on the rendered DOM. No interaction engine, static inline token bag or hand-edited generated output was added.

## Candidate dispositions

| Candidate | Primary change and observable requirement | Disposition and public evidence |
| --- | --- | --- |
| Slider track icon | Web [introduction](https://github.com/material-components/material-web/commit/75c02bf7a3a509a299437134ca52befaaa96be62) and [placement correction](https://github.com/material-components/material-web/commit/c6e9a66360b1fdac82970dfa5e168a9817b89a93): supported sizes, decorative icon roles, active/inactive placement and horizontal padding. | **Implemented.** `Slider.trackIcon` is restricted to horizontal medium/large/xLarge single sliders. `slider-track-icon.visual.spec.ts` checks dimensions, live fit, keyboard/pointer semantics, disabled behavior, RTL, theme roles, forced colors and one reviewed visual baseline. |
| Slider integer snapping | Compose [`29e4098`](https://github.com/androidx/androidx/commit/29e409886969a5cd476032a132c8d1463e2f75b7): discrete values must snap in the user's value space without floating-point remnants. | **Already equivalent through RAC.** A public drag with min 2, max 16 and step 1 emits every integer 3–16 exactly and commits 16. No snapping algorithm was added. |
| Overlapping range thumbs | Compose [`255418d`](https://github.com/androidx/androidx/commit/255418d18bf7a9f15d3512c0b765e6837bff7051): track taps can separate coincident thumbs after dragging one into the other. | **Already equivalent through RAC.** Public probes drag 50 past 80, then tap the track at 90 and 70; values become `[80,80]`, `[80,90]`, then `[70,90]`. Exactly two accessible slider inputs retain their individual bounds. |
| RangeSlider inside a horizontal scroller | Compose [`4a53a2b`](https://github.com/androidx/androidx/commit/4a53a2b71c25f6ba6c602b7304c64dfab5c14ac9): a thumb drag consumes the gesture instead of moving its parent. | **Already equivalent through RAC.** Actual touch events drag the upper thumb inside an overflow container; the value changes, the lower value stays 0 and parent `scrollLeft` stays 0. |
| Tooltip caret at viewport corners | Compose [`e173ca8`](https://github.com/androidx/androidx/commit/e173ca8210d6d9d95d7841896938535046953eae): use final placement and keep the caret between rounded corners. | **Fixed.** A measured boundary is supplied to RAC's existing `arrowBoundaryOffset`. Plain and rich tooltips pass all four corners on horizontal and vertical edges, custom shape and explicit-boundary probes. RAC still positions and flips the overlay and caret. |
| Wavy progress nonfinite values and mode changes | Compose [`acea2f5`](https://github.com/androidx/androidx/commit/acea2f5c1fbed47dd06e10a320162576e4cb1fd7): nonfinite progress selects native indeterminate mode, with native exit/rotation choreography. | **Explicit web adaptation retained.** `isIndeterminate` selects mode; invalid determinate values normalize to the minimum. Linear and circular wavy public probes verify finite geometry, ARIA values and repeated mode changes under normal and reduced motion. Native handoff choreography is not claimed. |
| Shape `full` / `none` and customization | Compose [`d4a5273`](https://github.com/androidx/androidx/commit/d4a527371ec809abc34b980c72f13f4bb64790c8): named full/none shapes are available to native theme customization. | **Existing web capability confirmed.** Canonical `ShapeFull`/`ShapeNone` and public `Surface.shape` render 9999px/0px; a caller's 10px shape and live 0px ↔ full changes work. A Kotlin theme registry does not require a second React shape architecture. |
| Adaptive Saver restore order | Compose [`6e86449`](https://github.com/androidx/androidx/commit/6e86449ff65a47429a1ce665b995dde5d76cf915): restore drag ranges before dependent native resize state/size. | **Native-only.** This React implementation has no Compose `Saver` or matching restore sequence. No web behavioral change is inferred. |
| Adaptive horizontal-order internalization | Compose [`eb75537`](https://github.com/androidx/androidx/commit/eb7553742cbea8cdcfa4d7049885531aef710dc1): native pane-order implementation APIs become internal. | **Native API maintenance.** Keep the established React API; this change does not require a layout redesign or API removal. |
| TextField live prefix/suffix/placeholder | Compose [`0ae38d2`](https://github.com/androidx/androidx/commit/0ae38d2fd8b56994b460409b11d1b2700058a8e6): adornments and placeholder can become present after initial composition. | **Already equivalent.** Filled and outlined public fields show, remove and show all three props while focused. Browser probes check actual opacity, retained focus/value and transparent outlined background. |
| ButtonGroup adjacent contraction | Web [`37aa14b`](https://github.com/material-components/material-web/commit/37aa14b843dcaeb3a46f898679fa6fcd109b1905): the pressed item expands and adjacent items contract according to its growth. | **Already equivalent.** Existing `distributePressedWidths` clamps compression; existing public browser tests verify middle/edge press, stable total width and restoration after release, including reduced motion. No second press engine was added. |

The public probes are in [`material-runtime.visual.spec.ts`](../apps/storybook/visual/material-runtime.visual.spec.ts), [`slider-track-icon.visual.spec.ts`](../apps/storybook/visual/slider-track-icon.visual.spec.ts), and the existing [`button-group.visual.spec.ts`](../apps/storybook/visual/button-group.visual.spec.ts). Their fixtures use exported UI components in [`MaterialRuntime.stories.tsx`](../apps/storybook/stories/MaterialRuntime.stories.tsx) and [`Slider.stories.tsx`](../apps/storybook/stories/Slider.stories.tsx).

### Slider icon contract and evidence

The current labs files were read at the exact reviewed revision: [`slider-element.ts`](https://github.com/material-components/material-web/blob/7513f667486a2d37e089779d10ada87f6516e1ec/labs/gb/components/slider/slider-element.ts), [`slider.ts`](https://github.com/material-components/material-web/blob/7513f667486a2d37e089779d10ada87f6516e1ec/labs/gb/components/slider/slider.ts), [`slider.scss`](https://github.com/material-components/material-web/blob/7513f667486a2d37e089779d10ada87f6516e1ec/labs/gb/components/slider/slider.scss), and [`_slider-tokens.scss`](https://github.com/material-components/material-web/blob/7513f667486a2d37e089779d10ada87f6516e1ec/labs/gb/components/slider/_slider-tokens.scss). Their SHA-256 hashes, introduction/fix revisions and resolved contract are recorded in [`slider-track-icon-resolution-2026-12-05.json`](../packages/tokens/audit/slider-track-icon-resolution-2026-12-05.json).

The accepted public contract was recorded in #484 before implementation:

- `trackIcon?: ReactNode` exists only on the single `Slider` API. It renders for horizontal medium, large and xLarge sizes. Unsupported small/xSmall and vertical combinations omit the decoration; `RangeSlider` has no `trackIcon` prop. Centered-track variants are not introduced.
- The icon is decorative: `aria-hidden`, inert, absent from accessible naming and outside sequential keyboard focus. Pointer events reach RAC's existing track/thumb target. Disabled state preserves the documented icon roles while normal disabled track/handle paints continue to apply.
- Icon size is 24/24/32px. Horizontal padding is 10px on each side. The historical 6/6/8px `iconPadding` size anatomy is preserved; it is not reused as the newer labs horizontal inset.
- Active placement uses `onPrimary`; inactive placement uses `onSurfaceVariant`. The icon remains at logical track start only when the actual painted active segment fits the icon plus both insets. Otherwise it moves past the handle to the inactive track. Logical insets mirror in RTL. ResizeObserver tracks rendered fit when value, width, size or the live thumb gap changes.
- New role aliases and horizontal padding live in `slider-web-current.json`; the existing size tokens supply icon dimensions. Style Dictionary emits the CSS variables. Forced-colors styling uses HighlightText on the active Highlight track, and Canvas on inactive CanvasText or disabled GrayText tracks. A rendered-paint probe checks that the icon remains distinct from its track in each case.

The old [`slider-track-icon-parity.json`](../packages/tokens/audit/slider-track-icon-parity.json) remains an immutable historical audit. Its conclusion was correct for the pinned Compose-only/sample evidence available to #337. The dated resolution records the later concrete Material Web contract without rewriting that historical decision or pretending its source pin is current.

The first public icon probe failed because no icon existed. After rendering was introduced, the short-active-track probe failed because the icon overlapped the handle. The measured-fit implementation made both probes pass. A resize probe verifies relocation at a fixed value, so placement cannot accidentally depend on value changes alone. The reviewed screenshot covers active and short tracks, supported sizes, disabled state and RTL.

### Slider interaction diagnosis

The overlap probe initially used a 200px track, where the intended 90% tap was still inside RAC's 48px thumb hit target. The same result reproduced without a preceding overlap drag. Enlarging the public fixture to 720px made the tap hit the track, matching the upstream scenario; the existing RAC behavior then passed. This was a fixture ambiguity, not a reason to replace the thumb-selection engine.

The integer probe verifies the emitted `onChange` values and final `onChangeEnd`, not a copied snapping helper. The scroller probe sends real touch start/move/end events to the visible thumb and observes both slider values and parent scroll position. The overlap probe also confirms two accessible inputs, addressing the public observable concern in Compose's [duplicate-node correction](https://github.com/androidx/androidx/commit/42d3c3fa60cda76105efd57e61741c804fb1d153).

### Tooltip boundary correction

The failing browser case had a plain-tooltip surface beginning at x=12 with a 4px radius and its caret also beginning at x=12. The overlay stayed inside the viewport, but the caret entered its rounded corner. The existing RAC default boundary was zero.

The fix reads the rendered CSS corner radii and supplies the appropriate exclusion to `arrowBoundaryOffset`. It handles resolved percentage/elliptical radii and CSS's shared scaling of oversized corners. If a complex radius cannot be resolved numerically, the conservative fallback centers the caret. The caller's existing explicit `arrowBoundaryOffset` remains authoritative.

Installed RAC positioning uses the arrow's physical width for both axes. Material's side triangle is 8px wide and 16px tall, so the supplied vertical-edge boundary includes the remaining half extent. A side-placement regression reproduced this mismatch before the correction. No caret coordinate, viewport collision, focus, hover or dismissal algorithm was copied from RAC. All observers disconnect on unmount.

### Wavy progress and native state adaptations

The explicit web mode contract is retained to avoid changing valid existing callers: `isIndeterminate` controls unknown progress, and NaN/infinite determinate values normalize to the caller's minimum. For a custom 10–20 range, the probes verify minimum 10, known value 15 and complete value 20; indeterminate mode omits `aria-valuenow`. Both wavy renderers preserve finite SVG attributes and drawable geometry through repeated mode changes. SVGs remain decorative and reduced motion removes animation nodes.

Compose's implicit nonfinite mode selection and native linear tail-exit/circular rotation handoff are not advertised as implemented. These are documented web adaptations in the component README. Likewise, Android configuration-change restoration for Tooltip state or ButtonGroup overflow does not establish a missing React `SavedState`/`Saver` API. Existing RAC controlled/uncontrolled state and overlay behavior remain in place.

## Accessible-description web adaptation and naming correction

Material Web [`9d2f79851caecf1120a352854a733b8bcec3b7e6`](https://github.com/material-components/material-web/commit/9d2f79851caecf1120a352854a733b8bcec3b7e6) forwards direct `aria-description` to focusable elements. The parent review found that installed React Aria 3.52.1 / RAC 1.21.1 omit that attribute from their public labeling interface and filter it: the parent's SSR probe did not retain direct `aria-description` on Button, IconButton, Checkbox, Switch, Slider or TextField.

The parent SSR probe results are preserved here as an evidence summary (the generated RAC IDs are intentionally omitted):

| Public control | Native semantic host | Direct `aria-description` retained | Supplied `aria-describedby="control-detail"` retained |
| --- | --- | --- | --- |
| Button | `button` | No | Yes |
| IconButton | `button` | No | Yes |
| Checkbox | `input[type=checkbox]` | No | Yes, alongside RAC references |
| Switch | `input[role=switch]` | No | Yes, alongside RAC references |
| Slider | `input[type=range]` | No | Yes |
| TextField default multiline variant | `textarea` | No | Yes, alongside RAC references |

The accepted web adaptation is the existing public `aria-describedby` contract. The parent's SSR probe confirmed references reach the native controls. The public browser fixture verifies exact accessible descriptions on Button, IconButton, Checkbox, Switch, Slider, both RangeSlider thumbs, and TextField input/textarea. Changing the referenced text updates the description; removing and restoring the reference removes and restores it. Visible/accessibility labels stay intact, and TextField supporting text composes with the external description and remains after its removal. This PR does **not** claim direct-attribute parity or introduce direct `aria-description` forwarding.

That exact-name probe also reproduced a local adapter bug: `<Slider aria-label="Playback volume">` exposed `Playback volume Playback volume`. `thumbLabel` supplied the root name again even though RAC already included it through `aria-labelledby`. After recording the verified scope in #484 and #479, the adapter stopped supplying a redundant single-thumb label. The tests independently require `Playback volume` and the visible-label case `Media position` exactly once. Explicit single-thumb labels still combine with the group name (`Fine adjustment Playback speed`), RangeSlider labels retain their existing thumb/group composition, and every description reference remains intact. No RAC private children or accessibility engine were copied.

## Validation and integration boundary

Focused verification covers canonical token validation/build, the three Slider token tests, UI build, UI/Storybook typechecks, Tooltip/ProgressIndicator/ButtonGroup unit tests, and browser suites for the new runtime/icon contracts plus existing Slider, Tooltip, ProgressIndicator and ButtonGroup behavior. The only new golden is `slider-track-icons.png`; it was visually reviewed. Existing screenshot baselines are not regenerated by this runtime lane.

Results before parent integration:

- Canonical validation, token build and UI build: passed.
- Slider CSS/size/historical-resolution token tests: 9/9 passed.
- UI and Storybook TypeScript checks: passed.
- Tooltip, ProgressIndicator and ButtonGroup unit tests: 14/14 passed.
- Initial focused browser matrix: 71/71 passed. After the naming correction, the complete new-runtime plus Slider/icon subset passed 29/29, including the added description test. The final icon-only suite passed 8/8 after forced-color paint was hardened. These runs cover 72 distinct browser tests without rerunning unrelated suites.
- `git diff --check`: clean.

Switch and ScrollField/TimePicker are owned by #481 and #482. Global source repinning and typography are owned by #480; freshness is #483. BottomSheet's separately discovered anchor change is outside this child. The parent integrates those branches and performs full CI, the complete visual matrix and independent Standards/Spec review before the initiative is ready.
