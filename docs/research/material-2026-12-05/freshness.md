# Material source freshness — implementation scope

Parent #479; child #483. Baseline `279a9c6930de5b9cd52365d4a417a556ee207a0e`.

## Observed problem

The [2026-12-05 probe](https://github.com/giaokhoa/m3-ui/actions/runs/47487304059) found three newer Compose scopes and current Material Web tokens. Its scope omitted the sibling `compose/material3/material3-ripple` library. A current token result also said nothing about Material Web runtime/labs changes or unpublished MCU source changes. The workflow invoked pnpm, which installed the workspace before executing a dependency-free Node probe.

The reviewed source registry retains normative retrieval on 2026-08-22 and Figma kit 1.25 verification on 2026-08-23. A frozen snapshot passing its consistency audit does not establish current upstream freshness.

## Contract

- Keep reproducible conformance against exact reviewed source revisions distinct from floating freshness detection.
- Add explicit relevant paths for Ripple and separately identified runtime/color evidence. A Material Web runtime pin must not silently replace the token oracle.
- Preserve network, ancestry, malformed-data and configuration failures as unavailable or invalid, never as semantic drift or current.
- Report the age and verification status of normative/Figma evidence honestly. Update review dates only for content actually examined.
- Invoke the existing dependency-free probe directly through Node in Actions.
- Keep upstream evidence outside canonical DTCG and Style Dictionary inputs.

## Public verification seams

The CLI JSON and Actions Markdown summary are the public monitoring outputs. Deterministic fixture tests verify source scope, ancestry and status behavior; a real Actions invocation checks execution without dependency installation. Dynamic-color verification compares the 49 roles consumed by ThemeProvider for fixed seed/mode/contrast scenarios against the separately built reviewed MCU source.

The token lane owns the Compose source re-pin to `b31421bc22fc24b2f987f9858e397c2d426ee1b8`. This lane adds monitoring and evidence without rewriting older immutable reviews. The incoming runtime lane records the disposition of new Material Web behavior.

## Completion evidence

Implementation and exact verification results will be appended after the public contracts above are exercised. External content that cannot be accessed remains explicitly unverified.
