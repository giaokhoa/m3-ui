# ScrollField parity notes

## Reviewed Material contract

AndroidX source of truth: [ScrollField.kt](https://github.com/androidx/androidx/blob/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ScrollField.kt). The fixed-slot geometry was introduced in [a7db202](https://github.com/androidx/androidx/commit/a7db202ce7d64e5a4c39624e4f82f150cc3ac66b).

The default container is **120px high**, with **52px between item centers**. Selected content is centered and neighboring items are partially visible. Container height does not change the item pitch: a taller field reveals more options. Material describes the default glyph spacing as a 16dp visual gap; it is not an extra CSS gap added to the 52px pitch.

Default item typography uses `displayMedium`; the selected item uses `displayLargeEmphasized`. Content can be taller than its slot, as in Compose's unbounded content measurement. Each slot keeps its fixed hit area while the outer viewport clips content at its edges. Long single-line labels are ellipsized horizontally for the web.

## Ownership and web behavior

- Immutable geometry, role colors, disabled opacity, shape and typography live in `packages/tokens/tokens/component/scroll-field.json`. The Style Dictionary adapter emits `@m3-ui/tokens/scroll-field.css`; the UI defaults module serializes only explicit instance color overrides.
- Pointer and wheel calculations measure the rendered slot. CSS sizing and browser zoom therefore use the same geometry for painting and selection. The container only determines the visible window, with two overscan slots for the bounded drag preview.
- The virtual window scales with viewport height, independently of the size of the collection. A large collection does not create a large DOM tree.
- ArrowUp/ArrowDown select one previous/next item; wheel and pointer drag settle to the nearest slot; adjacent items support click selection; indices wrap. Controlled callbacks propose values without advancing a hidden value when the consumer rejects a change.
- Disabling a field cancels an in-flight wheel or pointer interaction. Pointer cancellation and lost capture restore the selected center without committing a value.
- `role="spinbutton"` exposes the current unique index and value text. Visual rows are hidden from the accessibility tree, avoiding duplicate values or animation announcements. Callers provide an accessible field name and `getItemText` for custom content.
- Motion uses generated fast spatial/effects CSS and respects UIProvider's auto/reduced/full policy. Locale-specific labels belong to callers; vertical selection does not reverse in RTL.
- The API uses controlled/uncontrolled React indices and either `items` or `itemCount + renderItem`. Native pager state, coroutine APIs, and fling physics are not exported.

TimeScroll consumes the same implementation: contained fields use 120/52 geometry, and the optional uncontained toggle composition uses 136/60 geometry. See the [research and verification record](../../../../../docs/research/material-2026-12-05/scroll-field.md).

Material Web audit pin: `cac97678831d48d4eb4a606ca50f92673a1dc20c`. Material Web provides select/menu primitives but no equivalent infinite wheel picker; no Material Web wheel implementation is copied.
