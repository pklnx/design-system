# Workflow

Roles, who decides what, tiers, risk levels, agents and cost: [`docs/development/process.md`](docs/development/process.md). Maintainer (human) decides product, look and releases; coordinator (Claude) orders the backlog, plans, delegates, pushes, posts and merges; implementers build one PR each; reviewers and plan-reviewers (never the planner) review only.

Language, signatures and the no-model-names rule: German with the maintainer; English on GitHub and in code. Every GitHub text ends with `— Claude, <role>`; no model names on GitHub, in commits or in files (`process.md` section 1).

## Ticket flow
1. Issue with a "Done when" list.
2. Coordinator or maintainer labels `plan` → the coordinator posts the `## Plan` comment (its own or a planner agent's: approach, files, tests, open questions, size); label becomes `review`. Small fixes whose issue already names the fix may skip the plan.
3. Every plan gets an independent plan review (`process.md` section 3; never the planner). On an approving plan review the coordinator replaces `review` with `ready`, naming the review (or the maintainer does). Only `ready` issues are built.
4. Several parts: one sub-issue per part, created with the plan, titled "<what> (#N, part K)", linked as GitHub sub-issue (by `id`, not number); each lists the parent's "Done when" items it delivers. The main issue's `ready` covers them; it closes with the last part.
5. One branch and PR per issue or part; body "Closes #<n>." (a part also "Part K of #N.").
6. Review and risk level: the coordinator labels each PR and planned issue `risk: normal`, `risk: high` or `risk: critical`. What falls under each level, the reviews each gets and the loop review are in `process.md` section 3. CI does not compare the documentation site, so a PR that changes a dependency of `scripts/build_site.mjs` (`marked`, `react`, `react-dom`) also gets a local site build before and after the change, compared with `diff -r`.
7. Merge: approving review, green `check` on a branch that contains `main`'s tip, the pre-merge comment (`process.md` section 2, item 2), Done-when list met or "after merge" (`process.md` section 2, item 2); squash merge pinned to the reviewed head SHA. Never auto-merge; never change rulesets or repository settings.
8. Releases are planned in milestones (`README.md`, "Milestones"); releasing needs the maintainer's OK (`README.md`, "Releasing").

Blocking in reviews only: a wrong result in a main function, a broken build, CI, release or deploy, a security problem, a missing or failing test for new behaviour, a Done-when item not met, a plan or maintainer decision violated. Anything else is non-blocking: a `followup` issue if the reviewer names a realistic near-term case, else it stays in the review.

## GitHub operations
Commands per operation: `.claude/github-operations.md`, read before the first GitHub write. An MCP `issue_write` labels update replaces the whole set.

## Rules
- Before a push: `npm test`. A change to a build script or a generated file also runs `npm run build:all` (`README.md`, "Building") and leaves `git status --porcelain` empty, as CI does.
- Every behaviour change has tests; a bug fix has a regression test that fails without the fix.
- Generated files are committed together with the change that produces them.
- The package contents are fixed by `scripts/check-pack.mjs`; a change to `package.json` `files` or `exports` follows the version policy (`README.md`, "Version policy").

## Session handover
Start: read `.claude/HANDOVER.md` (lasting facts) and the latest comment on #17 (state); follow-ups are open `followup` issues, queried when needed. End: post a new comment on #17 with the full current state (`process.md` section 8).
