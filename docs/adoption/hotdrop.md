# hotdrop: kit adoption report (2026-12-12, kit 1.0.0-alpha)

Summary: HotDrop's only web screen is one static install page (31 lines, no own CSS, no JS). It uses 4 kit parts, but uses the wrong one for the main content: the two install commands sit in `bv-code`, the kit's join-code box (display font, huge letter-spacing), and that part overflows a 390 px phone (page is 582 px wide, sideways scroll). The kit copy is stale and unstamped, no kit check runs, and there is no CSP.
Effort: **S** (9 small tasks, one PR chunk, about 1 to 2 hours for one Sonnet worker). One page, no behaviour, no data; the only real design call is how to show a copyable command.

## Today

Scanner (`scripts/kit-adoption.py ~/personal/hotdrop`, kit 1.0.0-alpha, run 2026-12-12):

| 1 kit copy | 2 screens | 3 parts used | 4 own CSS | 5 theme | 6 conventions | 7 behaviour | 8 states | 9 shell | 10 a11y | 11 gaps |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 1 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |

- Kit copy: `public/bv/` (`bv.css` 125 KB, `bv.js`, `bv-tokens.css`, `bv-scoped.css` 110 KB, `fonts/`), committed, loaded by `<script src="/bv/bv.js">` and `<link href="/bv/bv.css">` (`public/index.html:9-10`). No `bv.version`, no `/* Bona Vulpes UI <version> */` header, so nobody can tell which kit version it is or whether it was edited. The current kit `bv.css` is 155 KB, so this is a clearly older copy (assumption: pre-0.8, same as todo-v2's).
- Parts used (4 of 113): `bv-container`, `bv-empty` (+ `__title`), `bv-card` (x2), `bv-code` (+ `__text`) (x2). No button, no header, no list, no nav, no `bv-data.js`, no events.
- One screen: `public/index.html` (install page). The Worker (`src/`) serves no HTML. The CLI (`cli/`, Rust, terminal output with `println!`) is out of scope: the kit has no terminal target.
- `app-conventions.py ~/personal/hotdrop` prints 1491 problems, all of them from the vendored `public/bv/bv.css` (it scans the unstamped copy and reports the kit's own CSS as "overrides"); the app's own files are clean. The adoption scanner excludes the copy and reports section 6 clean.
- Checks: `scripts/check.sh` + `scripts/check-local.sh` (cargo fmt/clippy/test only). Neither `app-conventions.py` nor `kit-audit.py` runs anywhere. The kit's responsive gate does not run either: `check.sh:49-56` only offers it for kind `web`/`static`, and hotdrop is kind `worker`.

Screens looked at: `~/.cache/review/adoption/hotdrop/` (`{light,dark}-{phone,desk}-_.png`, Firefox, headless, the `public/` folder served by a throwaway `python:3.12-slim` container, stopped afterwards). What I saw:
- Phone, light and dark: the install commands render in Fredoka 800 at about 2rem with wide letter-spacing; the long word `hotdrop.bonavulpes.com/` does not wrap, so the box runs past the card and the page scrolls sideways (`scrollWidth` 582 on a 390 px viewport). Console: no errors.
- Desktop: the commands wrap over three lines, in a display font that makes `l`, `1`, `|` and `-` hard to tell apart. This is text people must copy exactly into a shell.
- The `<h1>` ("HotDrop") is as small as body text: `bv-empty__title` is the empty-state title, not a page heading. The page reads as an unfinished empty state, not an install page.

## Weaknesses and bad usage

1. **Install commands in the wrong kit part, and it breaks on phones.** `public/index.html:21` and `:26` put the PowerShell and shell one-liners in `bv-code` / `bv-code__text`. In the kit `bv-code` is the game-lobby join code (`src/pages.css:52-53`: `font-family: var(--bv-font-display); font-weight: 800; font-size: clamp(2rem, ...); letter-spacing: .15em`). A long unbreakable command overflows (page 582 px wide at 390). The kit's own docs contradict each other here (`docs/components.mjs:121` calls `bv-code` a "code block"; `site/templates.html:340-345` uses it for a 4-letter room code), which invites exactly this misuse. Matters for: a11y/usability (sideways scroll, hard-to-read characters in something users must type exactly), consistency.
2. **No copy button for a copy-and-paste page.** The whole page exists so the user copies one line; today they must select it by hand (on a phone, hard). The kit lobby template shows a copy button, but `src/bv.js` has no copy behaviour (grep: nothing), so even the kit demo's button does nothing. See gap G1.
3. **Stale, unstamped kit copy; kit checks not wired.** `public/bv/` has no `bv.version`; `scripts/check-local.sh` only runs cargo; nothing runs `app-conventions.py` / `kit-audit.py` (scanner section 11). Nothing stops a hand edit or a future `style=`. 117 KB of the copy is unused (`bv-scoped.css`, `bv-tokens.css`; never referenced by the page).
4. **No Content-Security-Policy.** `public/_headers:1-3` only sets `nosniff` and a referrer policy. The page has no inline script or style, so a strict CSP (`default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:`) would work today; it is the cheapest security win on the repo and only gets harder after JS is added.
5. **Page structure is an empty-state, not a page.** `index.html:14-17`: `<section class="bv-empty">` with `<h1 class="bv-empty__title">`. No `bv-header` (brand), no `bv-footer` (version, link to the repo or `latest.json`), no icon. Heading hierarchy is fine (one h1, then h2s) but the h1 looks smaller than the h2s.
6. **No favicon / theme-color / manifest.** `index.html:3-8` has none. Each load asks for `/favicon.ico` (assumption: it 404s; I did not check the deploy). Brand polish, not a kit rule.
7. **Raw `latest.json` link** (`index.html:28`) outside any part, with no label of what it is. Machine-readable metadata for the installers, not something a user clicks.
8. **`bv.js` loaded blocking in `<head>` and used for nothing** (`index.html:9`). The page has no kit behaviour today. It becomes needed once a copy button or tabs are added; until then it is 30 KB of dead script. (The kit README itself says to put it in `<head>`, so this is minor.)
9. **No responsive/visual gate for this page** (`check.sh:49-56` skips worker kind; no `responsive.conf`). The overflow in item 1 shipped because nothing looks at phone width.

## Kit gaps

Each one is a candidate request (`docs/KIT-REQUESTS.md`), one task each.

- **G1. Copyable command/snippet part (shared: todo-v2 K1 device key, tricky room code and join link).** Need: show a one-line command or secret with a one-tap copy button and a "Copied" toast. Kit today: `pre`/`code` base styles (scrolls sideways, readable mono font, `src/base.css:30-34`) and `bv-code` (join code, display font, no copy behaviour). Done when: a part (for example `bv-snippet` or `bv-code--command` + `data-bv-copy`) exists in the demo with a `bv:copy` event, mono font, wrapping or horizontal scroll at 320 px, and the lobby template's copy button actually works.
- **G2. `bv-code` is documented two ways and overflows (kit bug + docs).** Need: `docs/components.mjs:121` and the lobby template agree on what `bv-code` is; `bv-code__text` must not push a container wider than the viewport (`overflow-wrap: anywhere` or `min-inline-size: 0`). Done when the components page says "join code", the demo at 320 px has no sideways scroll with a 30-character value, and the gate (`responsive`) covers it.
- **G3. Landing / install page template.** Need: hero (brand, h1, one-line pitch), 1-3 steps with a command each, a footer. Kit today: `bv-empty` (a state), `bv-auth` (sign-in) and `bv-prose`; no marketing/landing template in `site/templates.html`. Done when `templates.html` has a "landing" section (header, hero, steps with snippet, footer) that passes the template gate. (Ask whether one app justifies it; sumoduel or bonavulpes-site may want it too: unverified.)

- **G4. Responsive gate for `worker` kind (belongs to `~/personal/kit`, not `ui`).** `scripts/check.sh:49-56` runs `responsive-check.sh` only for `web`/`static`, and the template ships that script only when `has_fn` is set (`kit/template/scripts/`). A worker app with static pages (hotdrop, todo) can never get the gate. Done when a worker app with `responsive.conf` runs the gate in `check.sh` (I have not verified how `has_fn` is meant to be used).

## Changes needed

### A. Foundation

1. **Vendor the current kit the documented way.** Run `~/personal/ui/scripts/vendor.sh public/bv`. Done when `public/bv/bv.version` exists, `python3 -I ~/personal/ui/scripts/kit-audit.py ~/personal/hotdrop` says `current`, and the page still loads from `/bv/`.
2. **Add `scripts/vendor-kit.sh`** (one line calling `ui/scripts/vendor.sh public/bv`; remove `bv-scoped.css`, `bv-tokens.css` and `flags/` after it if the page does not use them) and mention it in `CLAUDE.md`. Done when running it twice changes no file.
3. **Wire the conventions test into `scripts/check-local.sh`**: `python3 -I public/bv/app-conventions.py public` (app files only, so the copy is not scanned) before the cargo steps. Done when `scripts/check.sh` fails after adding one `style=` to `index.html`.
4. **Add a CSP to `public/_headers`**: `/*` gets `Content-Security-Policy: default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; frame-ancestors 'none'` (the `/dl/*` redirect is a 302, not a subresource). Done when the page loads in headless Firefox with no CSP console message and `install.sh` / `install.ps1` still download with `curl -fsSL` / `irm` (they are plain files; check the response headers do not matter to them).

### B. Install page (`public/index.html`)

5. **Replace `bv-code` with the kit's readable code block now.** Use `<pre><code>` (base styles: mono, sunken, scrolls sideways) for the two commands, inside their `bv-card`s. Add `// kit: G1` as an HTML comment where the copy button will go (the kit rule: no hand-built copy button). Done when at 390 px `document.documentElement.scrollWidth` is 390 in light and dark, the commands are in a mono font, and `l`/`1`/`|` are distinguishable (screenshots looked at).
6. **Make the page a page.** Wrap the content in a `bv-header` with the brand (name + icon) and a `bv-footer` with the version (read from `/dl/latest.json`, `data-bv-format` only if bv-data is loaded; otherwise leave the version out) and the `latest.json` link labelled "Latest release (JSON)". Make the title a real `<h1>` with a one-line pitch under it (no `bv-empty`). Done when the h1 is visibly the largest text, one h1 only, and the page has a header and a footer landmark.
7. **Use the kit's copy button once G1 ships** (`data-bv-copy` or the part G1 produces), `bvToast("Copied")`. Done when tapping the button puts the exact command on the clipboard (check with `navigator.clipboard.readText()` in Playwright) and a toast shows. Until G1 ships this task waits; do not hand-roll it.
8. **Add favicon, `theme-color` and (optional) manifest** from the Bona Vulpes fox icon: `<link rel="icon" href="/icon.svg">`, `<meta name="theme-color">` using the kit accent. Done when `/favicon.ico` is not requested and the tab shows the icon. (Icon choice may need the user.)

### C. Gate

9. **Look at the page at phone and desktop on every change.** Either add `responsive.conf` + the kit responsive gate (blocked: the kit's `check.sh` only runs it for `web`/`static`, see gap G4) or add a 20-line Playwright check to `scripts/check-local.sh` that loads `public/index.html` at 390 and 1440 and fails on sideways scroll or a console error. Done when item 5's overflow would have failed the check (revert item 5 locally to prove it).

## Risks

- **Install scripts are the product.** `public/install.sh` / `install.ps1` are served from the same `public/`; a CSP or `_headers` change must not touch them (test with `scripts/test-install.sh`). The page itself carries no secrets (CLAUDE.md: never show file contents; this page shows none).
- **Copy button needs `bv.js` and kit gap G1.** Until the kit ships it, the page offers selectable text only; do not hand-build one.
- **Visual calls for the user:** the hero/brand look (item 6) and the icon (item 8). Show before/after shots.
- **Not checked:** the deployed site (`hotdrop.bonavulpes.com`; I only served `public/` locally, the Worker routes `/dl/*` redirects were not exercised); the Windows/macOS installers; keyboard and screen-reader use; Safari/WebKit (screenshots are Firefox only); whether `/favicon.ico` 404s in production; `kit-adoption.py` Android/Compose sections (not applicable).
