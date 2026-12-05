# ScrollField and TimePicker synchronization

Parent: #479. Implementation: #482 / PR #488. Original baseline: `279a9c6930de5b9cd52365d4a417a556ee207a0e`. The follow-up below includes the reviewed token/Switch stack and its strict drift-registry fix through merge `e65c2b998bd11faac8e25209c6aa9ffecf658c92`.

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

Canonical DTCG owns immutable dimensions and semantic defaults. The new ScrollField Style Dictionary adapter emits its frame, pitch, typography, shape, colors, disabled composites and motion into the existing component CSS pipeline. TimePicker adds the five values needed for its uncontained composition and the period-label padding/minimum size reviewed below. No upstream file is a build input and no generated artifact is hand-edited.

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

## Period-label and direction follow-up

Source review identified AndroidX [50498fe6](https://github.com/androidx/androidx/commit/50498fe64b1ce5bbbe99c3296039fd90d0954606), which adds one-line period labels, 4dp horizontal padding and a 6sp minimum auto-size, and [49096aeb](https://github.com/androidx/androidx/commit/49096aeb09f8b51a592c6e42c9e28ac63056ed92), which checks the requested font first and handles inherited typography. Both changes are present in the pinned TimePicker source.

A browser reproduction enlarged only period text from 16px to 48px while retaining the target geometry. The actual text range overflowed the radio target by **24.3125px**. Whole-page zoom would not reproduce this case because it scales both text and target. This finding and the intended private fitting behavior were added to #482 and #479 before implementation.

The two new immutable values live in canonical DTCG; the Style Dictionary adapter also derives a unitless line-height ratio from the existing title-medium typography. The renderer measures only live content-frame/text geometry. It retains the requested size when it fits, otherwise reduces it within the canonical minimum, and refits on locale, frame, text-size and font changes. Relative scaling permits restoration when requested text becomes smaller again. Labels keep their complete Intl day-period string; React Aria still owns their radio semantics. No Kotlin auto-size API is added to the public web API.

Compose's uncontained side-control labels use one line, horizontal padding and a minimum visual width, without the fixed-toggle auto-size path. Sharing the fit behavior for this web component's fixed 40px visual is an explicit web adaptation. This prevents its narrower frame from retaining the same observed clipping defect.

Integrated CI also caught an incorrect LTR override introduced with the hour/minute radio group. The previous web contract requires TimePicker and TimeInput selectors to follow their effective provider/instance direction; only TimeScroll's numeric columns deliberately stay LTR. The fix removes the override. The pre-existing hydration direction tests were not changed: their two failures reproduced locally and passed after restoring direction inheritance.

| Follow-up public contract | Failure reproduced | Verified outcome |
| --- | --- | --- |
| Text-only enlargement | Text range exceeded the fixed target by 24.3125px | Complete one-line text fits; target dimensions remain fixed |
| Wide localized day periods | Fixed labels had no overflow-fitting behavior | Full Nepali, Lao and Assamese names fit in all seven compositions |
| Typography restoration | Fitting requires live size tracking | Default 16px remains unchanged; enlarged then reset text returns to 16px; inherited sizes remain finite |
| RTL/disabled period group | Existing radio behavior must survive fit wrappers | Hebrew names, arrow selection, checked/disabled state and target behavior retained |
| Effective direction | Two existing nested/explicit locale hydration cases failed | All nine direction hydration cases pass without weakening them |

## Verification and integration

- Canonical token validation after the period-label follow-up: 4,222 tokens.
- Focused ScrollField/TimePicker unit tests: 9 passed.
- UI and Storybook typechecks/builds: passed.
- Geometry/interaction run before the final integration cases: 39 passed.
- Uncontained consumer tests: 8 passed.
- Zoom, wheel-container, line-mode wheel, controlled selector and provider-locale cases: 5 passed.
- Final combined affected browser run: 49 passed. After final native-click correction, 7 targeted click/drag/cancellation/custom-height/zoom cases passed. Default ScrollField, standard TimePicker, and uncontained LTR/RTL screenshots were visually inspected.
- Token tests after merging the reviewed token/Switch baseline and strict drift-registry fix: 243 passed. The earlier isolated-branch provenance failure is resolved by the shared b31421bc pin; the gate remains unchanged. Strict drift-registry, Material Web picker, Compose coverage, union coverage and AndroidX audits all passed; canonical token generation and UI typecheck passed again on the merged head.
- Follow-up label/browser verification: all 34 affected TimePicker browser tests passed, including four new label-fitting contracts. All nine existing direction hydration tests passed. Focused unit tests remain 9/9, and UI/Storybook typechecks and builds passed again.

Root coordinates the global source revision and typography changes, integrated CI, and independent mattpocock Standards/Spec review. This child PR closes #482 only; it does not close parent #479 or merge itself.

## Standards review correction

The independent final Standards review found three newly introduced uncontained period color mappings in handwritten CSS. These now live as canonical `component.timePicker.uncontainedPeriod*Color` aliases in `pickers-web-current.json`; the TimePicker adapter emits private variables consumed by CSS. The surface/selected container/selected text still resolve to `surfaceContainerLowest`, `primaryContainer`, and `onPrimaryContainer`. This changes ownership without changing paint or ThemeProvider behavior.
