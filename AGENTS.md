# Agent instructions

Repository agent skills live under `.agents/skills/`.

## Mandatory Material 3 entrypoint

Before changing any of the following areas, read `.agents/skills/material3-parity/SKILL.md` first:

- `packages/ui/src/components/**`
- `packages/ui/src/theme/**`
- `packages/ui/src/internal/elevation/**`
- `packages/ui/src/internal/ripple/**`
- `packages/tokens/**`
- repository/component documentation that changes Material 3 parity, token, theme, defaults, or runtime ownership
- work requested by issue #150

This is mandatory even when the task is described only as an audit, parity check, cleanup, optimization, refactor, or implementation of a Compose feature. The skill defines closed architecture decisions that must not be rediscovered from upstream implementation structure.

If token files, Style Dictionary, generated token output, token audits, or generated component CSS are involved, also read `.agents/skills/style-dictionary/SKILL.md`.

Read subsystem/component READMEs referenced by those skills before editing the corresponding subsystem.

## React Aria capability check

For interaction, accessibility, focus, keyboard, press, selection, collection, overlay, drag-and-drop, or other generic web-behavior work in Material components, follow this order before introducing custom behavior:

1. Read `.agents/skills/material3-parity/SKILL.md`; it remains authoritative for Material ownership, tokens, defaults, theme mapping, and Material-specific behavior.
2. Restore/install the locked official React Aria skill when needed (`npx skills experimental_install`) and consult `.agents/skills/react-aria/SKILL.md` plus the current official Working with AI entrypoint: https://react-aria.adobe.com/ai.
3. Use https://react-aria.adobe.com/llms.txt and the linked markdown docs to confirm current React Aria capabilities instead of relying on memory or older APIs.
4. Prefer high-level React Aria Components when they can express the required DOM and behavior.
5. When custom DOM is required, prefer the corresponding React Aria Hooks before writing lower-level keyboard/focus/press/overlay logic.
6. Before adding a custom generic interaction state machine, document the concrete observable requirement that React Aria Components and Hooks cannot satisfy. A difference in implementation shape is not sufficient justification.

The React Aria skill answers what RAC currently provides; the local Material parity skill answers how m3-ui maps Material semantics to the web. Do not duplicate or override Material ownership rules in React Aria guidance.

React Aria's MCP server runs as `npx @react-aria/mcp@latest`. No MCP client configuration is committed in this repository: the upstream Codex setup is explicitly user-local in `~/.codex/config.toml`, CLI clients manage their own user configuration, and the generic upstream guidance states that the configuration file/schema depends on the client. Committing an editor-specific MCP file here would therefore not be repository-portable. Agents may configure the server locally in their supported client without committing credentials or user settings.

## Research-to-implementation workflow

For research- or audit-driven work that leads to repository changes, use this issue/PR workflow before parallel implementation begins:

1. Finish the research/audit first. Record the relevant upstream evidence, repository findings, closed architecture decisions, scope boundaries, dependencies, and acceptance criteria.
2. Create one parent issue from that research. The parent issue is the authoritative tracker for the whole initiative and must contain the research summary, overall scope, dependency/order constraints, acceptance criteria, and the child-work inventory.
3. Split the implementation into non-overlapping subissues sized so multiple agents can work in parallel without sharing an implementation branch. Every subissue must link back to the parent and state its exact scope, dependencies, acceptance criteria/evidence requirements, and out-of-scope boundaries.
4. Give each subissue its own implementation branch/agent. If newly discovered work changes the decomposition, update the parent tracker and create or revise the relevant subissue before implementing that extra scope.
5. Every completed subissue must land through its own pull request. The PR must name the subissue and use a GitHub closing keyword such as `Closes #<subissue>` so merging the PR closes that subissue. Do not manually close a subissue before its implementation PR is merged. If a PR is superseded, move the closing reference to the replacement PR and leave the subissue open until the replacement merges.
6. Never use `Closes`, `Fixes`, `Resolves`, or an equivalent automatic-closing reference for the parent issue from an implementation PR. Child PRs close child issues only.
7. The parent issue must remain open after subissues are completed or merged. When all known subissues are done, update the parent with final evidence/status, but **do not close the parent issue unless the user or maintainer gives explicit permission to close that specific parent issue**.

Do not bypass the parent/subissue structure by implementing a multi-agent research initiative as one broad PR after the research phase.

## Scope discipline

Do not mix unrelated `packages/ui/src/layout/**` work into component/theme/token migrations. Layout parity work has its own scope unless the task explicitly requires both.

Upstream AndroidX/Figma/Material Web research is for Material facts, behavior, semantic identity, API capability, and drift. It is not permission to reopen the repository's token/theme/runtime ownership model without a concrete requirement that the documented architecture cannot satisfy.

## Approved web UI policies

`UIProvider` owns inheritable locale, typed library messages and `auto | reduced | full` motion policy. The root motion default is `auto`, which respects the browser's reduced-motion preference; explicit `full` retains Material timing for application/parity use. Runtime CSS/effects may apply this web preference without rewriting immutable tokens. Locale determines React Aria keyboard direction and the matching DOM direction; do not add a conflicting global `dir` override. ThemeProvider mirrors UI scope into its owned portal but does not own these policies. See `packages/ui/src/provider/README.md` for the provider and SSR contract.
