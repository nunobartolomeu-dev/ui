#!/usr/bin/env python3
"""Kit audit: how far an app goes around the Bona Vulpes UI kit. Usage: scripts/kit-audit.py <repo-dir> [--md]

Reports (file:line evidence, counts):
  overrides   app CSS rules that restyle kit classes (.bv-*) instead of using tokens or fixing the kit
  important   !important anywhere in app styles
  inline      style="..." on elements that carry a bv- class
  colours     literal colours in app styles (should be kit tokens / the app's theme block)
  handbuilt   app classes that duplicate a kit part (sheet, modal, avatar, empty, err, tabs, menu, toast...)
  own colours --bv-btn-bg / --bv-btn-fg pairs under 4.5 to 1 in light or dark, half pairs, and ones it cannot read (warning)
  private     app styles that set one of the kit's private --_ names (they break with any kit change)
  theme       app theme blocks (:root, :root[data-app-theme]) that set bg/panel/ink/muted/line as one plain value, not a light-dark() pair (warning)
  vendored    copies of bv.css / bv.js in the repo, the kit commit they came from and whether they match the current kit build
  compose     (Kotlin) private composables that duplicate Bv* twins, literal Color(0x...) outside a theme file
Exit code 0 always; this is a report, not a gate.
"""

import hashlib
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
try:
    import own_colours  # noqa: E402  (beside this script; -I drops it from sys.path)
except ModuleNotFoundError as e:
    if e.name != "own_colours":
        raise
    own_colours = None
NO_OWN = "own colours NOT CHECKED: own_colours.py is not next to kit-audit.py"

KIT = Path(__file__).resolve().parent.parent / "site" / "v1"
SKIP = re.compile(r"(/bv(-scoped|-tokens)?\.(css|js)$|/installed/|/\.output/|/android/|/ios/|/prototype/|/_app/|node_modules|/build/|/dist/|\.svelte-kit|/\.git/|/\.claude/|/coverage/|/\.tools/|/target/|/\.gradle/|/public/bv/|/static/bv/|/vendor/|playwright-report|/out/)")
STYLE_EXT = {".css", ".scss"}
MARKUP_EXT = {".html", ".svelte", ".tsx", ".jsx", ".vue", ".astro"}
SCRIPT_EXT = {".js", ".ts", ".mjs"}
HANDBUILT = {
    "sheet/modal": r"sheet|modal|drawer|overlay|backdrop|scrim",
    "avatar": r"avatar",
    "empty state": r"empty",
    "error line": r"err|error|invalid",
    "tabs/segmented": r"tabs?|seg|segmented|toggle-group|tab-?bar|bottom-?(?:nav|bar|tabs)|nav-?bar",
    "menu/popover": r"menu|dropdown|popover|kebab",
    "toast/banner": r"toast|snackbar|banner|notice|flash",
    "badge/chip/tag": r"badge|chips?|pill|tags?",
    "seats/lobby": r"seats?|lobby|roster",
    "score": r"scores?|scoreboard",
    "qr code": r"qr|qr-?code",
    "button": r"btn|button|cta",
    "card": r"card|panel|tile",
    "spinner/skeleton": r"spinner|loader|loading|skeleton|shimmer",
    "list row": r"row|item|list",
    "page header": r"topbar|top-bar|page-head|header-bar|screen-header",
    "leaderboard": r"rank|leader|podium",
    "stepper/range": r"stepper|counter|range|slider",
}
SEL_RE = re.compile(r"([^{}]+)\{([^{}]*)\}", re.S)
COLOUR_RE = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(")


KIT_VERSION = (KIT.parent.parent / "VERSION").read_text().strip() if (KIT.parent.parent / "VERSION").exists() else "?"


def _ver(v: str):
    """(core ints, prerelease idents) of a semver string."""
    core, _, pre = v.partition("-")
    return tuple(int(x) for x in core.split(".")), (pre.split(".") if pre else [])


def _pre_key(pre):
    # semver: no prerelease > any prerelease; numeric idents < alphanumeric, numeric compare as ints
    return (1,) if not pre else (0, [(0, int(i), "") if i.isdigit() else (1, 0, i) for i in pre])


def ver_key(v: str):
    """Sort key in semver order.

    >>> ver_key("1.0.0-alpha.2") < ver_key("1.0.0-alpha.10") < ver_key("1.0.0")
    True
    """
    core, pre = _ver(v)
    return core, _pre_key(pre)


def behind(ver: str, kit: str = "") -> str:
    """
    >>> behind("1.0.0-alpha.2", "1.0.0-alpha.10")
    'behind by 1 prerelease'
    >>> behind("1.0.0-alpha.10", "1.0.0")
    'behind by 1 prerelease'
    >>> behind("0.9.3", "1.0.0-alpha.2")
    'behind by 1 massive'
    >>> behind("1.0.0", "1.0.0-alpha.2")
    'up to date'
    """
    kit = kit or KIT_VERSION
    (a, _), (b, _) = _ver(ver), _ver(kit)
    if a == b:
        return "up to date" if ver_key(ver) >= ver_key(kit) else "behind by 1 prerelease"
    return "behind by " + (f"{b[0] - a[0]} massive" if b[0] != a[0] else f"{b[1] - a[1]} major" if b[1] != a[1] else f"{b[2] - a[2]} minor")


def files(root: Path):
    for p in root.rglob("*"):
        if p.is_file() and not SKIP.search("/" + str(p.relative_to(root))) and p.suffix in STYLE_EXT | MARKUP_EXT | SCRIPT_EXT | {".kt"}:
            yield p


def styles_of(p: Path, text: str):
    """(css, line offset) chunks: whole file for .css, <style> blocks for markup."""
    if p.suffix in STYLE_EXT:
        yield text, 0
    elif p.suffix in MARKUP_EXT:
        for m in re.finditer(r"<style[^>]*>(.*?)</style>", text, re.S):
            yield m.group(1), text[: m.start(1)].count("\n")


def line_of(css: str, idx: int, off: int) -> int:
    return off + css[:idx].count("\n") + 1


def audit(root: Path):
    r = {k: [] for k in ("overrides", "important", "inline", "colours", "handbuilt", "vendored", "compose", "theme", "own", "private")}
    kit_css = hashlib.sha256((KIT / "bv.css").read_bytes()).hexdigest() if (KIT / "bv.css").exists() else ""
    for p in root.rglob("bv.css"):
        if str(p).startswith(str(KIT)) or re.search(r"node_modules|/\.claude/|/\.output/|/installed/|/android/|/_app/", str(p)):
            continue
        same = hashlib.sha256(p.read_bytes()).hexdigest() == kit_css
        ver = (re.search(r"Bona Vulpes UI (\d+\.\d+\.\d+)", p.read_text(errors="ignore")[:200]) or [None, None])[1]
        rec = p.parent / "bv.version"
        commit = ""
        if rec.exists():
            stamp = rec.read_text()
            ver = ver or stamp.split()[1]
            commit = (re.search(r"^commit (\S+)$", stamp, re.M) or ["", ""])[1]
        if same:
            state = f"current ({KIT_VERSION})"
        elif ver:
            state = f"OUT OF DATE: {ver}, kit is {KIT_VERSION} ({behind(ver)})"
        else:
            state = "OUT OF DATE vs ui/site/v1/bv.css (no version stamp: pre-0.8 copy)"
        r["vendored"].append(f"{p.relative_to(root)}: {state}" + (f", commit {commit}" if commit else ""))
    kit_private = set(re.findall(r"(?<![\w-])(--_[\w-]+)", (KIT / "bv.css").read_text())) if (KIT / "bv.css").exists() else set()
    tokens = own_colours.root_tokens((Path(__file__).resolve().parent.parent / "src" / "tokens.css").read_text()) if own_colours else {}
    sheets = [(p, css, off) for p in files(root) if p.suffix != ".kt" for css, off in styles_of(p, p.read_text(errors="ignore"))]
    app_css = "\n".join(css for _, css, _off in sheets)
    for p, css, off in sheets:
        rel = p.relative_to(root)
        if own_colours:
            r["own"] += [f"{rel}:{line_of(css, i, off)} {msg}" for i, msg in own_colours.check(css, tokens, app_css)]
        for m in re.finditer(r"(?<![\w-])(--_[\w-]+)\s*:", css):
            if m[1] in kit_private:
                r["private"].append(f"{rel}:{line_of(css, m.start(), off)} `{m[1]}` is private to the kit; use a public token")
    for p in files(root):
        rel = p.relative_to(root)
        try:
            text = p.read_text(errors="ignore")
        except OSError:
            continue
        if p.suffix == ".kt":
            for m in re.finditer(r"^\s*(?:private\s+|internal\s+)?fun\s+(Btn|Button|Card|TopBar|Segmented|Seg|Badge|Chip|Avatar|Dialog|Sheet|Switch|Slider)\s*\(", text, re.M):
                r["compose"].append(f"{rel}:{text[: m.start()].count(chr(10)) + 1} own `{m.group(1)}` composable (kit has a Bv* twin or should)")
            if "Theme" not in p.name and "Tokens" not in p.name and "Color" not in p.name:
                for m in re.finditer(r"Color\(0x[0-9A-Fa-f]{6,8}\)", text):
                    r["compose"].append(f"{rel}:{text[: m.start()].count(chr(10)) + 1} literal {m.group(0)}")
            continue
        for css, off in styles_of(p, text):
            for m in SEL_RE.finditer(css):
                sel, body = m.group(1).strip().split("\n")[-1].strip(), m.group(2)
                if sel.startswith("@") or not body.strip():
                    continue
                ln = line_of(css, m.start(1) + len(m.group(1).rstrip()) - 1, off)
                if ".bv-" in sel or "[class*=bv-" in sel:
                    r["overrides"].append(f"{rel}:{ln} `{sel[:90]}`")
                if re.search(r":root|\bhtml\b", sel):
                    for d in re.finditer(r"(--bv-(?:bg|panel|ink|muted|line))\s*:\s*([^;]+)", body):
                        if not re.match(r"light-dark\(|var\(", d.group(2).strip()):
                            r["theme"].append(f"{rel}:{ln} `{d.group(1)}: {d.group(2).strip()[:30]}` is one value; give light-dark(day, night) (the same value twice is fine)")
                if "!important" in body:
                    r["important"].append(f"{rel}:{ln} `{sel[:70]}` ({body.count('!important')}x)")
                if COLOUR_RE.search(body) and not re.search(r":root|\[data-theme|html\b|@theme", sel):
                    r["colours"].append(f"{rel}:{ln} `{sel[:70]}`")
                own = [c for c in re.findall(r"\.([a-zA-Z][\w-]*)", sel) if not c.startswith("bv-")]
                for kind, pat in HANDBUILT.items():
                    hit = next((c for c in own if re.fullmatch(rf"(?:[\w-]*[-_])?(?:{pat})(?:[-_][\w-]*)?", c, re.I)), None)
                    if hit:
                        r["handbuilt"].append(f"{kind}: `.{hit}` {rel}:{ln}")
                        break
        if p.suffix in MARKUP_EXT:
            for m in re.finditer(r"""class=["'{][^"'}]*\bbv-[^"'}]*["'}][^>]*\bstyle=|\bstyle=["'{][^>]*class=["'{][^"'}]*\bbv-""", text):
                r["inline"].append(f"{rel}:{text[: m.start()].count(chr(10)) + 1}")
    return r


def main():
    root = Path(sys.argv[1]).resolve()
    r = audit(root)
    hb = {}
    for x in r["handbuilt"]:
        hb.setdefault(x.split(":")[0], []).append(x.split(": ", 1)[1])
    print(f"## Kit audit: {root.name}\n")
    print("| Check | Count |\n|---|---|")
    for k in ("overrides", "important", "inline", "colours", "own", "private", "handbuilt", "compose"):
        print(f"| {k} | {'not checked' if k == 'own' and not own_colours else len(r[k])} |")
    print(f"| vendored copies | {len(r['vendored'])} |\n")
    if not own_colours:
        print(NO_OWN + "\n")
    for k, title in (("vendored", "Vendored kit"), ("overrides", "Kit classes restyled by the app"), ("important", "!important"),
                     ("inline", "Inline styles on kit elements"), ("colours", "Literal colours outside the theme block"), ("own", "Own button colours"), ("private", "Private kit names set by the app"), ("theme", "Theme blocks without a light/dark pair"), ("compose", "Compose")):
        if r[k]:
            print(f"### {title}\n" + "\n".join(f"- {x}" for x in r[k][:40]) + (f"\n- ... and {len(r[k]) - 40} more" if len(r[k]) > 40 else "") + "\n")
    if hb:
        print("### Hand-built parts (kit equivalents exist or should)")
        for kind, xs in sorted(hb.items(), key=lambda kv: -len(kv[1])):
            print(f"- **{kind}** ({len(xs)}): " + ", ".join(xs[:8]) + (" ..." if len(xs) > 8 else ""))


def runs_alone() -> bool:
    """A copy without own_colours.py still reports, and says what it skipped."""
    with tempfile.TemporaryDirectory() as d:
        copy = Path(d, "scripts", "kit-audit.py")
        copy.parent.mkdir()
        copy.write_text(Path(__file__).read_text())
        Path(d, "VERSION").write_text("0.0.0")
        run = subprocess.run([sys.executable, "-I", str(copy), d], capture_output=True, text=True)
    ok = run.returncode == 0 and NO_OWN in run.stdout
    if not ok:
        print(f"copy without own_colours.py failed:\n{run.stderr}")
    return ok


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        import doctest
        failed = doctest.testmod().failed + (not runs_alone())
        sys.exit(1 if failed + (doctest.testmod(own_colours).failed if own_colours else 0) else 0)
    main()
