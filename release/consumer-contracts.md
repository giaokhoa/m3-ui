# Supported consumer contracts

The hardening initiative is tracked in #451. The packages remain private and unpublished; these checks validate artifacts before a release decision.

## Gates

- `pnpm test:package-consumer` builds and packs the actual workspace packages, installs their tarballs with npm outside the monorepo, and checks every JavaScript export's declarations with strict TypeScript and `skipLibCheck: false`.
- It tests the explicit minimum React/React DOM version from the UI peer range and the locked development version, including matching React types, Activity server rendering, and dependency deduplication.
- Next App Router production fixtures import root and selective client boundaries directly and call `/core`, `/layout/core`, and `/typography` helpers on the server. No consumer wrapper is needed merely to repair library boundaries.
- Representative Vite production builds cover native React, Button with baseline theme, dynamic color, the full stylesheet, and TimeScroll with modular styles. Reviewed limits live in `scripts/consumer-fixtures/budgets.json`.
- `pnpm test:hydration-browser` builds public artifacts through Turbo, serves real server-rendered markup, and hydrates in Chromium. It covers typed input preservation, owned/external/nested portals, initially open dialogs, and abandoned adaptive renders.
- `pnpm test:package-browser` runs the same packed matrix with Chromium: actual Vite SSR/hydrateRoot with an exact React.version assertion, Next hydration with its separately reported framework-managed React runtime, TimeScroll keyboard changes, controlled TimeInput callback counts and invalid drafts, two retained pane regions, and modular-versus-full computed CSS equivalence. It runs in the docs-browser CI job after Chromium installation.
- Existing Storybook interaction/visual and docs Chromium checks remain required. The new hydration gate runs in the existing docs-browser CI job, so the aggregate required job includes it.

## What the bundle numbers mean

The representative app fixtures include React and React DOM. JavaScript and CSS are reported separately as raw bytes and the sum of each emitted file compressed with gzip level 9; the target is ES2022. These are reproducible fixture sizes, not a claim about every application.

Keep a native React fixture alongside the library cases to separate framework updates from library changes. A standalone Button symbol export is also tested at the UI artifact boundary: it must not retain provider orchestration, Material Color Utilities, unrelated components, or implicit token styles. That symbol-only fixture is an import-graph check, not a renderable app without its provider.

A budget failure requires inspecting the changed module/CSS graph before raising a limit. Do not refresh limits merely because a dependency or new feature makes the gate fail. Full CSS intentionally costs more than a self-contained modular entry.

## Reproducing and recording evidence

Run `M3_UI_PACKAGE_REPORT=/tmp/m3-ui-consumers.json pnpm test:package-consumer` to retain the tarball hashes, manifests, runtime matrix and bundle measurements after temporary installs are cleaned up. Next and Vite versions come from the locked workspace. No registry credentials are used and no package is published.

Chromium tests use the locked Playwright version. On systems whose browser libraries/fonts are outside normal paths, the hydration task passes through `LD_LIBRARY_PATH`, `FONTCONFIG_FILE` and `M3_HYDRATION_PORT`. CI installs Chromium and its OS dependencies explicitly.

The checked-in workflow is evidence of the intended gate. A delivery report must distinguish locally executed checks from GitHub check runs; an empty check list is not a successful CI run.
