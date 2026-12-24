# Versioning

## The promise
Versions read **Massive.Major.Minor**, as semver `major.minor.patch`.

- **Minor**: fixes. No change to markup or tokens an app relies on.
- **Major**: new parts, tokens, attributes and events, and deprecations. Never removes anything.
- **Massive**: the owner's call. May remove or rename; the only bump that can break an app, and it ships with an upgrade section.

The public contract is class names, `data-bv-*` attributes, `--bv-*` tokens and `bv:*` events. The internal DOM that `bv.js` builds is not.

## Deprecations
A deprecated class logs once per page in the console: `bv: .bv-old is deprecated: use bv-new; removed in X.Y.Z`. It keeps working for at least one minor release, and for the whole major. Old token names stay as aliases until the next Massive. Fix the warning when you see it, before the next upgrade.

## Frozen API
`api/baseline.json` lists every class, part, modifier, token, `data-bv-*` attribute, `bv:*` event and global function. The quick check fails when anything in it is gone or renamed, which needs a Massive bump. New public API also fails until it is accepted on purpose.

```
node scripts/api-check.mjs --accept
```

## What changed, per release
`scripts/api-diff.sh <from> [<to>]` lists what was added, deprecated and removed between two versions (`<to>` defaults to the working tree). `scripts/api-diff.sh --write` puts the list in `docs/API-CHANGES.md`, which the Upgrade page shows; then run `scripts/build.sh` and commit both. The check fails, and so nothing is released, while the list is missing or out of date: after an API change, and on the first change after a release.
