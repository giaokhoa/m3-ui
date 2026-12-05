# UI package surface and artifact generation

The package has one intentional symbol catalog in `public-exports.mjs`. Each record names a source module, scope, tier, and its allowed runtime/type exports. The lists are explicit: adding a symbol to a source file does not add it to a package interface.

`public-surfaces.mjs` assigns those named symbols to package entrypoints. Common application symbols are stable; state engines, geometry, defaults, and explicit renderer controls are advanced; container-scoped adaptive information is experimental. The catalog is a boundary for public API membership, not a replacement for TypeScript signatures or implementation dependencies.

Run `pnpm --filter @m3-ui/ui exports:generate` after changing the catalog. It writes named re-export files and the JavaScript/type package export map. `exports:check` is part of the build and fails when committed artifacts differ. Do not edit generated re-export files directly.

To add an application symbol:

1. Export it from its implementation module and choose its public name deliberately.
2. Add that exact name to the runtime or type allowlist. Set its scope, tier, and optional component family. Keep React hooks/renderers on client surfaces.
3. If this introduces a new package subpath, add its surface explicitly. Only mark a surface server-callable when its transitive runtime graph does not need React client APIs.
4. Regenerate, then update migration/API guidance when an existing import moves.

A provider family without its own stylesheet can use a scope such as `provider`, a dedicated `./provider` client surface, and stable root symbols. It should not be added to the CSS component catalog solely to create a JavaScript entry.

`component-catalog.mjs` describes CSS-bearing families. Selective modules are generated from the same public allowlists; `source-style-graph.mjs` follows their actual runtime source imports to collect style dependencies. `build-styles.mjs` expands generated token adapters and writes self-contained modular styles. Pure utilities have no pretend stylesheet.

Validation compares built JavaScript exports, declarations, package paths, client boundaries, and actual style closures. Docs API generation resolves the named exports with TypeScript and verifies each public surface before recording tier/import paths. API signatures remain derived from source; the catalog does not duplicate prop schemas.
