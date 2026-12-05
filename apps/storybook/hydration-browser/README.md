# Public hydration contracts

These fixtures server-render the built `@m3-ui/ui` package with React DOM, then hydrate the same tree in Chromium. Theme fixtures cover retaining server content, portal ownership, nested theme scopes and cleanup. Layout fixtures cover seeking through both a legacy progress store and a structural transition adapter, then abandoning a concurrent resize after the scaffold renders but before its Suspense boundary can commit. The visible pane/handle frame and input state must survive unchanged. Live locale fixtures also switch inherited direction at a fixed size, preserving native/CSS direction overrides and retained inputs without resize or scroll events. Tests use the shared browser runtime guard and public component interfaces.

## Browser and Linux native dependencies

Download **both the Playwright browser and its native system dependencies** before running browser tests on a fresh Debian/Ubuntu machine:

```bash
pnpm --filter @m3-ui/storybook exec playwright install --with-deps chromium
```

`playwright install chromium` by itself downloads Chromium but does **not** install Linux shared libraries or fontconfig/fonts. Headless Chromium still needs runtime packages such as `libnspr4`, `libnss3`, `libgbm1`, `libatk1.0-0`, `libx11-6`, `libfontconfig1` and installed fonts. A missing fontconfig setup may crash Chromium with `SkFontMgr_FontConfigInterface.cpp: Not implemented` even after `ldd` reports no missing shared libraries.

The `--with-deps` operation needs OS package-manager permissions; in a rootless container provision these packages in the image/CI before dropping privileges. When the current Ubuntu version/architecture is unsupported by Playwright's distro installer, install equivalent native packages from its official Ubuntu repositories. Do not mark browser tests as passing until Chromium **actually executes** the tests. `--workers=1` is useful on small ARM64 runners.

Build the UI and its token dependency first, then run:

```bash
pnpm --filter @m3-ui/storybook test:hydration-browser
```

`M3_HYDRATION_PORT` overrides the isolated fixture server port (default `4252`). The server uses the installed Vite and Playwright tools; it is a test fixture, not a public application. Theme tests fulfill external font requests locally because those contracts do not depend on font geometry. The layout fixture uses native controls and does not load external fonts.

The `issue-492.spec.ts` fixtures additionally exercise nested theme/shape/motion scopes, opt-in locales, transactional modal dialogs, queued SnackbarHost, expressive list gestures and keyboard reorder, and the observer/click lifecycle hardening cases.
