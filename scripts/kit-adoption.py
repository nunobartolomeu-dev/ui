#!/usr/bin/env python3
"""Kit adoption scan: how an app uses the Bona Vulpes UI kit. Read-only. Usage: python3 -I scripts/kit-adoption.py <repo-dir> [--json]

One report per app, ten sections (kit copy, stack, kit parts, own CSS, theme, conventions, behaviour, states and data, shell,
accessibility smells), each finding as file:line evidence (10 shown per category, "+N more"), and a one-line score table on top.
Reuses scripts/kit-audit.py (overrides, colours, !important, hand-built parts, theme pairs, Compose) and scripts/app-conventions.py
(vendored, inline, colours, overrides, alt) by loading them with a pruned file walk (node_modules, build output, .git and vendored
kit copies are never read). Heuristics, not proofs: a finding is a place to look. Exit code 0 always.
"""
import contextlib
import fnmatch
import hashlib
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT_ROOT = HERE.parent
KIT = KIT_ROOT / "site" / "v1"
PRUNE = {"node_modules", ".git", ".claude", "build", "dist", ".svelte-kit", ".output", ".tools", "coverage", "target", ".gradle",
         "playwright-report", ".next", ".cache", "out", "__pycache__", ".venv", ".idea", ".wxt", ".turbo", "installed", "_app",
         "prototype", "e2e", "tests", "test", "__tests__", "fixtures"}  # plus every dot-directory
NOT_UI = {"devtools", "console", "scripts"}  # dev tooling and console code: scanned only for check wiring, never as app UI
NATIVE = {"android", "ios"}  # build copies: kit files are listed, nothing else is read
STYLE_EXT, MARKUP_EXT, SCRIPT_EXT = {".css", ".scss"}, {".html", ".svelte", ".tsx", ".jsx", ".vue", ".astro"}, {".js", ".ts", ".mjs", ".jsx", ".tsx"}
KIT_NAMES = ["bv.css", "bv.js", "bv.mjs", "bv-data.js", "bv-data.mjs", "bv-tokens.css", "bv-scoped.css", "bv-mock.js"]
KIT_FILE = re.compile(r"^(bv(-[a-z]+)?\.(css|js|mjs|d\.ts)|format\.d\.ts|charts\.d\.ts|bv\.version|app-conventions\.py)$")
CAP = 10
MAX_BYTES = 1_500_000


def is_kit_banner(p):
    try:
        with open(p, errors="ignore") as f:
            return re.search(r"Bona Vulpes UI \S+ bv", f.read(300)) is not None
    except OSError:
        return False


def load(name, fname, strip_main=False):
    src = (HERE / fname).read_text()
    if strip_main:
        src = re.sub(r"\nmain\(\)\s*$", "\n", src)
    spec = importlib.util.spec_from_loader(name, loader=None)
    mod = importlib.util.module_from_spec(spec)
    mod.__file__ = str(HERE / fname)
    exec(compile(src, str(HERE / fname), "exec"), mod.__dict__)
    return mod


audit_mod = load("kit_audit", "kit-audit.py")
conv_mod = load("app_conventions", "app-conventions.py", strip_main=True)
HANDBUILT = audit_mod.HANDBUILT


class Scan:
    """One pruned walk: app files by extension, kit copies, text cache."""

    def __init__(self, root: Path):
        self.root = root
        self.cfg = {}
        if (root / ".kit-adoption.json").exists():  # {"ignore": [path prefix or glob], "own_class_prefixes": [...], "own_classes": [...]}
            try:
                self.cfg = json.loads((root / ".kit-adoption.json").read_text())
            except ValueError:
                pass
        self.files, self.kit_copies, self.fonts_dirs = [], {}, {}
        self.tracked, self.tracked_dirs = self.git_files(root)  # .gitignore is respected inside a git repo (build output, generated copies)
        for d, dirs, names in os.walk(root):
            dp = Path(d)
            rel = dp.relative_to(root)
            dirs[:] = sorted(x for x in dirs if x not in PRUNE | NOT_UI and not x.startswith(".") and not self.ignored(str(rel / x))
                             and (self.tracked_dirs is None or str(rel / x) in self.tracked_dirs))
            native = bool(NATIVE & set(rel.parts))
            for n in sorted(names):
                p = dp / n
                if self.tracked is not None and str(rel / n) not in self.tracked:
                    continue
                if re.fullmatch(r"test([-_.][\w.-]*)?\.(js|ts|mjs)", n):  # a test script is not app UI
                    continue
                if n in KIT_NAMES or n == "bv.version":
                    self.kit_copies.setdefault(dp, []).append(n)
                    continue
                if dp.name == "fonts" and n.endswith(".woff2"):
                    self.fonts_dirs.setdefault(dp, []).append(n)
                if native or KIT_FILE.match(n) or re.search(r"\.(test|spec|check|config)\.\w+$", n) or self.ignored(str(rel / n)):
                    continue
                if p.suffix in {".css", ".js", ".mjs"} and is_kit_banner(p):  # a renamed or unstamped kit copy
                    continue
                if p.suffix in STYLE_EXT | MARKUP_EXT | SCRIPT_EXT | {".kt", ".rs"} and p.stat().st_size < MAX_BYTES:
                    self.files.append(p)
        self._t = {}

    @staticmethod
    def git_files(root):
        """(set of files, set of their parent dirs) from `git ls-files -co --exclude-standard`, or (None, None) outside a git repo."""
        try:
            r = subprocess.run(["git", "-C", str(root), "ls-files", "-co", "--exclude-standard", "-z"], capture_output=True, timeout=10)
        except (OSError, subprocess.SubprocessError):
            return None, None
        if r.returncode != 0:
            return None, None
        files = {x for x in r.stdout.decode(errors="ignore").split("\0") if x}
        dirs = {"."}
        for f in files:
            parts = f.split("/")[:-1]
            dirs |= {"/".join(parts[:i]) for i in range(1, len(parts) + 1)}
        return files, dirs

    def ignored(self, rel):
        rel = rel.lstrip("./")
        return any(rel == g.rstrip("/") or rel.startswith(g.rstrip("/") + "/") or fnmatch.fnmatch(rel, g) for g in self.cfg.get("ignore", []))

    def own(self, cls):
        """App-owned content class (game tiles...) that is not a kit copy, per .kit-adoption.json."""
        return cls in self.cfg.get("own_classes", []) or any(cls.startswith(x) for x in self.cfg.get("own_class_prefixes", []))

    def text(self, p):
        if p not in self._t:
            try:
                t = p.read_text(errors="ignore")
                if p.suffix in {".js", ".ts", ".mjs"}:  # code in comments is not code
                    t = blank(t, r"(?<![:\"'`\w\\])//[^\n]*|/\*.*?\*/")
                self._t[p] = t
            except OSError:
                self._t[p] = ""
        return self._t[p]

    def rel(self, p):
        return str(p.relative_to(self.root))

    def by_ext(self, exts):
        return [p for p in self.files if p.suffix in exts]


def scored(findings):
    """Score of a findings dict: every category except the ones marked (info)."""
    return sum(len(v) for k, v in findings.items() if "(info)" not in k)


def ln(text, idx):
    return text.count("\n", 0, idx) + 1


def ev(S, p, idx, note=""):
    t = S.text(p)
    return f"{S.rel(p)}:{ln(t, idx)}" + (f" {note}" if note else "")


def blank(text, pat, flags=re.S):
    """Blank out matches (keep newlines) so line numbers stay right."""
    return re.sub(pat, lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=flags)


def markup_only(text):
    return blank(text, r"<style[^>]*>.*?</style>|<script[^>]*>.*?</script>|<!--.*?-->")


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


# ---------------------------------------------------------------- 1 kit copy
def kit_version_of(p: Path):
    rec = p.parent / "bv.version"
    if rec.exists():
        try:
            return rec.read_text().splitlines()[0].split()[1]
        except IndexError:
            pass
    m = re.search(r"Bona Vulpes UI (\S+) bv", p.read_text(errors="ignore")[:300])
    return m.group(1) if m else None


def sec_kitcopy(S):
    kit_ver = (KIT_ROOT / "VERSION").read_text().strip()
    out, copies = {"kit_version": kit_ver, "copies": [], "loading": [], "compose": []}, []
    for d, names in sorted(S.kit_copies.items()):
        files = []
        for n in sorted(x for x in names if x != "bv.version"):
            p, ref = d / n, KIT / n
            ver = kit_version_of(p) if n in ("bv.css", "bv.js") else None
            if not ref.exists():
                st = "not in kit"
            elif sha(p) == sha(ref):
                st = "current"
            elif ver and ver != kit_ver:
                st = f"behind ({ver}, kit {kit_ver})"
            elif ver:
                st = "edited (same version stamp, different bytes)"
            else:
                st = "differs from kit (no version stamp: old or edited)"
            files.append({"name": n, "version": ver, "state": st})
        entry = {"dir": S.rel(d) or ".", "stamped": "bv.version" in names, "files": files, "build_copy": bool(NATIVE & set(d.relative_to(S.root).parts))}
        fd = d / "fonts"
        if fd.is_dir():
            fonts = sorted(x.name for x in fd.glob("*.woff2"))
            stale = [f for f in fonts if (KIT / "fonts" / f).exists() and sha(fd / f) != sha(KIT / "fonts" / f)]
            entry["fonts"] = f"{len(fonts)} woff2" + (f", {len(stale)} differ from kit" if stale else ", current")
        copies.append(entry)
    out["copies"] = copies
    # how it is loaded
    kitref = re.compile(r"""[\w./@:-]*\bbv(?:-data|-tokens|-scoped)?\.(?:css|js|mjs)\b""")
    loads, kinds = [], Counter()
    for p in S.files:
        if p.suffix == ".kt":
            continue
        t = S.text(p)
        for m in kitref.finditer(t):
            line = t[t.rfind("\n", 0, m.start()) + 1: t.find("\n", m.end())]
            if not re.search(r"<link|<script|import|@import|src=|href=|from |require|url\(", line):
                continue
            ref = m.group(0)
            kind = "CDN" if re.search(r"https?://|^//", line[: line.find(ref) + len(ref)].split("=")[-1] if "=" in line else line) and re.search(r"https?://[^\"' )]*bv", line) else \
                "npm" if re.search(r"@bonavulpes/|from ['\"]bonavulpes", line) else "vendored"
            kinds[kind] += 1
            loads.append((kind, f"{S.rel(p)}:{ln(t, m.start())} {kind}: {ref}"))
    pj = S.root / "package.json"
    if pj.exists() and re.search(r'"@?bonavulpes[^"]*"\s*:', pj.read_text(errors="ignore")):
        kinds["npm"] += 1
        loads.append(("npm", "package.json: bonavulpes dependency"))
    out["load_kinds"] = dict(kinds)
    out["loading"] = [x[1] for x in loads]
    # Compose twin
    for d, dirs, names in os.walk(S.root):
        dirs[:] = [x for x in dirs if x not in PRUNE and not x.startswith(".")]
        if "BvTokens.kt" in names:
            p, ref = Path(d) / "BvTokens.kt", KIT_ROOT / "compose" / "src" / "com" / "bonavulpes" / "ui" / "BvTokens.kt"
            parts = []
            for n in sorted(x for x in names if x.startswith("Bv") and x.endswith(".kt")):
                r = ref.parent / n
                parts.append(f"{n} " + ("current" if r.exists() and sha(Path(d) / n) == sha(r) else "differs from kit" if r.exists() else "not in kit"))
            out["compose"].append({"dir": S.rel(Path(d)), "tokens": "current" if ref.exists() and sha(p) == sha(ref) else "behind or edited vs compose/src BvTokens.kt (the file has no version stamp; compared by hash)", "files": parts})
    behind = sum(1 for c in copies if not c["build_copy"] for f in c["files"] if f["state"] != "current")
    behind += sum(1 for c in out["compose"] if c["tokens"] != "current")
    unstamped = sum(1 for c in copies if not c["stamped"] and not c["build_copy"])
    missing = 0 if copies or kinds or out["compose"] else 1
    out["score"] = behind + missing
    out["notes"] = ([f"{unstamped} copy dir(s) without bv.version (cannot verify they are unedited)"] if unstamped else []) + (["no kit copy or kit link found"] if missing else [])
    return out


# ---------------------------------------------------------------- 2 stack
def sec_stack(S):
    deps, pkgs = {}, []
    for pj in [S.root / "package.json"] + sorted(S.root.glob("*/package.json")):
        if pj.exists():
            try:
                j = json.loads(pj.read_text())
                deps.update(j.get("dependencies", {}), **j.get("devDependencies", {}))
                pkgs.append(S.rel(pj))
            except ValueError:
                pass
    kinds = []
    if "@sveltejs/kit" in deps:
        kinds.append("SvelteKit")
    elif "svelte" in deps:
        kinds.append("Svelte")
    if "react" in deps:
        kinds.append("React")
    if "vue" in deps:
        kinds.append("Vue")
    if "wxt" in deps or any(S.root.glob("wxt.config.*")):
        kinds.append("WXT extension")
    elif any((S.root / m).exists() for m in ("manifest.json", "public/manifest.json")) and "manifest_version" in ((S.root / "manifest.json").read_text(errors="ignore") if (S.root / "manifest.json").exists() else ""):
        kinds.append("browser extension (MV3)")
    if (S.root / "Cargo.toml").exists():
        kinds.append("Rust" + (" with HTML templates" if any(p.suffix == ".html" and "templates" in p.parts for p in S.files) else ""))
    kts = [p for p in S.files if p.suffix == ".kt"]
    if kts or any(S.root.glob("*.gradle*")):
        kinds.append("Kotlin" + (" (Compose)" if any("@Composable" in S.text(p) for p in kts[:60]) else ""))
    if "@capacitor/core" in deps:
        kinds.append("Capacitor shell")
    htmls = [p for p in S.files if p.suffix == ".html"]
    if not kinds or (htmls and not kinds):
        kinds.append("plain HTML" if htmls else "unknown")
    screens = []
    if "SvelteKit" in kinds:
        screens = [S.rel(p) for p in S.files if p.name == "+page.svelte"]
    elif "Svelte" in kinds or "Vue" in kinds:
        screens = [S.rel(p) for p in S.files if p.suffix in {".svelte", ".vue"} and {"pages", "views", "screens", "routes"} & set(p.parts)]
    elif "React" in kinds:
        screens = [S.rel(p) for p in S.files if p.suffix in {".tsx", ".jsx"} and {"pages", "views", "screens", "routes"} & set(p.parts)]
    if not screens and any(k.startswith("Kotlin") for k in kinds):
        for p in kts:
            for m in re.finditer(r"fun\s+(\w*(?:Screen|Page))\s*\(", S.text(p)):
                screens.append(ev(S, p, m.start(), m.group(1)))
    if not screens:
        screens = [S.rel(p) for p in htmls if not {"components", "partials", "fragments"} & set(p.parts)]
    comp = sum(len(re.findall(r"@Composable", S.text(p))) for p in kts)
    return {"kinds": kinds, "package_json": pkgs, "screens": screens, "composables": comp, "score": len(screens)}


# ---------------------------------------------------------------- 3 parts
ATTRS = r"((?:[^>{\"']|\{[^}]*\}|\"[^\"]*\"|'[^']*')*)"  # tag attributes; survives `=>` inside {} and quoted >
CLS = re.compile(r"(?<![\w-])bv-[a-z0-9]+(?:(?:__|--|-)[a-z0-9]+)*")
DATA = re.compile(r"data-bv-[a-z0-9-]+")


def base(c):
    return re.split(r"__|--", c)[0]


def kit_parts():
    classes, attrs, pages = set(), set(), {}
    for f in sorted((KIT_ROOT / "src").glob("*.css")):
        if f.name in ("bv.css", "bv-tokens.css"):
            continue
        t = f.read_text(errors="ignore")
        classes |= {c.rstrip("-") for c in re.findall(r"\.(bv-[a-z0-9]+(?:(?:__|--|-)[a-z0-9]+)*)", t)}
        attrs |= set(re.findall(r"\[(data-bv-[a-z0-9-]+)", t))
    for f in (KIT_ROOT / "src").glob("bv*.js"):
        attrs |= set(DATA.findall(f.read_text(errors="ignore")))
    bases = {base(c) for c in classes}
    for f in sorted((KIT_ROOT / "site" / "components").glob("*.html")):
        pages[f.stem] = {base(c) for c in CLS.findall(f.read_text(errors="ignore"))} & bases
    return bases, {a.rstrip("-") for a in attrs}, pages


def sec_parts(S):
    bases, attrs, pages = kit_parts()
    use = Counter()
    for p in S.files:
        if p.suffix in {".css", ".scss", ".kt", ".rs"}:
            continue
        t = S.text(p)
        t = markup_only(t) if p.suffix in MARKUP_EXT else t
        for m in CLS.finditer(t):
            use[m.group(0).rstrip("-")] += 1
        for m in DATA.finditer(t):
            use[m.group(0).rstrip("-")] += 1
    literals = set(re.findall(r"[\"'`](bv-[a-z0-9-]+)[\"'`]", "".join(f.read_text(errors="ignore") for f in (KIT_ROOT / "src").glob("bv*.js"))))
    used_bases = {base(c) for c in use if c.startswith("bv-")}
    compose = Counter()
    for p in S.files:
        if p.suffix == ".kt" and p.name not in ("BvTokens.kt", "BvComponents.kt", "BvControls.kt", "BvModifiers.kt", "BvTheme.kt", "BvWidget.kt"):
            for m in re.finditer(r"(?<![\w.])(Bv[A-Z]\w*)\s*[({]", S.text(p)):
                compose[m.group(1)] += 1
    only = {pg: {b for b in bs if not any(b in o for q, o in pages.items() if q != pg)} for pg, bs in pages.items()}
    unused_comp = [pg for pg, ex in sorted(only.items()) if ex and not (ex & used_bases)]
    return {"classes": {k: v for k, v in use.most_common() if k.startswith("bv-")}, "attrs": {k: v for k, v in use.most_common() if k.startswith("data-bv-")},
            "distinct_used_parts": len(used_bases & bases), "kit_parts": len(bases), "unused_parts": sorted(bases - used_bases),
            "unused_data_attrs": sorted(a for a in attrs if a not in use), "unused_component_pages": unused_comp,
            "unknown_classes": sorted(c for c in use if c.startswith("bv-") and base(c) not in bases and c not in literals)[:30],
            "compose_used": dict(compose.most_common()), "score": len(used_bases & bases) + len(compose)}


# ---------------------------------------------------------------- 4 own css
GLOBAL_EL = re.compile(r"(?:html\s+|body\s+)?(?:small|button|input|select|textarea|a|label|h[1-6]|p|ul|ol|table|dialog|summary|code|pre|hr)(?::[\w-]+(?:\([^)]*\))?)*")
TAILWIND = re.compile(r"(?:(?:sm|md|lg|xl|2xl|hover|focus|dark|active|disabled|group-hover):)*-?(?:flex(?:-\w+)?|grid|inline-flex|block|inline-block|hidden|truncate|relative|absolute|fixed|sticky|"
                      r"(?:gap|space-[xy]|p[xytrbl]?|m[xytrbl]?|w|h|min-w|max-w|min-h|max-h|top|left|right|bottom|z|opacity|col-span|grid-cols|order|basis)-(?:\d+(?:\.\d+)?|px|auto|full|screen|\[[^\]]+\]|\d+/\d+)|"
                      r"text-(?:xs|sm|base|lg|xl|\dxl|center|left|right)|font-(?:bold|medium|semibold|normal|mono)|rounded(?:-\w+)?|items-\w+|justify-\w+|overflow-\w+|shadow(?:-\w+)?|border(?:-[trbl])?|"
                      r"(?:bg|text|border|ring|fill|stroke)-[a-z]+-\d{2,3}|(?:bg|text|border)-(?:white|black|transparent|current))")
def css_chunks(S):
    for p in S.files:
        if p.suffix in STYLE_EXT | MARKUP_EXT:
            for css, off in audit_mod.styles_of(p, S.text(p)):
                yield p, css, off


def sec_css(S, au):
    lines = rules = 0
    own_classes, px = Counter(), {"font-size px": [], "radius px": [], "shadow px": [], "font-family outside tokens": []}
    for p, css, off in css_chunks(S):
        lines += css.count("\n") + 1
        clean = blank(css, r"/\*.*?\*/")
        for m in audit_mod.SEL_RE.finditer(clean):
            sel, body = m.group(1).strip(), m.group(2)
            if sel.startswith("@") or not body.strip():
                continue
            rules += 1
            line = off + css[: m.start()].count("\n") + 1 + clean[m.start(): m.start(2)].count("\n")
            for c in re.findall(r"\.([a-zA-Z_][\w-]*)", sel.split("\n")[-1]):
                if not c.startswith("bv-"):
                    own_classes[c] += 1
            where = f"{S.rel(p)}:{line}"
            if re.search(r":root|^html\b|@theme", sel):
                continue
            for d in re.finditer(r"([\w-]+)\s*:\s*([^;]+)", body):
                prop, val = d.group(1), d.group(2)
                if prop == "font-size" and re.search(r"\b\d+(?:\.\d+)?px\b", val):
                    px["font-size px"].append(f"{where} `{sel[-50:]}` {prop}: {val.strip()[:30]}")
                elif prop.startswith("border") and "radius" in prop and re.search(r"\b\d+(?:\.\d+)?px\b", val):
                    px["radius px"].append(f"{where} `{sel[-50:]}` {prop}: {val.strip()[:30]}")
                elif prop in ("box-shadow", "text-shadow") and re.search(r"\b\d+px\b", val):
                    px["shadow px"].append(f"{where} `{sel[-50:]}` {prop}: {val.strip()[:40]}")
                elif prop == "font-family" and not val.strip().startswith("var("):
                    px["font-family outside tokens"].append(f"{where} `{sel[-50:]}` {val.strip()[:40]}")
        for m in re.finditer(r"@font-face", clean):
            px["font-family outside tokens"].append(f"{S.rel(p)}:{off + css[:m.start()].count(chr(10)) + 1} @font-face (fonts come from the kit)")
    gl = []
    for p, css, off in css_chunks(S):
        clean = blank(css, r"/\*.*?\*/")
        for m in audit_mod.SEL_RE.finditer(clean):
            sel, body = m.group(1).strip(), m.group(2)
            if sel.startswith("@") or not body.strip():
                continue
            for part in re.split(r",(?![^()]*\))", sel.split("\n")[-1]):  # commas inside :is()/:where() do not separate selectors
                if GLOBAL_EL.fullmatch(part.strip()):
                    gl.append(f"{S.rel(p)}:{off + css[: m.start()].count(chr(10)) + 1} `{part.strip()}` (global element rule: restyles the kit's own parts)")
    tw, tw_total = [], 0
    for p in S.files:
        if p.suffix in MARKUP_EXT:
            n = sum(1 for m in re.finditer(r"""\b(?:class|className)\s*=\s*(?:\{\s*)?["'`]([^"'`]*)["'`]""", markup_only(S.text(p))) for c in m.group(1).split() if TAILWIND.fullmatch(c))
            if n:
                tw.append(f"{S.rel(p)}: {n} Tailwind utility classes")
                tw_total += n
    kt = []
    for p in S.files:
        if p.suffix == ".kt" and not re.match(r"Bv\w*\.kt", p.name):
            t = S.text(p)
            for m in re.finditer(r"(?<![\w.])(Button|OutlinedButton|TextButton|FilledTonalButton|Card|ElevatedCard|OutlinedCard|Switch|Slider|Badge)\s*\(", t):
                if "androidx.compose.material3" in t:
                    kt.append(ev(S, p, m.start(), f"Material3 {m.group(1)} (Bv{'Button' if 'Button' in m.group(1) else m.group(1).replace('Elevated', '').replace('Outlined', '')} exists)"))
            for m in re.finditer(r"\bMaterialTheme\b", t):
                kt.append(ev(S, p, m.start(), "MaterialTheme (use BvTheme / BvTokens)"))
    hb = {}
    for x in au["handbuilt"]:
        hb.setdefault(x.split(":")[0], []).append(x.split(": ", 1)[1])
    handbuilt = [f"{k}: {v}" for k, vs in sorted(hb.items(), key=lambda kv: -len(kv[1])) for v in vs if not S.own((re.match(r"`\.([^`]+)`", v) or [0, ""])[1])]
    findings = {"restyles kit class (.bv-*)": au["overrides"], "hand-built kit part (by name)": handbuilt, "literal colours in rules": au["colours"],
                "!important": au["important"], **px, "global element selector (restyles kit parts)": gl, "Compose: own composable / literal colour": au["compose"],
                "Compose: Material3 component or MaterialTheme where a Bv twin exists": kt, f"Tailwind utility classes ({tw_total} in {len(tw)} files; info)": tw}
    return {"lines": lines, "rules": rules, "own_classes": len(own_classes), "findings": findings, "score": scored(findings)}


# ---------------------------------------------------------------- 5 theme
def token_tiers():
    tier, out = "base", {}
    for line in (KIT_ROOT / "src" / "tokens.css").read_text().splitlines():
        m = re.search(r"/\*\s*@tier (\w+)", line)
        if m:
            tier = m.group(1)
        for d in re.finditer(r"(--bv-[\w-]+)\s*:", line):
            out.setdefault(d.group(1), tier)
    return out


def sec_theme(S, au):
    tiers = token_tiers()
    set_tokens, flagged = [], {"base-tier token overridden": [], "component-tier token overridden": [], "colour not a light-dark() pair": [], "raw palette used": [], "unknown --bv token": []}
    palette = {k for k, v in tiers.items() if v == "base" and re.search(r"color|orange|yellow|green|red|blue|grey|gray|ink|white|black", k)}
    colour_tokens = {"--bv-bg", "--bv-panel", "--bv-ink", "--bv-muted", "--bv-line", "--bv-raised"}
    for p, css, off in css_chunks(S):
        clean = blank(css, r"/\*.*?\*/")
        for m in audit_mod.SEL_RE.finditer(clean):
            sel, body = m.group(1).strip().split("\n")[-1].strip(), m.group(2)
            if re.search(r":root|^html\b", sel):
                for d in re.finditer(r"(--bv-[\w-]+)\s*:\s*([^;]+)", body):
                    name, val = d.group(1), d.group(2).strip()
                    line = off + css[: m.start()].count("\n") + 1 + clean[m.start(): m.start(2)].count("\n") + body[: d.start()].count("\n")
                    where = f"{S.rel(p)}:{line} {name}: {val[:36]}"
                    t = tiers.get(name)
                    set_tokens.append(name)
                    if t is None:
                        flagged["unknown --bv token"].append(where)
                    elif t == "base":
                        flagged["base-tier token overridden"].append(where)
                    elif t == "component":
                        flagged["component-tier token overridden"].append(where)
                    if name in colour_tokens and not re.match(r"light-dark\(|var\(|color-mix\(", val):
                        flagged["colour not a light-dark() pair"].append(where)
            for d in re.finditer(r"var\((--bv-[\w-]+)", body):
                if tiers.get(d.group(1)) == "base" and d.group(1) in palette:
                    line = off + css[: m.start()].count("\n") + 1
                    flagged["raw palette used"].append(f"{S.rel(p)}:{line} {d.group(1)} in `{sel[:40]}`")
    flagged["theme set from script (style.setProperty of colour tokens: declare themes as CSS :root[data-theme] blocks with light-dark())"] = []
    for p in S.files:
        if p.suffix in SCRIPT_EXT | {".svelte", ".vue"}:
            t = S.text(p)
            if "--bv-" in t or re.search(r"theme", p.name, re.I):
                for m in re.finditer(r"\.style\.setProperty\(|documentElement\.style\.cssText", t):
                    flagged["theme set from script (style.setProperty of colour tokens: declare themes as CSS :root[data-theme] blocks with light-dark())"].append(ev(S, p, m.start(), m.group(0)))
    return {"overrides": sorted(set(set_tokens)), "findings": flagged, "score": scored(flagged)}


# ---------------------------------------------------------------- 6 conventions
def sec_conv(S):
    class R(type(Path())):
        def rglob(self, pattern):
            for d, dirs, names in os.walk(self):
                dirs[:] = [x for x in dirs if x not in PRUNE | NOT_UI and not x.startswith(".")]
                for n in names:
                    if fnmatch.fnmatch(n, pattern) and (n == "bv.version" or pattern != "*" or not (KIT_FILE.match(n) or (n.endswith((".css", ".js", ".mjs")) and is_kit_banner(Path(d) / n)))):
                        yield Path(d) / n
    orig_path = conv_mod.Path
    conv_mod.Path = R  # the module's functions read this global
    buf, argv = io.StringIO(), sys.argv
    sys.argv = ["app-conventions.py", str(S.root)]
    try:
        with contextlib.redirect_stdout(buf):
            try:
                conv_mod.main()
            except SystemExit:
                pass
    finally:
        sys.argv, conv_mod.Path = argv, orig_path
    by_rule = {}
    for line in buf.getvalue().splitlines():
        m = re.match(r"(\S+:\d+): (\w+): (.*)", line)
        if m:
            fl, _, no = m.group(1).rpartition(":")
            try:
                src = (S.root / fl).read_text(errors="ignore").split("\n")[int(no) - 1]
            except (OSError, IndexError):
                src = ""
            if re.match(r"\s*(//|\*|/\*|<!--|#)", src) or re.search(r"(?<![:\"'])//.*<img", src):
                continue  # inside a comment
            key = m.group(2)
            if key == "inline" and re.search(r"(?<![\w-])style\s*[:=]\s*\{|\bstyle:[\w-]+\s*=|[:@]style\s*=", src) and fl.endswith((".tsx", ".jsx", ".svelte", ".vue")):
                key = "inline-bound (info)"  # framework style bindings go through the CSSOM: CSP-safe, not an inline-style finding
            by_rule.setdefault(key, []).append(f"{m.group(1)} {m.group(3)[:90]}")
    for k, v in by_rule.items():  # the same line is reported once (style= seen as markup and as built in JS)
        seen, out = set(), []
        for x in v:
            loc = x.split(" ", 1)[0]
            if (k, loc) not in seen:
                seen.add((k, loc))
                out.append(x)
        by_rule[k] = out
    return {"findings": by_rule, "score": scored(by_rule)}


# ---------------------------------------------------------------- 7 behaviour
def code_files(S):
    """Scripts plus <script> blocks and inline handlers of markup: (path, text)."""
    for p in S.files:
        if p.suffix in SCRIPT_EXT:
            yield p, S.text(p)
        elif p.suffix in MARKUP_EXT:
            t = S.text(p)
            if p.suffix == ".html":  # only the <script> blocks, so markup attributes do not match code patterns
                chars = list(re.sub(r"[^\n]", " ", t))
                for m in re.finditer(r"<script[^>]*>(.*?)</script>", t, re.S):
                    chars[m.start(1):m.end(1)] = t[m.start(1):m.end(1)]
                yield p, "".join(chars)
            else:
                yield p, blank(t, r"<style[^>]*>.*?</style>|<!--.*?-->")


BEHAVIOUR = {
    "manual open/close class toggling": r"classList\.(?:add|remove|toggle)\(\s*[\"'`](?:open|is-open|show|shown|visible|active|opened|expanded)[\"'`]",
    "manual display toggling": r"\.style\.display\s*=",
    "own toast": r"(?:function|const|let|var)\s+\w*[Tt]oast\w*\s*[=(]|class(?:Name)?\s*=\s*[\"'`][^\"'`]*\btoast\b",
    "own tabs": r"[\"']aria-selected[\"']|(?:function|const|let)\s+(?:render|switch|select|set|show|init|activate|change)\w*Tab\w*\s*[=(]",
    "own theme toggle": r"matchMedia\(\s*[\"'`]\(prefers-color-scheme|setAttribute\(\s*[\"']data-(?:bv-)?theme|localStorage\.\w+\(\s*[\"'][\w-]*theme|color-scheme\s*=",
    "native confirm()/alert()/prompt() (use a kit dialog or toast)": r"(?<![\w.$])(?:window\.)?(?:confirm|alert|prompt)\s*\(\s*[^)\s]",
}


def sec_behaviour(S):
    found = {k: [] for k in BEHAVIOUR}
    events, loaded = Counter(), {"bv.js": [], "bv-data.js": []}
    for p, t in code_files(S):
        for k, pat in BEHAVIOUR.items():
            for m in re.finditer(pat, t):
                found[k].append(ev(S, p, m.start(), m.group(0)[:50].replace("\n", " ")))
        for m in re.finditer(r"[\"'`](bv:[a-z-]+|bv-lang-change)[\"'`]", t):
            events[m.group(1)] += 1
    for p in S.files:
        if p.suffix not in {".kt", ".rs", ".css", ".scss"}:
            t = S.text(p)
            for m in re.finditer(r"\bbv(-data)?\.(?:js|mjs)\b", t):
                loaded["bv-data.js" if m.group(1) else "bv.js"].append(ev(S, p, m.start()))
    for p in S.files:
        if p.suffix in MARKUP_EXT:
            for m in re.finditer(r"<(\w+)\b" + ATTRS + r">", markup_only(S.text(p))):
                if re.search(r"\brole=[\"']tab[\"']", m.group(2)) and "bv-tab" not in m.group(2):
                    found["own tabs"].append(ev(S, p, m.start(), f'<{m.group(1)} role="tab"> without bv-tab'))
    found["destructive handler (delete/remove/clear) with no confirm in the file"] = []
    for p, t in code_files(S):
        if re.search(r"[Cc]onfirm|showModal|<dialog|bv-dialog|ConfirmDialog|window\.confirm", t):
            continue
        lines = t.split("\n")
        for m in re.finditer(r"(?:function\s+|(?:const|let|var)\s+)((?:delete|remove|clear|destroy|wipe|reset)[A-Z_]\w*|\w*?(?:Delete|Remove|Clear|Destroy|Wipe)\w*)\s*(?:=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>|\()", t):
            at = t.count("\n", 0, m.start())
            if re.search(r"fetch\(|\.delete\(|\bDELETE\b|mutate|supabase|\.splice\(|localStorage\.removeItem|\.remove\(\)|invoke\(|axios|api\.", "\n".join(lines[at: at + 14])):
                found["destructive handler (delete/remove/clear) with no confirm in the file"].append(ev(S, p, m.start(), m.group(1)))
    deprecated = [f"{x}: use bv:select kind=lang" for x in ["bv-lang-change"] if events.get(x)]
    return {"findings": found, "bv_events": dict(events), "deprecated": deprecated,
            "bv.js loaded": loaded["bv.js"][:3] or False, "bv-data.js loaded": loaded["bv-data.js"][:3] or False,
            "score": scored(found) + len(deprecated)}


# ---------------------------------------------------------------- 8 states and data
FETCH = re.compile(r"\bfetch\(|supabase|\.from\(\s*[\"']|export\s+(?:const|async function|function)\s+load\b|createClient\(|axios\.|XMLHttpRequest|useQuery\(|invoke\(")
HOMEMADE = re.compile(r"""(?<![\w-])(?:spinner|loading|loader|skeleton|empty|empty-state|error|err|errmsg|error-msg|no-results|placeholder-empty)(?:[-_][\w-]+)?(?![\w-])""")
AGO = re.compile(r"(?:function\s+|(?:const|let|var)\s+)(\w*[aA]go|relative\w*|fromNow|timeSince|\w*RelTime\w*)\s*(?:=|\()|[\"'`][^\"'`\n]*\bago\b")
DOM = re.compile(r"\bdocument\.|\bwindow\.|innerHTML|textContent|querySelector|getElementById|localStorage|addEventListener|\$\(")
FORMAT = re.compile(r"toLocale(?:Date|Time)?String\(|Intl\.(?:NumberFormat|DateTimeFormat|RelativeTimeFormat)|\.toFixed\(")


def only_sends(code):
    """Its one request is a message to our own server (keepalive, nobody reads the answer): no view, so no states to show."""
    return len(FETCH.findall(code)) == 1 and re.search(r"\bkeepalive:\s*true\b", code) and not re.search(r"\.(?:json|text|blob)\(\)|\bawait\s+fetch\(|=\s*fetch\(|\breturn\s+fetch\(", code)


def sec_states(S):
    fetchers, nostate, spinners, fmt, ago = [], [], [], [], []
    state_files = {p for p in S.files if "data-bv-state" in S.text(p)}
    state_dirs = {p.parent for p in state_files}
    for p in S.files:
        if p.suffix in {".css", ".scss", ".kt", ".rs"} or re.search(r"(^|/)(tests?|e2e|scripts|gate)(/|$)|\.(test|spec)\.", S.rel(p)):
            continue
        t = S.text(p)
        if SERVER_FILE.search(t) or re.search(r"(^|/)(functions|server|api|worker)s?(/|$)|\+server\.", S.rel(p)):
            continue
        code = blank(t, r"/\*.*?\*/|//[^\n]*") if p.suffix in SCRIPT_EXT else t
        m = FETCH.search(code)
        if m and p.suffix in MARKUP_EXT | SCRIPT_EXT and not only_sends(code):
            fetchers.append(ev(S, p, m.start(), m.group(0).strip()))
            if p not in state_files and p.parent not in state_dirs:
                nostate.append(ev(S, p, m.start(), "fetches data, no data-bv-state in this file or its folder"))
        if p.suffix in MARKUP_EXT:
            for m in re.finditer(r"""\bclass(?:Name)?=["'{`]([^"'}`]*)""", markup_only(t)):
                for c in m.group(1).split():
                    if HOMEMADE.fullmatch(c) and not c.startswith("bv-") and not S.own(c):
                        spinners.append(ev(S, p, m.start(), f"class `{c}`"))
        if p.suffix in MARKUP_EXT | SCRIPT_EXT:
            tt = blank(t, r"/\*.*?\*/|//[^\n]*|<!--.*?-->") if p.suffix != ".html" else t
            if p.suffix in MARKUP_EXT or DOM.search(tt):  # server code formats for storage and APIs, not for the screen
                for m in FORMAT.finditer(tt):
                    fmt.append(ev(S, p, m.start(), m.group(0)))
                for m in AGO.finditer(tt):
                    ago.append(ev(S, p, m.start(), m.group(0)[:40].strip()))
    textload = []
    for p in S.files:
        if p.suffix in MARKUP_EXT and not re.search(r"(^|/)(tests?|e2e|scripts)/", S.rel(p)):
            for m in re.finditer(r"<(?:p|div|span|small)\b[^>]*>\s*(?:\{[^}<]*[Ll]oading[^}<]*\}|\{\s*\$?_?t\(\s*[\"'`]\w*[Ll]oading\w*[\"'`]\s*\)\s*\}|[Ll]oading\b[^<]{0,12})\s*</(?:p|div|span|small)>", markup_only(S.text(p))):
                textload.append(ev(S, p, m.start(), m.group(0)[:50].replace("\n", " ")))
    findings = {"text-only loading state (<p>loading; use data-bv-state=loading)": textload, "views that fetch data (info)": fetchers, "data view without any of the four states (fetch/load, no data-bv-state in file or folder)": nostate,
                "hand-built spinner/empty/error class": spinners, "own number/date formatting (bvFormat / data-bv-format would do)": fmt,
                "hand-rolled relative time (ago(), ' ago'; bvFormat relative would do)": ago}
    return {"findings": findings, "uses_data_bv_state": len(state_files), "score": scored(findings)}


# ---------------------------------------------------------------- 9 shell
OWN_BAR = re.compile(r"(?<![\w-])(?:top-?bar|nav-?bar|tab-?bar|bottom-?(?:nav|bar|tabs)|app-?(?:header|bar|shell)|app-top|sidebar|side-?nav|header-bar|page-head(?:er)?|screen-header|fab)(?:[-_][\w-]+)?(?![\w-])")


def sec_shell(S, use):
    kit = {k: v for k, v in use["classes"].items() if re.match(r"bv-(app|header|popup|sheet|scrim|tabs?|menu|nav)\b", k)}
    own = []
    for p in S.files:
        if p.suffix in MARKUP_EXT:
            t = markup_only(S.text(p))
            for m in re.finditer(r"""\bclass(?:Name)?=["'{`]([^"'}`]*)""", t):
                for c in m.group(1).split():
                    if OWN_BAR.fullmatch(c) and not S.own(c):
                        own.append(ev(S, p, m.start(), f"class `{c}`"))
            if not re.search(r"bv-(?:app|header|popup|tabs)\b", t):
                for m in re.finditer(r"<(header|nav)\b" + ATTRS + r">", t):
                    if "bv-" not in m.group(2):
                        own.append(ev(S, p, m.start(), f"<{m.group(1)}> with no kit class, in a file with no kit shell"))
        elif p.suffix == ".kt":
            for m in re.finditer(r"\b(?:Scaffold|TopAppBar|NavigationBar|BottomAppBar|BottomNavigation|ModalBottomSheet|ModalNavigationDrawer)\s*\(", S.text(p)):
                own.append(ev(S, p, m.start(), "Material " + m.group(0).strip("( ")))
    return {"kit_shell_classes": kit, "uses_kit_shell": bool(kit), "findings": {"own bar/shell (not the kit shell)": own}, "score": len(own)}


# ---------------------------------------------------------------- 10 a11y
def sec_a11y(S, conv):
    f = {"img without alt": [x for x in conv["findings"].get("alt", [])], "icon button without aria-label": [], "clickable div/span/li without role": [],
         "input without a label": [], "more than one h1 per page": [], "toggle by class without aria-pressed/selected/checked/current": [], "toast without a live region (role=status / aria-live)": [],
         "label without htmlFor/for or a wrapped control": [], "page without an h1": [], "tabs without panels (role=tab, no tabpanel / aria-controls in the file)": []}
    aria_dirs = {}  # the class toggle and the aria set may live in sibling files (markup + game.js)
    for p in S.files:
        if p.suffix in MARKUP_EXT | SCRIPT_EXT and re.search(r"setAttribute\(\s*[\"'`]aria-(?:pressed|selected|checked|current)|aria-(?:pressed|selected)=", S.text(p)):
            aria_dirs[p.parent] = True
    for p in S.files:
        if p.suffix in MARKUP_EXT | SCRIPT_EXT:
            t0 = S.text(p)
            if re.search(r"""role=["']tab["']|setAttribute\(\s*["']role["']\s*,\s*["']tab["']""", t0) and not re.search(r"tabpanel|aria-controls", t0):
                f["tabs without panels (role=tab, no tabpanel / aria-controls in the file)"].append(ev(S, p, re.search(r"role|setAttribute", t0).start(), "role=tab"))
            aria = re.search(r"aria-(?:pressed|selected|checked|current)|aria-\$\{|\.aria(?:Pressed|Selected|Checked|Current)\b|toggleAttribute\(\s*[\"']aria", t0) or aria_dirs.get(p.parent)
            for m in re.finditer(r"""classList\.(?:toggle|add)\(\s*["'](?:selected|active|on|is-active|is-selected|checked|chosen)["']|\bclass:(?:selected|active|on)\b""", t0):
                if not aria:
                    f["toggle by class without aria-pressed/selected/checked/current"].append(ev(S, p, m.start(), m.group(0)[:50]))
                    break
            tm = re.search(r"""(?:\.id|\.className|\bid|\bclass|\bclassName)\s*=\s*["'`][^"'`]*(?<![\w-])toasts?\b""", t0)
            if tm and not re.search(r"aria-live|role\s*=\s*[\"']?(?:status|alert)|setAttribute\(\s*[\"']role|\.role\s*=", t0):
                f["toast without a live region (role=status / aria-live)"].append(ev(S, p, tm.start(), "toast element created, no live region in this file"))
        if p.suffix not in MARKUP_EXT:
            continue
        t = markup_only(S.text(p))
        for m in re.finditer(r"<button\b" + ATTRS + r">(.*?)</button>", t, re.S):
            inner = re.sub(r"<[^>]+>|&\w+;|\s+", "", re.sub(r"<svg\b.*?</svg>", "", m.group(2), flags=re.S))
            attrs = m.group(1)
            if (re.fullmatch(r"\W{0,3}", inner) or "bv-btn--icon" in attrs) and "{" not in inner and not re.search(r"aria-label|aria-labelledby|\btitle=|\{\s*\.\.\.|data-bv-provider|data-bv-theme", attrs) and not re.search(r"visually-hidden|sr-only|bv-sr|bv-label", m.group(2)):
                f["icon button without aria-label"].append(ev(S, p, m.start(), f"<button{attrs[:40].rstrip()}>"))
        for m in re.finditer(r"<(div|span|li|td|tr|p|section)\b" + ATTRS + r">", t):
            if re.search(r"\s(?:onclick|on:click|onClick)\b|\s@click", m.group(2)) and not re.search(r"\brole\s*=|\{\s*\.\.\.", m.group(2)):
                f["clickable div/span/li without role"].append(ev(S, p, m.start(), f"<{m.group(1)}> with click handler"))
        for m in re.finditer(r"<(input|select|textarea)\b" + ATTRS + r">", t):
            a = m.group(2)
            tm = re.search(r"\btype=[\"']?(\w+)", a)
            if (tm and tm.group(1) in {"hidden", "submit", "button", "reset", "image"}) or re.search(r"aria-label|aria-labelledby|\{\s*\.\.\.|\bhidden\b", a):
                continue
            idm = re.search(r"\bid=[\"']([^\"']+)", a)
            before = t[: m.start()]
            wrapped = before.rfind("<label") > before.rfind("</label>")
            if wrapped or (idm and re.search(r"\bfor=[\"']%s[\"']|\bhtmlFor=[\"']%s[\"']" % (re.escape(idm.group(1)), re.escape(idm.group(1))), t)):
                continue
            f["input without a label"].append(ev(S, p, m.start(), f"<{m.group(1)}{' ' + a.strip()[:30] if a.strip() else ''}>"))
        for m in re.finditer(r"<label\b" + ATTRS + r">(.*?)</label>", t, re.S):
            if not re.search(r"\b(?:htmlFor|for)\s*=|\{\s*\.\.\.", m.group(1)) and not re.search(r"<(?:input|select|textarea|Input|Select|Textarea|Checkbox|Switch|slot)\b|\{children\}|\{@render", m.group(2)):
                f["label without htmlFor/for or a wrapped control"].append(ev(S, p, m.start(), "<label> not tied to a control"))
        if (p.suffix == ".html" and re.search(r"<(?:html|body)\b", t)) or p.name == "+page.svelte":
            if not re.search(r"<h1\b|\bbv-page-head\b|<PageHead", t) and not re.search(r"(^|/)(components|partials|fragments)/", S.rel(p)):
                f["page without an h1"].append(ev(S, p, 0, "no <h1>"))
        if p.suffix in {".html", ".svelte", ".vue", ".astro"}:
            h1 = [m.start() for m in re.finditer(r"<h1\b", t)]
            if len(h1) > 1:
                f["more than one h1 per page"].append(ev(S, p, h1[1], f"{len(h1)} <h1> in one file"))
    return {"findings": f, "score": scored(f)}


# ---------------------------------------------------------------- 11 gaps the other checks miss
SVG_TAGS = {"svg", "path", "g", "symbol", "use", "rect", "circle", "line", "polyline", "polygon", "ellipse", "defs", "mask", "clipPath", "linearGradient", "radialGradient", "stop", "text", "tspan", "filter"}
GENERIC_ERR = re.compile(r"[Ss]omething went wrong|[Aa]n (?:unexpected )?error (?:has )?occurred|[Uu]nknown error|[Uu]nexpected error|[Ff]ailed to load|[Tt]ry again later|[Ss]omething('| i)s wrong")
SERVER_FILE = re.compile(r"export default \{|async fetch\(|DurableObject|\bEnv\b|@Controller|express\(|createServer\(")
PROVIDER = re.compile(r"google|apple|github|microsoft|facebook|passkey", re.I)


def extra_files(root):
    """Build/CI/config files that decide how the app is checked and served (dot-dir .github included)."""
    for d, dirs, names in os.walk(root):
        dirs[:] = [x for x in dirs if x not in PRUNE and (not x.startswith(".") or x == ".github")]
        for n in names:
            if n in ("_headers", "Makefile", "package.json", "wrangler.toml", "netlify.toml", "vercel.json", "nginx.conf") or n.endswith((".sh", ".yml", ".yaml", ".toml", ".conf")):
                p = Path(d) / n
                if p.stat().st_size < 400_000:
                    yield p


def sec_gaps(S):
    f = {"style= on SVG elements (sprites, icons)": [], "style= on HTML elements": [], "style bound by the framework (style={...} / style:prop; CSSOM, CSP-safe; info)": [], "identical copy-pasted dialog/sheet head (make it one component)": [], "dialog built in JS (more than 30 lines)": [],
         "inline <script> block (blocks a strict CSP)": [], "kit part misused": [], "data view without any of the four states": [], "generic error text without a retry": [], "hand-drawn sign-in / Google button (kit has the identity button)": []}
    for p in S.files:
        if p.suffix not in MARKUP_EXT | SCRIPT_EXT or re.search(r"(^|/)(functions|server|api|worker)s?(/|$)|\+server\.", S.rel(p)):
            continue
        t = S.text(p)
        if SERVER_FILE.search(t):
            continue
        if p.suffix in MARKUP_EXT:
            m_t = markup_only(t)
            for m in re.finditer(r"<(\w+)\b" + ATTRS + r">", m_t):
                sm = re.search(r"\s(?::|v-bind:)?style(?::[\w-]+)?\s*=\s*(.)", m.group(2))
                if sm:
                    bound = p.suffix != ".html" and (sm.group(1) == "{" or ":" in sm.group(0).split("=")[0] or "{" in m.group(2)[sm.start():sm.start() + 80])
                    f["style bound by the framework (style={...} / style:prop; CSSOM, CSP-safe; info)" if bound else "style= on SVG elements (sprites, icons)" if m.group(1) in SVG_TAGS else "style= on HTML elements"].append(ev(S, p, m.start(), f"<{m.group(1)} style...>"))
            if p.suffix == ".html":
                for m in re.finditer(r"<script\b([^>]*)>(.*?)</script>", re.sub(r"<!--.*?-->", lambda x: re.sub(r"[^\n]", " ", x.group(0)), t, flags=re.S), re.S):
                    if "src=" not in m.group(1) and not re.search(r"type=[\"'](?:application/(?:ld\+)?json|importmap|speculationrules)", m.group(1)) and m.group(2).strip():
                        f["inline <script> block (blocks a strict CSP)"].append(ev(S, p, m.start(), f"{m.group(2).strip().count(chr(10)) + 1} lines"))
            for m in re.finditer(r"<(\w+)\b" + ATTRS + r">([^<]{60,})</\1>", m_t):
                if re.search(r"\bbv-code\b", m.group(2)):
                    f["kit part misused"].append(ev(S, p, m.start(), f"bv-code holding {len(m.group(3))} chars (a long command is a code block, not inline code)"))
            for m in re.finditer(r"<h1\b" + ATTRS + r">", m_t):
                if "bv-empty__title" in m.group(1):
                    f["kit part misused"].append(ev(S, p, m.start(), "bv-empty__title used as the page <h1>"))
            for m in re.finditer(r"<(button|a)\b" + ATTRS + r">(.*?)</\1>", m_t, re.S):
                if PROVIDER.search(re.sub(r"\bhref=(\"[^\"]*\"|'[^']*')", "", m.group(2)) + m.group(3)) and not re.search(r"bv-provider|data-bv-provider|bv-identity|data-bv-slot", m.group(2) + m.group(3)):
                    f["hand-drawn sign-in / Google button (kit has the identity button)"].append(ev(S, p, m.start(), f"<{m.group(1)}{m.group(2)[:40].rstrip()}>"))
        # dialogs created in code: length of the enclosing function (to the next top-level function) must exceed 30 lines
        code = t if p.suffix in SCRIPT_EXT else "".join(re.findall(r"<script[^>]*>.*?</script>", t, re.S))
        if code:
            lines = code.split("\n")
            starts = [i for i, ln_ in enumerate(lines) if re.match(r"\s{0,2}(?:export\s+)?(?:async\s+)?function\b|\s{0,2}(?:export\s+)?(?:const|let)\s+\w+\s*=\s*(?:async\s*)?\(", ln_)]
            for m in re.finditer(r"""\b(?:createElement|el|h|create)\(\s*["'`]dialog["'`]""" + ("" if p.suffix in {".jsx", ".tsx"} else r"|<dialog\b"), code):
                at = code.count("\n", 0, m.start())
                a = max([i for i in starts if i <= at] or [0])
                b = min([i for i in starts if i > at] or [len(lines)])
                if b - a > 30:
                    f["dialog built in JS (more than 30 lines)"].append(f"{S.rel(p)}:{a + 1}-{b} {b - a} lines build a dialog (use <dialog> markup + commandfor, or data-driven kit dialog)")
            for m in (GENERIC_ERR.finditer(code) if p.suffix in MARKUP_EXT or re.search(r"document\.|innerHTML|textContent|getElementById|\$\(", code) else []):
                at = code.count("\n", 0, m.start())
                window = "\n".join(lines[max(0, at - 5): at + 6])
                if not re.search(r"retry|try again|Try again|Retry|data-bv-state", window):
                    f["generic error text without a retry"].append(f"{S.rel(p)}:{at + 1} {m.group(0)}")
    heads = {}  # dialogs/sheets whose head markup (tags + classes, no text) is identical: copy-pasted instead of one component
    for p in S.files:
        if p.suffix in MARKUP_EXT:
            for m in re.finditer(r"<dialog\b" + ATTRS + r">\s*(<div\b[^>]*dialog__head[^>]*>.{0,600}?</div>)", markup_only(S.text(p)), re.S):
                skel = tuple(re.findall(r"<(/?\w+)(?:[^>]*?\bclass=[\"']([^\"']*)[\"'])?", m.group(0)))
                heads.setdefault(skel, []).append(ev(S, p, m.start(), "<dialog> + same head markup"))
    for v in heads.values():
        if len(v) >= 3:
            f["identical copy-pasted dialog/sheet head (make it one component)"] += v
    # (f) is the kit check wired into the app's own checks, and is it skipped in CI?
    wired, skipped = {"app-conventions": [], "kit-audit": []}, []
    csp, unsafe = [], []
    for p in extra_files(S.root):
        t = p.read_text(errors="ignore")
        lines = t.split("\n")
        is_check = p.suffix in (".sh", ".yml", ".yaml") or p.name in ("Makefile", "package.json")
        for i, ln_ in enumerate(lines):
            if is_check and not ln_.lstrip().startswith("#"):
                for k in wired:
                    if (k in ln_ or ("kit-adoption" in ln_ and "--ratchet" in ln_)) and not re.search(r"\becho\b.*skipped", ln_):
                        wired[k].append(f"{S.rel(p)}:{i + 1}")
                        if any(re.search(r"\bCI\b", x) for x in lines[max(0, i - 4): i + 1]) and any(re.search(r"skip", x, re.I) for x in lines[max(0, i - 4): i + 4]):
                            note = f"{S.rel(p)}:{i + 1} {k} is skipped when CI is set (or its tool is missing in CI)"
                            if not any(x.endswith(f"{k} is skipped when CI is set (or its tool is missing in CI)") and x.startswith(S.rel(p) + ":") for x in skipped):
                                skipped.append(note)
            if re.search(r"Content-Security-Policy", ln_, re.I):
                csp.append(f"{S.rel(p)}:{i + 1}")
                if "unsafe-inline" in ln_:
                    unsafe.append(f"{S.rel(p)}:{i + 1} CSP allows unsafe-inline")
    for p in S.files:
        if p.suffix in MARKUP_EXT | SCRIPT_EXT | {".rs"}:
            for m in re.finditer(r"Content-Security-Policy", S.text(p), re.I):
                csp.append(ev(S, p, m.start()))
                if "unsafe-inline" in S.text(p)[m.start(): m.start() + 600]:
                    unsafe.append(ev(S, p, m.start(), "CSP allows unsafe-inline"))
    ext = any("extension" in k for k in sec_stack(S)["kinds"])
    csp_note = ("CSP present (" + ", ".join(csp[:3]) + ")") if csp else "browser extension: the default MV3 extension CSP applies" if ext else "no CSP found (no _headers/meta/worker header with Content-Security-Policy)"
    wiring = {k: (v[:3] or ["not run by any check script or CI workflow"]) for k, v in wired.items()}
    f["kit checks not wired (app-conventions / kit-audit)"] = [f"{k}: {v[0]}" for k, v in wiring.items() if not wired[k]]
    f["kit check skipped in CI"] = skipped
    f["no Content-Security-Policy / unsafe-inline"] = ([] if csp or ext else [csp_note]) + unsafe
    # (c): fetch/load views with none of the four states (computed in section 8; repeated here as a count)
    return {"findings": f, "wiring": wiring, "csp": csp_note, "score": scored(f)}


# ---------------------------------------------------------------- run + render
def scan(root: Path):
    S = Scan(root)

    class R(type(Path())):  # kit-audit's own vendored scan is replaced by section 1; keep its walk out of node_modules
        def rglob(self, pattern):
            return iter(())

    audit_mod.files = lambda r: iter([p for p in S.files if audit_mod.SKIP.search("/" + S.rel(p)) is None])
    au = audit_mod.audit(R(root))
    parts = sec_parts(S)
    conv = sec_conv(S)
    sections = {
        "1 Kit copy": sec_kitcopy(S), "2 Stack": sec_stack(S), "3 Kit parts used": parts, "4 App's own CSS": sec_css(S, au),
        "5 Theme": sec_theme(S, au), "6 Conventions": conv, "7 Behaviour": sec_behaviour(S), "8 States and data": sec_states(S),
        "9 Shell": sec_shell(S, parts), "10 Accessibility smells": sec_a11y(S, conv), "11 Gaps": sec_gaps(S),
    }
    return {"app": root.name, "kit_version": sections["1 Kit copy"]["kit_version"], "score": {k: v["score"] for k, v in sections.items()}, "sections": sections}


def capped(lst):
    lst = list(lst)
    return lst[:CAP] + ([f"+{len(lst) - CAP} more"] if len(lst) > CAP else [])


def cap_json(o):
    if isinstance(o, dict):
        return {k: cap_json(v) for k, v in o.items()}
    if isinstance(o, list) and all(isinstance(x, str) for x in o):
        return {"count": len(o), "evidence": capped(o)} if len(o) > 0 else []
    return o


def bullets(lst, indent=""):
    return "\n".join(f"{indent}- {x}" for x in capped(lst))


def render(r):
    s = r["sections"]
    short = ["kit copy", "screens", "parts used", "own CSS", "theme", "conventions", "behaviour", "states", "shell", "a11y", "gaps"]
    head = "| " + " | ".join(f"{i + 1} {n}" for i, n in enumerate(short)) + " |"
    out = [f"# Kit adoption: {r['app']} (kit {r['kit_version']})\n", "Score per section (1 behind/missing kit copies, 2 screens, 3 distinct kit parts used, 4-11 findings; 0 is clean):\n",
           head, "|" + "---|" * len(r["score"]), "| " + " | ".join(str(v) for v in r["score"].values()) + " |\n"]
    k = s["1 Kit copy"]
    out.append("## 1 Kit copy")
    for c in k["copies"]:
        fs = ", ".join(f"{f['name']} {f['state']}" for f in c["files"])
        out.append(f"- `{c['dir']}`{' (native build copy)' if c['build_copy'] else ''}: {fs}" + (f"; fonts: {c['fonts']}" if "fonts" in c else "") + ("" if c["stamped"] else "; no bv.version"))
    out += [f"- Compose `{c['dir']}`: BvTokens {c['tokens']}; " + ", ".join(c["files"]) for c in k["compose"]]
    out.append(f"- Loaded via: {k['load_kinds'] or 'nothing found'}")
    out += [bullets(k["loading"], "  ")] if k["loading"] else []
    out += [f"- Note: {n}" for n in k["notes"]]
    st = s["2 Stack"]
    out += ["\n## 2 Stack", f"- {', '.join(st['kinds'])}; {len(st['screens'])} screen(s)/route(s)" + (f" (Compose: found by *Screen/*Page names; {st['composables']} @Composable in total)" if st["composables"] else ""), bullets(st["screens"], "  ")]
    p = s["3 Kit parts used"]
    out += ["\n## 3 Kit parts used", f"- {p['distinct_used_parts']} of {p['kit_parts']} kit parts used", "| Class / attribute | Count |", "|---|---|"]
    out += [f"| `{c}` | {n} |" for c, n in list(p["classes"].items())[:25] + list(p["attrs"].items())[:15]]
    if len(p["classes"]) > 25:
        out.append(f"| +{len(p['classes']) - 25} more classes | |")
    out.append(f"- Unused kit parts ({len(p['unused_parts'])}): " + ", ".join(p["unused_parts"][:60]) + (" ..." if len(p["unused_parts"]) > 60 else ""))
    out.append(f"- Unused component pages (site/components): {', '.join(p['unused_component_pages']) or 'none'}")
    if p["compose_used"]:
        out.append("- Compose Bv* used: " + ", ".join(f"{k} x{v}" for k, v in p["compose_used"].items()))
    if p["unknown_classes"]:
        out.append("- bv-* classes used that the kit does not define: " + ", ".join(p["unknown_classes"]))
    c = s["4 App's own CSS"]
    out += ["\n## 4 App's own CSS", f"- {c['lines']} lines, {c['rules']} rules, {c['own_classes']} own (non bv-) classes"]
    sections = [("4", c["findings"]), ("5", s["5 Theme"]["findings"]), ("6", s["6 Conventions"]["findings"]), ("7", s["7 Behaviour"]["findings"]),
                ("8", s["8 States and data"]["findings"]), ("9", s["9 Shell"]["findings"]), ("10", s["10 Accessibility smells"]["findings"]), ("11", s["11 Gaps"]["findings"])]
    heads = {"5": "## 5 Theme", "6": "## 6 Conventions", "7": "## 7 Behaviour", "8": "## 8 States and data", "9": "## 9 Shell", "10": "## 10 Accessibility smells", "11": "## 11 Gaps (style= on SVG, JS dialogs, generic errors, hand-drawn sign-in, check wiring, CSP)"}
    for num, fnd in sections:
        if num != "4":
            out.append("\n" + heads[num])
        if num == "5":
            out.append(f"- :root tokens set ({len(s['5 Theme']['overrides'])}): " + (", ".join(s["5 Theme"]["overrides"]) or "none"))
        if num == "7":
            b = s["7 Behaviour"]
            out.append(f"- bv.js loaded: {b['bv.js loaded'] or 'no'}; bv-data.js loaded: {b['bv-data.js loaded'] or 'no'}; bv:* events listened: {b['bv_events'] or 'none'}")
            out += [f"- deprecated: {d}" for d in b["deprecated"]]
        if num == "8":
            out.append(f"- files using data-bv-state: {s['8 States and data']['uses_data_bv_state']}")
        if num == "9":
            sh = s["9 Shell"]
            out.append(f"- kit shell classes used: {sh['kit_shell_classes'] or 'none'}")
        if num == "11":
            g = s["11 Gaps"]
            out.append("- check wiring: " + "; ".join(f"{k}: {', '.join(v)}" for k, v in g["wiring"].items()) + f"; {g['csp']}")
        if num == "6" and not fnd:
            out.append("- clean")
        for cat, items in fnd.items():
            if items:
                out.append(f"- **{cat}** ({len(items)})")
                out.append(bullets(items, "  "))
    return "\n".join(x for x in out if x != "") + "\n"


RATCHET_SKIP = {"2 Stack", "3 Kit parts used"}  # informational: more screens or more parts used is not a regression


def evidence_of(sec):
    out = []
    for v in (sec.get("findings") or {}).values():
        out += v
    if not out:
        out = [f"{c['dir']}: " + ", ".join(f"{f['name']} {f['state']}" for f in c["files"] if f["state"] != "current") for c in sec.get("copies", [])]
    return [x for x in out if x][:3]


def ratchet(r, path, update):
    counts = {k: v for k, v in r["score"].items() if k not in RATCHET_SKIP}
    base = Path(path)
    if update:
        base.parent.mkdir(parents=True, exist_ok=True)
        base.write_text(json.dumps({"kit_version": r["kit_version"], "counts": counts}, indent=1) + "\n")
        print(f"kit-adoption ratchet: baseline written to {path}")
        return 0
    if not base.exists():
        print(f"kit-adoption ratchet: no baseline at {path}; create it with --update")
        return 1
    old = json.loads(base.read_text()).get("counts", {})
    rose = [(k, old.get(k, 0), v) for k, v in counts.items() if v > old.get(k, 0)]
    fell = [(k, old[k], v) for k, v in counts.items() if k in old and v < old[k]]
    for k, a, b in rose:
        print(f"kit-adoption ratchet: {k} rose {a} -> {b}")
        for e in evidence_of(r["sections"][k]):
            print(f"  e.g. {e[:160]}")
    if fell and not rose:
        print("kit-adoption ratchet: improved (" + ", ".join(f"{k} {a}->{b}" for k, a, b in fell) + "); lock it in with --update")
    if not rose and not fell:
        print("kit-adoption ratchet: ok (no section above its baseline)")
    return 1 if rose else 0


def main():
    import argparse
    ap = argparse.ArgumentParser(description="Kit adoption scan of one app (read-only).")
    ap.add_argument("repo")
    ap.add_argument("--json", action="store_true", help="JSON instead of markdown")
    ap.add_argument("--ratchet", metavar="BASELINE.json", help="exit 1 when a section count is above the baseline (works for any repo)")
    ap.add_argument("--update", action="store_true", help="with --ratchet: rewrite the baseline from the current counts")
    a = ap.parse_args()
    r = scan(Path(a.repo).resolve())
    if a.ratchet:
        sys.exit(ratchet(r, a.ratchet, a.update))
    if a.json:
        json.dump(cap_json(r), sys.stdout, indent=1)
        print()
    else:
        print(render(r), end="")


if __name__ == "__main__":
    main()
