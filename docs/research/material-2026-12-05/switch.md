# Material Switch synchronization — #481

Parent: #479. Baseline: `279a9c6930de5b9cd52365d4a417a556ee207a0e`.

## Source and intended behavior

The reviewed AndroidX target is `b31421bc22fc24b2f987f9858e397c2d426ee1b8`. Compose 1.6.0-alpha02 adds horizontal thumb dragging and animated press transitions in [fe454c7](https://github.com/androidx/androidx/commit/fe454c7f8a2b54027679854b6238683a4f81a555), with click/reversal corrections in [02d69c6](https://github.com/androidx/androidx/commit/02d69c659693e30564c4cd13b22c86e48ff11dd0).

The existing web component has the correct Material static geometry and React Aria semantic host, but deliberately omits dragging and snaps pressed geometry. This change adopts the new observable behavior without duplicating generic press, focus or selection semantics.

## Ownership and accepted test seams

- React Aria remains the semantic switch, keyboard, form and selection owner.
- Prefer an existing React Aria movement hook for pointer normalization; any adapter is limited to the missing drag geometry/click-cancellation capability.
- Canonical DTCG and generated CSS retain immutable Material geometry and motion; React handles measured/current drag values only.
- Public rendered component tests cover pointer and keyboard input, one change callback, controlled acceptance/rejection, disabled/read-only behavior, pointer cancellation, RTL, form state, animation reversal and reduced motion.
- Expectations come from the upstream geometry and semantic contract. Tests must not merely mirror private helper arithmetic.

## Delivery

Implementation and focused validation are recorded in this PR. The parent initiative runs the complete integrated CI matrix and independent Standards/Spec code review before reporting readiness.
