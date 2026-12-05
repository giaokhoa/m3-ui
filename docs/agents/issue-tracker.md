# Issue tracker

Work is tracked in GitHub Issues for `giaokhoa/m3-ui`. Use the authenticated `gh` CLI with an explicit `--repo giaokhoa/m3-ui`.

Read specifications with `gh issue view <number> --repo giaokhoa/m3-ui --json title,body,url,state`. The originating issue and its parent define scope and acceptance criteria. Research and implementation follow the parent/child workflow in root `AGENTS.md`.

Each child implementation has its own branch and pull request. A child PR uses `Closes #<child>`; it must not automatically close the parent. A parent closes only with explicit permission for that parent. For multiline issues and PR descriptions, write a UTF-8 file and pass `--body-file`.

PRs as a request surface: off. Existing user requests and the linked issues determine the implementation scope.

Code review uses a fixed baseline commit and two independent axes: repository standards and the originating specification. Resolve the baseline from the originating issue or its merge-base with the target branch. This document records the repository's workflow; it does not introduce a separate tracker.
