# Slider

Material 3 single-value and range sliders backed by React Aria Components.

## Public API

- `Slider` — one thumb.
- `RangeSlider` — two thumbs with constrained start/end semantics.
- `size="xSmall | small | medium | large | xLarge"` — current Material size family; `xSmall` is the pinned Compose baseline geometry.
- `orientation="horizontal | vertical"` — RAC owns pointer, keyboard, RTL and vertical interaction behavior.
- `showTicks` — explicit Material Web discrete-tick adaptation.
- `showValueIndicator` — explicit Material Web value-indicator adaptation.
- `trackIcon` — decorative content for horizontal single sliders in `medium`, `large`, and `xLarge` sizes. Unsupported sizes/orientations omit it; `RangeSlider` has no icon prop.

## Ownership

React Aria `Slider`, `SliderTrack` and `SliderThumb` own slider semantics, hidden native range inputs, focus, keyboard increments, dragging, controlled/uncontrolled values, min/max/step and multi-thumb constraints. The Material wrapper does not install a competing gesture engine.

Canonical DTCG owns the current five size families, semantic handle/track/stop/value-indicator colors, enabled/disabled opacity, handle widths, stop indicators and value-indicator typography. The convention-discovered Style Dictionary Slider adapter compiles those immutable facts into `@m3-ui/tokens/slider.css`, while handwritten `slider.css` owns structural layout/state selectors and non-token renderer mechanics. React keeps only live value/range/tick/orientation arithmetic, measured track-icon fit and real user overrides; it does not project a static token bag into inline CSS variables.

Semantic colors alias `color.role.*`, so `ThemeProvider sourceColor` updates Slider paint through inherited system-role variables and the CSS cascade rather than a component-specific resolver.

Pinned references:

- AndroidX Compose Material3 `Slider.kt` runtime review: `b31421bc22fc24b2f987f9858e397c2d426ee1b8`.
- Material Web public slider adapter: `cac97678831d48d4eb4a606ca50f92673a1dc20c`.
- Material Web generated tokens: 34.0.21.
- Material Web labs track-icon contract: `7513f667486a2d37e089779d10ada87f6516e1ec`.

## Runtime reconciliation

Current Compose halves the thumb's cross-axis dimension whenever focus, press or drag interaction is active. For the baseline this is 4px -> 2px. RAC exposes focus/drag state directly, so the web wrapper maps those states without an interaction-source clone; hover remains 4px.

Current Compose uses the Material ripple primitive in Slider only for the optional inset focus-ring configuration, with press, drag and hover ripple indication disabled. The web Slider therefore reuses the shared `Ripple` only for the same inset-focus responsibility and does not add a synthetic press wave.

The track keeps the canonical 6px thumb gap and the structural 2px inside corner. `48px` minimum thumb target and Material Web's `200px` minimum inline track are handwritten renderer mechanics rather than fabricated DTCG tokens or TypeScript defaults.

Material Web 34.0.21 differs from Compose generated tokens for stop indicators. The generated adapter deliberately consumes the canonical `webCurrent` projection: unselected `onSecondaryContainer`, selected `onPrimary`, active-disabled `inverseOnSurface`, inactive-disabled `onSurface`, and 4px trailing spacing. The drift remains documented in `audit/material-web-slider-drift.json` rather than being collapsed into one source.

The value indicator is a Web public adaptation. Its current generated typography intentionally combines LabelLarge font/size/line-height with BodyLarge weight/tracking; the generated adapter preserves that canonical split and resolves the LabelLarge typeface role through the shared typography CSS variables.

## Range and value scale

The web API keeps RAC/Material Web numeric defaults (`0..100`, `step=1`) because React Aria's accessible range-input model requires a concrete step. Compose's normalized `0..1` continuous state remains available by passing `minValue={0}`, `maxValue={1}` and the desired web step explicitly. `RangeSlider` defaults to the full configured range when no value is supplied, matching Compose's `rememberRangeSliderState(startValue=0, endValue=1)` structurally without inventing intermediate default values.

Single thumbs inherit their root or visible label through RAC exactly once. Explicit `thumbLabels` remain available for thumb-specific naming; range thumbs keep their distinct labels plus the group label. The supported `aria-describedby` prop reaches native inputs and updates with the referenced content. Direct `aria-description` forwarding is not supported by the current React Aria dependency; see the [runtime review](../../../../../docs/material-runtime-sync-2026-12-05.md).

## Track icons

Current Material Web labs provides a dedicated decorative icon slot for standard horizontal single sliders in medium/large/extra-large sizes. m3-ui exposes that capability as `trackIcon`. The glyph is 24px for medium/large and 32px for extra large. It receives 10px horizontal padding and sits at logical inline start when the active painted segment can fit the glyph plus both insets. Otherwise it moves past the handle into the inactive track. ResizeObserver measures that fit from the generated CSS dimensions; it does not select values or listen for input gestures.

Active icons use `onPrimary`; inactive icons use `onSurfaceVariant`, including disabled controls, matching the reviewed labs renderer. Forced colors use the corresponding system foregrounds. The icon subtree is `aria-hidden` and `inert`; it is decoration, adds no focus stop or accessible name, and pointer input still reaches the RAC track. Give the slider its own visible label or `aria-label`.

The source's 10px **horizontal** inset is distinct from the historical size-anatomy `iconPadding` values of 6/6/8px. Those old facts remain unchanged. The new role aliases and horizontal inset are canonical `component.slider.webCurrent` DTCG facts compiled by the existing Slider adapter. The dated resolution is `packages/tokens/audit/slider-track-icon-resolution-2026-12-05.json`.

## Historical Compose-only track-icon audit (#337)

The following records the earlier decision at its original pin. It is superseded for the dedicated web icon capability by the concrete Material Web labs contract above; the historical machine-readable snapshot remains immutable.

Disposition: **intentional web adaptation**.

At the original reviewed Compose pin, neither `Slider` nor `RangeSlider` exposes a dedicated track-icon parameter, and `SliderDefaults.Track` has no `trackIcon` input. The default Slider and RangeSlider renderers therefore do not render track icons. Compose does expose generic custom thumb/track composables, but those are composition hooks rather than a Material track-icon contract.

`SliderWithTrackIconsSample` demonstrates track icons only by supplying a custom `track` lambda and painting `MusicNote` / `MusicOff` painters from `Modifier.drawWithContent`. The sample uses **20dp icon / 10dp padding**, a 6dp thumb gap, 36dp track height and 12dp outer corner, and chooses `SliderDefaults.colors().activeTickColor` / `inactiveTickColor` as paint colors. The icons are DrawScope paint: the sample creates no separate semantics node or content description. `RangeSlider` has the same generic custom-track composition capability, but no dedicated track-icon API or corresponding track-icon sample.

The canonical medium/large/xLarge `iconSize` and `iconPadding` facts are not current Compose generated-token facts. Existing source coverage explicitly records that the reviewed 120-file Compose token denominator has no size-specific Slider token modules. These geometry facts are retained from **Material Web 34.0.21 and Figma** evidence: medium and large use 24px icons with 6px padding; xLarge uses 32px icons with 8px padding. They remain valid immutable size anatomy, but a generated token name does not imply a public renderer feature.

That historical review recorded no icon-specific canonical color, disabled or RTL token. The Compose sample's use of tick colors is sample policy rather than generated track-icon semantics, and it does not establish a disabled treatment or a standalone RTL contract. RAC continues to own slider direction/value semantics on the web; Compose DrawScope offset arithmetic is not ported.

Accordingly the #337 review did not add `trackIcon`, a Kotlin-shaped custom-track prop, separate icon accessibility semantics, or new gesture/state behavior for #337. That review required a later Material source to establish a public layout, accessibility, disabled and RTL contract before adding a dedicated web capability. The December labs review now supplies that evidence. Machine-readable evidence is recorded in `packages/tokens/audit/slider-track-icon-parity.json`.

## Intentional boundaries

- The dedicated track-icon capability follows the reviewed Material Web labs scope. It does not extend to range, vertical, small or extra-small sliders, and it is not inferred from the Compose custom-track sample.
- Arbitrary Compose custom thumb/track composables remain normal web composition concerns rather than Kotlin-shaped props.
- Deprecated Material Web state-layer and overlap-outline token families are not promoted back into the current public contract.
- `showTicks` is opt-in, matching the Material Web public adapter. RAC `step` remains the web stepping primitive rather than introducing Compose's separate `steps` count API.
