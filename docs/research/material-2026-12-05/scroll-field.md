# ScrollField and TimePicker synchronization

Parent: #479. Implementation: #482 / PR #488. Baseline: `279a9c6930de5b9cd52365d4a417a556ee207a0e`.

## Source contract

AndroidX [a7db202](https://github.com/androidx/androidx/commit/a7db202ce7d64e5a4c39624e4f82f150cc3ac66b) separates ScrollField's fixed item pitch from container height. Current [ScrollField.kt](https://github.com/androidx/androidx/blob/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ScrollField.kt) defines a 120dp default frame and 52dp item pitch. Its stated 16dp visual text gap is a result of that pitch and typography, not an additional layout gap. Taller containers reveal more items. Content can extend beyond its slot while the viewport clips its edges.

Current [TimePicker.kt](https://github.com/androidx/androidx/blob/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TimePicker.kt) makes an important distinction:

| Consumer | Height | Pitch | Trigger |
| --- | ---: | ---: | --- |
| ScrollField | 120px | 52px | Default |
| Contained TimeScroll | 120px | 52px | No side toggle |
| Uncontained TimeScroll | 136px | 60px | Optional side toggle |

The web baseline had a 200px ScrollField frame and derived both CSS placement and hit calculations from height / 3. Contained TimeScroll happened to use 120px but therefore had a 40px pitch. Changing only the frame height would leave both consumer picking and custom heights incorrect.

## Implementation decisions

Canonical DTCG owns immutable dimensions and semantic defaults. The new ScrollField Style Dictionary adapter emits its frame, pitch, typography, shape, colors, disabled composites and motion into the existing component CSS pipeline. TimePicker adds only the five values needed for its uncontained composition. No upstream file is a build input and no generated artifact is hand-edited.

React measures each rendered slot for pointer/wheel arithmetic. It refreshes that measurement at gesture start because CSS zoom does not reliably notify ResizeObserver. Live drag offsets are converted from viewport coordinates back to CSS coordinates. The container controls only the size of a bounded virtual window with overscan; collection length does not expand the DOM.

The controlled index remains authoritative when a consumer rejects a change. Pointer drag suppresses the subsequent click; ordinary click selection produces one proposal while preserving the caller's click handler. Disabled transitions cancel queued wheel and active pointer work. Cancelled/lost pointer capture restores the center without committing.

React's delegated wheel listener is passive. A scoped non-passive listener at the element's native event root cancels only events consumed by this ScrollField after React callbacks run. That prevents a selection gesture from also moving a surrounding scroll container while preserving disabled and caller-cancelled behavior.

The existing spinbutton accessibility contract remains the public seam. Visual rows remain hidden from accessibility so a wheel does not expose duplicate items or frame-by-frame announcements.

TimePicker's hour/minute selectors now form one labeled React Aria radio group, separate from AM/PM. The implementation was checked against [current official RadioGroup documentation](https://react-aria.adobe.com/RadioGroup) and installed `react-aria-components@1.21.1` declarations. The existing supported `Radio` API owns native selection, keyboard, focus and press behavior. Group/option names use provider messages and localized numeric values.

The optional `TimeScroll.toggle` slot is the minimal API necessary to represent the reviewed uncontained layout. Issue #482 was updated with that scope before implementation. The caller owns mode switching and controlled time; no extra input implementation or TimeInput API was added.

## Red-to-green evidence

| Public contract | Failure reproduced before the fix | Verified outcome |
| --- | --- | --- |
| Default frame | 200px instead of 120px | 120px, centered selection and partial neighbors |
| Independent pitch | Container-derived slots | 52px in default and 360px custom frames |
| Rejected controlled proposals | Repeated ArrowDown proposed 2 then 3 while value stayed 1 | Repeated proposals stay at 2; click emits once |
| Disabled during wheel settle | Queued selection still changed 2 to 3 | Pending action cancelled; value remains 2 |
| CSS zoom | One rendered-slot drag advanced two items | Picking and preview use measured scale |
| Surrounding scroll container | Wheel selected an item and scrolled parent 52px | Selection leaves parent scroll position unchanged |
| Native click callback | Pointer-up rerender removed the target before click dispatch | Native click commits one selection and preserves the caller callback |
| Hour/minute grouping | Named radio group absent | Two named options, checked state, one tab stop and arrow navigation |
| Uncontained TimeScroll | 120px frame instead of 136px | 136px/60px while contained remains 120px/52px |

Additional browser proofs cover custom oversized content, bounded virtualization, pointer cancellation, line-mode wheel input, controlled external selection, 12/24-hour mode, RTL/Arabic locale, disabled toggle composition, reduced motion, shared Ripple, and existing TimeInput/dial behavior.

## Verification and integration

- Canonical token validation: 4,220 tokens in this isolated child branch.
- Focused ScrollField/TimePicker unit tests: 9 passed.
- UI and Storybook typechecks/builds: passed.
- Geometry/interaction run before the final integration cases: 39 passed.
- Uncontained consumer tests: 8 passed.
- Zoom, wheel-container, line-mode wheel, controlled selector and provider-locale cases: 5 passed.
- Final combined affected browser run: 49 passed. After final native-click correction, 7 targeted click/drag/cancellation/custom-height/zoom cases passed. Default ScrollField, standard TimePicker, and uncontained LTR/RTL screenshots were visually inspected.
- Token tests: 233 passed; the single provenance failure is the expected dependency on #480's global Compose pin update. This branch cites b31421bc while the isolated baseline registry still cites 059f5aff. The gate remains unchanged and must pass after integration.

Root coordinates the global source revision and typography changes, integrated CI, and independent mattpocock Standards/Spec review. This child PR closes #482 only; it does not close parent #479 or merge itself.
