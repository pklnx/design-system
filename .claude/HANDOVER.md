# Handover

Lasting facts, read at session start (CLAUDE.md, "Session handover"). The current state is the latest comment on #99. Change this file only for a lasting fact.

claude.ai: the artifact [pklnx design system](https://claude.ai/artifact/1nh6P45ENo8t4FD2u6FwZt) (type "Design System", slug `06612d7d-45dd-4909-977a-69b19f08254b`) holds `project/` of `main`; the current published commit and version are in the latest comment on #99. Any later change under `project/` needs another publish (README, "Publishing to claude.ai"): read the artifact first (`list_files`, then `read_file` of each file to change), compare its sha256 with `main`, then `publish_files` (mode patch, index last). Each `delete_asset` needs its own confirmation by the maintainer.

Decisions to keep:
- Python stays for the three logo scripts (hashed `scripts/requirements-logo.txt`).
- `exports["./theme"]` has only `sass`, no `default` (#30).
- `project/components/Cover/` holds the preview only, no README (claude.ai requirement, #29).
- Every action is pinned to one full commit SHA; `actions/setup-node` only in `.github/actions/setup/`.
- Cloud sessions push only to their assigned branch, so PRs run one after another. GitHub deletes the branch after a squash merge; the next PR recreates it from `origin/main` with an empty lease (`--force-with-lease=refs/heads/<branch>:`), never overwriting an existing ref. If the branch still exists, merge `origin/main` into it (tree-equal) and push; never force push.
- The coordinator commits only in its own worktree under the scratchpad, never in the main checkout (`docs/development/process.md` section 2, item 6). The main checkout can be stale in a cloud session, so agents read rules from `origin/main`, not from its files.
