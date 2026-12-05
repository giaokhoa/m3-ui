# Material token synchronization — 2026-12-05

Implementation scope: #480. Parent initiative: #479.

## Reviewed source boundaries

The starting repository is `279a9c6930de5b9cd52365d4a417a556ee207a0e`.
Compose moves from `059f5aff7b57aa6dc164065e53c55934bec4ee22` to
`b31421bc22fc24b2f987f9858e397c2d426ee1b8` after semantic reconciliation.
Material Web's independent token reference remains `cac97678831d48d4eb4a606ca50f92673a1dc20c`.

The [v41.1.19 token refresh](https://github.com/androidx/androidx/commit/76990c62ac531d3642e624e35eeadfe2298505b7)
changes the Compose inventory from 120 to 132 files. Its 124 affected token files
include 103 modifications, 13 additions, seven renames and one removal.
The upstream change explicitly preserves rendered appearance and defers breaking
visual changes. A generated-token change alone does not authorize changing the
canonical web design graph.

The separate [typography correction](https://github.com/androidx/androidx/commit/ac364f3c7f575c0e10f089b254a8eedb5b7d705a)
explains that the old generator rounded three baseline tracking values. This
supplies the normative evidence requested by the earlier typography review:

| Role | Previous canonical tracking | Correct tracking |
| --- | ---: | ---: |
| displayLarge | -0.2px | -0.25px |
| titleMedium | 0.2px | 0.15px |
| bodyMedium | 0.2px | 0.25px |

The emphasized corrections already exist in canonical DTCG. They are not part of
this value change.

## Ownership and implementation requirements

Canonical DTCG remains the sole immutable input and Style Dictionary remains the
only compiler. Source inventories, parsed declarations and review evidence are
read-only oracles. New module names and vocabulary require explicit dispositions;
none may be silently dropped to make coverage pass. Previous immutable re-pin
reviews remain unchanged and a new generation records this review.

The production change is authored in the three canonical typography values.
Existing public token exports and typography consumers must receive the corrected
values. Other generated differences are reconciled with current Compose runtime
usage and the existing Material Web/Figma evidence before accepting any further
canonical change.

## Verification seams

The accepted seams from #479 are generated token exports/styles, strict source
inventory and coverage reports, and rendered component typography. Expected
tracking values come from the official correction above. Focused tests are run
while implementing, followed by the integrated type/build/test and visual matrix.
The shared initiative review evaluates Standards and Spec independently.
