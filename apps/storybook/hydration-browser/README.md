# Public hydration contracts

These fixtures server-render the built `@m3-ui/ui` package with React DOM, then hydrate the same tree in Chromium. Theme fixtures cover retaining server content, portal ownership, nested theme scopes and cleanup. Layout fixtures cover seeking through both a legacy progress store and a structural transition adapter, then abandoning a concurrent resize after the scaffold renders but before its Suspense boundary can commit. The visible pane/handle frame and input state must survive unchanged. Live locale fixtures also switch inherited direction at a fixed size, preserving native/CSS direction overrides and retained inputs without resize or scroll events. Tests use the shared browser runtime guard and public component interfaces.

Build the UI and its token dependency first, then run:

```bash
pnpm --filter @m3-ui/storybook test:hydration-browser
```

`M3_HYDRATION_PORT` overrides the isolated fixture server port (default `4252`). The server uses the installed Vite and Playwright tools; it is a test fixture, not a public application. Theme tests fulfill external font requests locally because those contracts do not depend on font geometry. The layout fixture uses native controls and does not load external fonts.
