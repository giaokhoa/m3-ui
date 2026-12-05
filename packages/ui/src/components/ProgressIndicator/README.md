# Progress Indicator

Material 3 progress indicators mapped to the canonical `@m3-ui/tokens` Style Dictionary graph, React Aria `ProgressBar` semantics, pinned AndroidX Compose runtime behavior, and current Material Web web adaptations.

## Public family

- `LinearProgressIndicator`
- `CircularProgressIndicator`
- `LinearWavyProgressIndicator`
- `CircularWavyProgressIndicator`

All four use React Aria Components `ProgressBar` as the semantic owner. The Material wrapper defaults to the Material/Compose/Web 0..1 value range (`minValue=0`, `maxValue=1`) while still accepting custom React Aria ranges. Indeterminate mode is selected with `isIndeterminate`; RAC then omits `aria-valuenow` and exposes the correct progressbar semantics.

Progress indicators have no visible label in the Material component itself. Supply `aria-label` or `aria-labelledby` for a useful accessible name. Wavy drawing SVGs are `aria-hidden`; animation never mutates the semantic owner.

## Canonical geometry

The checked-in Style Dictionary source `packages/tokens/tokens/component/progress-indicator.json` owns the current component geometry and colors:

- standard linear: 4px height / active / track thickness, 4px track-active gap, 4px stop indicator.
- standard circular: 40px container and 4px active/track thickness.
- expressive linear: 10px wave container, 3px active-wave amplitude, 40px determinate wavelength, 20px indeterminate wavelength.
- expressive circular: 48px wave container, 1.6px active-wave amplitude, 15px wavelength.
- active/stop color uses primary; track uses secondary-container; current shapes are full.

The 240px default linear width is deliberately a runtime projection because AndroidX explicitly states that the width is specified but not tokenized. The Web 80px minimum width is likewise a renderer adaptation, not a fabricated DTCG token.

## Runtime behavior

Pinned AndroidX Compose revision `b31421bc22fc24b2f987f9858e397c2d426ee1b8` is used for `WavyProgressIndicator.kt`, `ProgressIndicator.kt`, the component drawing helpers, `ProgressIndicatorTokens`, `LinearProgressIndicatorTokens`, `CircularProgressIndicatorTokens`, and `MotionTokens`. Compose supplies current wavy geometry, progress coercion, determinate amplitude lifecycle, zero-speed behavior, circular continuity, and indeterminate motion.

Current Material Web revision `cac97678831d48d4eb4a606ca50f92673a1dc20c` remains the audit pin for web renderer behavior. Standard progress keeps its existing Web adaptations; this wavy hardening does not rewrite standard indicators or canonical tokens.

## Wavy controls

Wavy indicators expose React/TypeScript-idiomatic runtime controls:

- `value`, `minValue`, `maxValue`, and `isIndeterminate` through React Aria progress semantics;
- `amplitude` as a numeric 0..1 multiplier (no Compose progress getter or amplitude lambda leaks into the public API);
- `wavelength` and `waveSpeed` in CSS pixels / CSS pixels per second;
- `color` and `trackColor` visual overrides;
- `thickness` and `trackThickness` numeric stroke-width overrides.

Determinate indicators use the Material default amplitude lifecycle when `amplitude` is omitted: flat through 10%, full wave above 10% through below 95%, then flat again. Indeterminate indicators default to full amplitude. Invalid numeric inputs are normalized; progress is clamped to its semantic range, NaN resolves safely to the minimum, amplitude is clamped to 0..1, and negative/invalid wavelength, speed, or thickness values cannot create invalid SVG geometry. `waveSpeed={0}` intentionally freezes wave phase in a valid state.

Circular wave generation selects an integral number of waves around the circumference, so full-circle paths meet without a visible phase seam. SVG view boxes plus non-scaling linear strokes preserve geometry when resized. `prefers-reduced-motion: reduce` disables CSS motion and SVG path interpolation while preserving a static valid indicator.

## Intentional boundaries

- No canonical token file is generated or mutated by this component.
- Buffer and four-color remain standard-progress Web adaptations; the wavy public APIs do not inherit those unrelated controls.
- Renderer-only dimensions and animation mechanics stay local rather than becoming synthetic tokens.
- No general-purpose chart/path library or new dependency is introduced.

## December 2026 mode reconciliation

Current Compose commit [`acea2f5c1fbed47dd06e10a320162576e4cb1fd7`](https://github.com/androidx/androidx/commit/acea2f5c1fbed47dd06e10a320162576e4cb1fd7), reviewed at `b31421bc22fc24b2f987f9858e397c2d426ee1b8`, gives non-finite progress a new implicit indeterminate meaning and adds native handoff animation. The web API deliberately retains its explicit `isIndeterminate` contract: invalid numeric `value` alone normalizes to the minimum, and does not silently change the accessible mode. Set `isIndeterminate` while progress is unknown, then clear it and supply the known value.

The web renderer switches its determinate/indeterminate drawing mode with that prop. It does not reproduce Compose's native tail-exit/rotation handoff choreography. Public browser probes cover repeated transitions in both directions, NaN before and after known progress, custom `10..20` ranges, finite geometry in every SVG primitive, correct ARIA values and normal/reduced motion. No invalid-SVG defect was reproduced. This is an explicit reviewed web adaptation, not an assertion of identical native animation.
