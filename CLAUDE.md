# ui: notes for Claude

House rules: `~/personal/CLAUDE.md`, stack: `~/personal/STACK.md`. Brief: `README.md`. `TODO.md` holds the user's steps, Claude's tasks and ideas.
Kind `static`, from the kit (`.copier-answers.yml`); `scripts/` are kit-owned, so improve them in `~/personal/kit`
and flow the change with `~/personal/kit/scripts/update.sh`, don't fork them here.

## How to check
`scripts/check.sh` must be green before every commit/push (it is what CI runs). Fix the cause, never skip a step.

## Rules
- main only; pushing main deploys **dev** only. Prod ships when the release-please PR is merged (same CI run).
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`...): `fix` bumps the last number, `feat` the middle one
  (Massive.Major.Minor = semver major.minor.patch). The Massive number is the user's: never use `!` or
  `BREAKING CHANGE` without their say (to reach 1.0.0 use a `Release-As: 1.0.0` footer when told).
- CI logic lives in the kit (`nunobartolomeu-dev/kit`, tag `v0`); `.github/workflows/*.yml` here are thin callers.
- Before finishing a task, write What/Why/Open in today's entry of `SESSION_LOG.md` and commit it with the work
  (a hook appends the commit list at session end).
- Decisions worth remembering: `docs/decisions/NNNN-title.md`, a few lines each.
- Keep this file short: pointers, not histories.

## Design system (2026-11-23)
`src/*.css` -> `scripts/build.sh` -> `site/v1/bv.css` (commit the output). `scripts/vendor.sh <dir>` copies it elsewhere. See README.
