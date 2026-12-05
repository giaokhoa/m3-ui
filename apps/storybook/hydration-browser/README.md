# Public hydration contracts

These fixtures server-render the built `@m3-ui/ui` package with React DOM, then hydrate the same tree in Chromium. They cover behavior that the client-only Storybook cannot exercise: retaining server content, portal ownership, nested theme scopes and cleanup. Tests use the shared browser runtime guard and public component interfaces.

Build the UI and its token dependency first, then run:

```bash
pnpm --filter @m3-ui/storybook test:hydration-browser
```

`M3_HYDRATION_PORT` overrides the isolated fixture server port (default `4252`). The server uses the installed Vite and Playwright tools; it is a test fixture, not a public application. External font requests are fulfilled locally because these contracts do not depend on font geometry.
