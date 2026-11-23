# ui



Part of Bona Vulpes (`ui.bonavulpes.com`). Kind: `static`. Generated from the kit (`~/personal/kit`), see `.copier-answers.yml`.

## Status
Version in `VERSION`, history in `CHANGELOG.md`, what happened per session in `SESSION_LOG.md`, the user's manual steps in `TODO.md`.

## Run
`scripts/dev.sh` (local dev server in Docker). Checks: `scripts/check.sh` (QA + the kind checks).

## Deploy
- dev: every push to `main` (CI) or `scripts/deploy.sh dev` -> `dev.ui.bonavulpes.com`
- prod: when the release-please PR (version + CHANGELOG from conventional commits) is merged -> CI deploys `ui.bonavulpes.com`
- one-time: put `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `.env`, then `scripts/ci-secrets.sh` and `scripts/deploy.sh setup`.

## Dev login (non-production only)
Dev deployments (`dev.ui.bonavulpes.com`, preview URLs) ask for a shared username/password (`~/.config/dev-users`,
set by `kit/scripts/dev-users-sync.sh`); production never does. Code: `gate/gate.ts`, `functions/_middleware.ts`.

## Layout
```
site/                                    plain HTML/CSS/JS, served as is
functions/ gate/                         Pages Functions (dev gate middleware)
scripts/       qa, check, dev, deploy, ci-secrets (from the kit; keep them generic)
docs/          plans, docs/decisions/NNNN-title.md (short ADRs)
```
