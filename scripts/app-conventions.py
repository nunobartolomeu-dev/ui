#!/usr/bin/env python3
"""Bona Vulpes UI kit: conventions test for an app. Shipped into apps by scripts/vendor.sh (as app-conventions.py next to bv.css).
Usage in the app's scripts/check.sh (one line):   python3 -I path/to/app-conventions.py [app-root]
Checks (exit 1 with one `file:line: rule: message` per problem):
  vendored   every bv.version found: the listed kit files exist and match their recorded sha256 (nobody edited the vendored copy)
  inline     no style="..." / on*="..." in markup (html, svelte, tsx, vue, astro) and none built in app JS strings or setAttribute
  colours    no literal colours (hex, rgb(), hsl(), oklch()...) in app CSS or <style> except as the value of a --custom-property
  overrides  no app CSS selector that targets a kit class (.bv-*): tokens or a kit fix instead
  alt        every <img> has alt (alt="" for decoration)
Ignore list: `.kit-adoption.json` in the app root, {"ignore": ["tests/fixtures/", "installed/", "index-v1.html", "legacy/*.html"]} (path prefixes or globs
relative to the root; test fixtures, legacy files, installed builds). The same file configures scripts/kit-adoption.py.
Escape hatch for a deliberate exception: put `bv-conventions-ok` in a comment on the same line.
"""
import fnmatch
import hashlib
import json
import re
import sys
from pathlib import Path

SKIP_DIR = re.compile(r"(^|/)(node_modules|build|dist|\.svelte-kit|\.output|\.git|\.claude|\.tools|coverage|android|ios|target|\.gradle|playwright-report)(/|$)")
STYLE_EXT, MARKUP_EXT, SCRIPT_EXT = {".css", ".scss"}, {".html", ".svelte", ".tsx", ".jsx", ".vue", ".astro"}, {".js", ".ts", ".mjs", ".jsx", ".tsx"}
COLOUR = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklch|oklab|color)\(")
SEL = re.compile(r"([^{}]+)\{([^{}]*)\}", re.S)
OK = "bv-conventions-ok"


def line_of(text, idx):
    return text.count("\n", 0, idx) + 1


def blank_comments(css):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), css, flags=re.S)


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    problems, vendored_dirs, vendored = [], [], set()
    cfg = {}
    if (root / ".kit-adoption.json").exists():
        try:
            cfg = json.loads((root / ".kit-adoption.json").read_text())
        except ValueError:
            problems.append(".kit-adoption.json:1: config: not valid JSON, ignore list not applied")

    def ignored(rel):
        return any(rel == g.rstrip("/") or rel.startswith(g.rstrip("/") + "/") or fnmatch.fnmatch(rel, g) for g in cfg.get("ignore", []))

    for rec in sorted(root.rglob("bv.version")):
        if SKIP_DIR.search(str(rec.parent.relative_to(root)) + "/"):
            continue
        vendored_dirs.append(rec.parent)
        lines = rec.read_text().splitlines()
        for line in lines[1:]:
            digest, name = line.split(None, 1)
            if digest == "commit":  # which build it is (absent in copies vendored before this line existed)
                continue
            f = rec.parent / name.strip()
            vendored.add(f)
            if not f.exists():
                problems.append(f"{f.relative_to(root)}:1: vendored: missing (listed in {rec.name}, {lines[0]})")
            elif hashlib.sha256(f.read_bytes()).hexdigest() != digest:
                problems.append(f"{f.relative_to(root)}:1: vendored: edited after vendoring ({lines[0]}); re-run ui/scripts/vendor.sh, never edit the copy")
    for p in sorted(root.rglob("*")):
        rel = str(p.relative_to(root))
        if not p.is_file() or SKIP_DIR.search(rel) or ignored(rel) or p in vendored or p.suffix not in STYLE_EXT | MARKUP_EXT | SCRIPT_EXT:
            continue
        if any(d in p.parents for d in vendored_dirs) and p.name.startswith(("bv", "format", "charts")):
            continue
        text = p.read_text(errors="ignore")
        lines = text.split("\n")

        def add(idx, rule, msg):
            n = line_of(text, idx)
            if OK not in lines[n - 1]:
                problems.append(f"{rel}:{n}: {rule}: {msg}")

        chunks = []  # (css, offset in file)
        if p.suffix in STYLE_EXT:
            chunks.append((text, 0))
        elif p.suffix in MARKUP_EXT:
            chunks += [(m.group(1), m.start(1)) for m in re.finditer(r"<style[^>]*>(.*?)</style>", text, re.S)]
        for css, off in chunks:
            for m in SEL.finditer(blank_comments(css)):
                sel, body, start = m.group(1).strip().split("\n")[-1].strip(), m.group(2), off + m.start(2)
                if re.search(r"\.bv-|\[class[*^~]?=[\"']?bv-", sel) and not sel.startswith("@"):
                    add(off + m.start(1) + len(m.group(1).rstrip()) - 1, "overrides", f"`{sel[:70]}` restyles a kit class; use tokens or fix the kit")
                for d in re.finditer(r"([\w-]+)\s*:\s*([^;]+)", body):
                    if not d.group(1).startswith("--") and COLOUR.search(d.group(2)):
                        add(start + d.start(), "colours", f"`{d.group(1)}: {d.group(2).strip()[:40]}`: use var(--bv-*) or an app token")
        if p.suffix in MARKUP_EXT:
            for m in re.finditer(r"\sstyle\s*=\s*[\"'{]", text):
                add(m.start(), "inline", "style= attribute: use a class, a kit token or data-value")
            if p.suffix in {".html", ".astro"}:
                for m in re.finditer(r"\son[a-z]+\s*=\s*[\"']", text):
                    add(m.start(), "inline", "inline event handler: use addEventListener (CSP)")
            for m in re.finditer(r"<img\b[^>]*>", text, re.S):
                if not re.search(r"\salt\b|\{\s*\.\.\.", m.group(0)):
                    add(m.start(), "alt", '<img> without alt (alt="" if decorative)')
        if p.suffix in SCRIPT_EXT:
            for m in re.finditer(r"""<[a-z][^<>]*\s(?:style|on[a-z]+)\s*=\s*[\\"'{]|setAttribute\(\s*["'](?:style|on[a-z]+)["']|\.cssText\s*=""", text):
                add(m.start(), "inline", "style/on* built in JS: use classes and addEventListener")
            for m in re.finditer(r"<img\b[^>]*>", text):
                if not re.search(r"\salt\b|\$\{|\{\s*\.\.\.", m.group(0)):
                    add(m.start(), "alt", "<img> without alt")
    for x in problems:
        print(x)
    print(f"app-conventions: {len(problems)} problem(s) in {root.name}" if problems else f"app-conventions: ok ({root.name})")
    sys.exit(1 if problems else 0)


main()
