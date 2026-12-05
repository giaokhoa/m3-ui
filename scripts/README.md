# Workspace verification

Package tasks remain owned by each workspace; Turbo owns their ordering and cache keys. Run `pnpm test:turbo-policy` to check command ownership and the cross-package input contract. The hash regressions create a tiny isolated Git workspace using the real task configurations, mutate representative inputs, and inspect Turbo dry-run hashes. They never edit the working checkout.

## Cross-package test inputs

| Task | Additional inputs read by its tests |
| --- | --- |
| `@m3-ui/tokens#test` | UI source/manifest; Storybook manifest and visual evidence including screenshots; documentation evidence; workflows; root package scripts and forbidden legacy script paths |
| `@m3-ui/ui#test` | Storybook preview, stories and browser-contract source checked by architecture policy |
| `@m3-ui/docs#test` | Storybook stories and browser evidence referenced by conformance registries |

Each task extends `$TURBO_DEFAULT$` with explicit `$TURBO_ROOT$` paths. Dependency build hashes already cover upstream token/UI source inputs; additional source reads that do not follow the workspace dependency graph must be declared separately. Do not add whole application directories: node_modules, dist and test-results are not contract inputs.

When a test starts reading a new cross-package location, update its task inputs and add a representative mutation case. File-presence checks matter too: adding a forbidden legacy file or deleting referenced evidence must invalidate a cached result. Immutable token build tasks deliberately do not depend on UI source merely because token contract tests inspect it.

The shared root `tsconfig.base.json` participates in Turbo global dependencies. UI builds and the documentation API generator resolve it through package `extends`, so a change must invalidate both runtime/declaration builds and consumers of their API contract.
