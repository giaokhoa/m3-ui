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

## Completed reconciliation

The current denominator is **132 files: 18 foundation and 114 component files**.
The refresh generation is not uniform: 123 files declare `41.1.19`, three menu
files retain `24.1.2`, DateInputModal retains `v0_161`, and five files retain
`v0_210` (including ColorLight/ColorDark). The complete audit-only ledger is
`packages/tokens/audit/compose-token-refresh-2026-12-05.json`; it records every
file, exact source hash, generation, rename/addition, declaration-change names,
coverage owner and disposition.

All 166 declarations in the 12 added **component** files have independently
captured expectations and explicit mappings to existing canonical values. The
new FAB role files, FAB Menu role files, toolbar files and StandardIconButton
therefore need no duplicate canonical vocabulary. `MeasurementTokens.kt` is the
one explicit exclusion: its 18 generator spacing aliases are resolved by the
source audit, while component DTCG keeps semantic dimensions. Coverage reports
**131 reconciled, 1 excluded, 0 pending**. This is source-file ownership with
semantic review, not a claim that every Kotlin declaration has a web API.

The seven source renames are tracked, including StateLayer and the five IconButton
size files. The removed TonalButton source is owned by the expanded FilledTonal
family. The narrow AndroidX audit now understands typed Float constants, the
StateLayer names, and the added disabled-opacity alias.

Generated-source convergence is kept separate from runtime adoption. Examples
include FAB Menu item elevation, Slider stop colors/spacing and outlined TextField
focus width: the newer semantics already exist in the reviewed web partitions.
The refresh's explicit compatibility TODOs and current runtime consumers do not
justify overwriting old source partitions or changing web paint. Dated September
drift records remain honest historical evidence. The active foundation registry,
current source links, and appended December review describe today's pin.

## Direct normative review

The [official typography document](https://m3.material.io/_dsm/content/m3/2026-12-01_23-50-07/f6a1d89a-1bbf-46d1-a177-f13b074897a5.json)
was retrieved from the current Material client content version. It confirms the
15 baseline plus 15 emphasized styles. Its numerical token tables are separate
resource modules; the document does not itself supply the disputed tracking
numbers. The decisive numerical evidence remains the official corrective source
commit. The new `typography-resolution-2026-12-05.json` records this distinction,
the content digest, the exact correction, and the remaining emphasized weight
difference (canonical 600 versus Compose 700 for five roles).

The current official Buttons overview/specs directly confirms Small as the
default, recommends 16dp horizontal padding over the legacy 24dp choice, and
specifies 20dp leading/trailing icons. It also confirms five sizes, five color
configurations, round/square shapes and shape changes on press/selection. The
existing canonical expressive Small/default policy already agrees. Numeric
disabled color/opacity tables remain resource-backed, so the earlier independent
web/runtime reconciliation is retained.

## Validation

The public generated tracking assertion failed before the three DTCG corrections
and passed after a Style Dictionary rebuild. A separate parser test failed on
v41.1.19's typed Float declarations before the parser fix and passed afterward.

Completed checks in the isolated PR worktree:

- `pnpm install --frozen-lockfile --offline` — restored locked dependencies.
- `pnpm --filter @m3-ui/tokens build` — generated outputs through Style Dictionary.
- `pnpm --filter @m3-ui/tokens test` — 238 tests passed.
- `pnpm --filter @m3-ui/ui exec vitest run src/theme/typography/typeScale.test.ts` — 7 tests passed.
- `pnpm --filter @m3-ui/ui typecheck` — passed.
- `pnpm --filter @m3-ui/tokens inventory:compose` — exact live inventory, no additions/missing files against the snapshot.
- `pnpm --filter @m3-ui/tokens coverage:compose:complete` and `coverage:union:complete` — passed.
- `pnpm --filter @m3-ui/tokens audit:compose-refresh` — all 132 source hashes and all 166 added-component declarations verified against the exact pin and canonical graph.
- `pnpm --filter @m3-ui/tokens audit:androidx --strict` — no unexplained mismatch or missing reference; the independently reviewed disabled Button content-role drift remains explicit.

The parent initiative owns the integrated browser/visual matrix, typography
baseline regeneration, and independent Standards/Spec review across all child
PRs. This child does not close the parent or claim those integrated gates passed.

## Browser integration verification

The full 596-case browser run passed 594 cases and exposed two stale Body Medium assertions in Snackbar and RichTooltip. Both now assert the independently reviewed 0.25px tracking. The affected Button/Snackbar/Tooltip families then passed 92 browser cases without updating snapshots.

Generated CSS comparison against the baseline build showed only propagation of the three accepted tracking corrections. Of 25 PNGs that differed byte-for-byte during capture, 24 remained within the existing pinned Playwright comparator tolerance and were restored. The single accepted baseline update is the pressed Medium button: its content-driven width changes from 188px to 186px. Before/after/diff images were visually reviewed; no tolerance was widened.

The complete integrated CI and independent Standards/Spec review remain tracked by parent #479.

## Integrated drift gate correction

The first integrated CI run exposed seven historical component drift manifests that the audit incorrectly compared with the new Compose revision. The manifests are unchanged from baseline `279a9c6`. The new historical manifest registry binds each to its original revision and exact SHA-256; current and unregistered observations still fail on stale revisions. Five regression cases cover acceptance, byte tampering, unregistered stale evidence, stale active foundation evidence, and deleted history. All 243 token tests pass after this correction.
