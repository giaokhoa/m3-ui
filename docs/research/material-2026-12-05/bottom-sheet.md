# BottomSheet current Material partial-anchor contract

Parent: #479

## Verified upstream delta

AndroidX commit [02b1dbcaeba872cf5c0f92b5e8eac799c3733431](https://github.com/androidx/androidx/commit/02b1dbcaeba872cf5c0f92b5e8eac799c3733431), included in reviewed core b31421bc22fc24b2f987f9858e397c2d426ee1b8, changes the default deterministic partial anchor to expose min(viewportHeight / 2, sheetHeight / 2). A zero-height sheet has no partial anchor. Short sheets retain PartiallyExpanded rather than being automatically promoted to Expanded. The release note identifies the observable double-Back dismissal problem this addresses.

The current web SheetState still exposes min(viewportHeight / 2, sheetHeight) and promotes equal partial/expanded anchors. For viewport800 and sheet200, it exposes200 and reports Expanded instead of exposing100 and retaining PartiallyExpanded. ModalBottomSheet inherits this behavior.

## Scope

Update default BottomSheet/ModalBottomSheet anchor construction and reconciliation to match the current non-deprecated enabledValues contract. Preserve the explicit partialExpandedHeight web override, confirmation callbacks, enabledValues, controlled state, layout measurements, RAC modal/focus ownership and shared elevation. Inspect BottomSheetScaffold consumers for resulting expectations without redesigning adaptive layout or changing its explicit peek-height contract.

## Acceptance

Use Matt Pocock implement/TDD at the accepted public SheetState and browser seams. First reproduce the old short-sheet behavior; prove the correct default for short, tall and zero-height content, resize behavior, enabled-values removal, explicit height override, and a single dismissal action from the short partial state. Cover any actual controlled or gesture lifecycle behavior affected by reconciliation. Update stale assertions only where the independently reviewed source changes the intended behavior. Run focused unit/browser tests, build/typecheck and hand off to the parent's complete integrated CI plus independent Standards/Spec reviews.

## Boundaries

No token/elevation redesign, new gesture engine, or deprecated Kotlin API emulation. Keep historical evidence immutable; document this newly discovered delta and its exact source. Own a separate branch/PR, use Closes for this child only, and leave parent479 open.
