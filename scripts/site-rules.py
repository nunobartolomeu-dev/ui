#!/usr/bin/env python3
"""The demo site follows the rules apps follow, with nothing left over. Usage: python3 -I scripts/site-rules.py [site-dir] | --self-test

Fails (exit 1, one `file:line: rule: message` per problem) on anything found in site/ outside v1/ (v1/ is the kit itself) by
  1. scripts/app-conventions.py   the test apps run: no style=, no on*=, no literal colours, no .bv-* restyles, alt on every <img>
  2. scripts/kit-audit.py         every counter at 0 (overrides, !important, inline, colours, hand-built parts, theme blocks)
  3. the site's own stricter rules, which the app test leaves open because an app has a theme block and its own pages:
     - one stylesheet, doc.css: no other .css file, no <style>, no other stylesheet link than v1/bv.css and doc.css
     - doc.css is tokens only: no literal colour of any kind (named ones too, and also as a --custom-property value)
     - no .bv-* anywhere in a selector list (the app test reads the last line of a list only)
     - no inline <script>, no literal fill/stroke/stop-color on SVG
--self-test plants one violation of each kind in a copy of site/ and expects the check to fail on it, and the untouched copy to pass.
"""

import importlib.util
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True  # kit-audit.py is imported from here: no scripts/__pycache__
HERE = Path(__file__).resolve().parent
NAMED = (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral "
    "cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid "
    "darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick "
    "floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender "
    "lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen "
    "lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple "
    "mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive "
    "olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red "
    "rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal "
    "thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen"
).split()
LITERAL = re.compile(r"#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklch|oklab|color)\(|(?<![\w-])(?:" + "|".join(NAMED) + r")(?![\w-])", re.I)


def blank(text, pattern):
    """Same length and lines, matches replaced by spaces: offsets still give the right line."""
    return re.sub(pattern, lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)


def own_rules(site):
    out = []

    def add(p, text, idx, rule, msg):
        out.append(f"{p.relative_to(site)}:{text.count(chr(10), 0, idx) + 1}: {rule}: {msg}")

    for p in sorted(site.rglob("*")):
        rel = p.relative_to(site)
        if not p.is_file() or rel.parts[0] == "v1":
            continue
        if p.suffix in {".css", ".scss"} and str(rel) != "doc.css":
            out.append(f"{rel}:1: one-stylesheet: doc.css is the only stylesheet of the demo site")
        if p.suffix == ".css":
            css = blank(p.read_text(), r"/\*.*?\*/|url\([^)]*\)|\"[^\"\n]*\"|'[^'\n]*'")
            for m in re.finditer(r"([^{};]+)\{", css):
                if ".bv-" in m.group(1):
                    add(p, css, m.start(1) + m.group(1).index(".bv-"), "overrides", f"`{' '.join(m.group(1).split())[:70]}` restyles a kit class; use a token or fix the kit")
            for m in re.finditer(r"(?<![\w-])([\w-]+)\s*:\s*([^;{}]+)(?=[;}])", css):
                lit = LITERAL.search(m.group(2))
                if lit:
                    add(p, css, m.start(2) + lit.start(), "colours", f"`{m.group(1)}: {' '.join(m.group(2).split())[:50]}`: use a var(--bv-*) token")
        elif p.suffix == ".html":
            html = blank(p.read_text(), r"<!--.*?-->")
            for m in re.finditer(r"<style\b", html, re.I):
                add(p, html, m.start(), "one-stylesheet", "<style> block: put the rule in doc.css")
            for m in re.finditer(r"<link\b[^>]*\brel=[\"']?stylesheet\b[^>]*>", html, re.I):
                href = re.search(r"\bhref=[\"']([^\"'?]*)", m.group(0))
                if not href or not re.fullmatch(r"(\.\./)?(v1/bv|doc)\.css", href.group(1)):
                    add(p, html, m.start(), "one-stylesheet", "only v1/bv.css and doc.css may be linked")
            for m in re.finditer(r"<script\b(?![^>]*\ssrc\s*=)[^>]*>", html, re.I):
                add(p, html, m.start(), "inline", "inline <script>: move it to a file (CSP)")
            for m in re.finditer(r"<[a-z][^<>]*?\s(style|on[a-z]+)\s*=\s*(?![\s\"'])", html, re.I):
                add(p, html, m.start(1), "inline", f"{m.group(1)}= without quotes: not allowed either")
            for m in re.finditer(r"\s(fill|stroke|stop-color|flood-color|color|bgcolor)\s*=\s*[\"']([^\"']*)", html):
                if LITERAL.search(re.sub(r"var\([^)]*\)", "", m.group(2))):
                    add(p, html, m.start(1), "colours", f'{m.group(1)}="{m.group(2)}": use currentColor or var(--bv-*)')
    return out


def problems(site):
    run = subprocess.run([sys.executable, "-I", str(HERE / "app-conventions.py"), str(site)], capture_output=True, text=True)
    lines = run.stdout.splitlines()
    if run.returncode not in (0, 1) or not lines or not lines[-1].startswith("app-conventions:"):
        return [f"app-conventions.py did not finish: {run.stderr.strip()[-300:]}"]
    out = [x for x in lines[:-1] if not x.startswith("v1/")]
    spec = importlib.util.spec_from_file_location("kit_audit", HERE / "kit-audit.py")
    audit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    for kind, found in audit.audit(site).items():
        if kind != "vendored":  # v1/ is the build itself, not a copy
            out += [f"kit-audit {kind}: {x}" for x in found if not re.search(r"(^|\s)v1/", x)]
    return out + own_rules(site)


# name -> (file to change, text put in: appended to css/js, put before </body> in html; what the rule it is there for prints:
# another rule that happens to complain about the same text does not count)
PLANTS = {
    "style attribute": ("index.html", '<p style="margin:0">x</p>', "inline: style= attribute:"),
    "unquoted style attribute": ("index.html", "<p class=x style=margin:0>x</p>", "inline: style= without quotes:"),
    "event handler": ("components/button.html", '<button onclick="x()">x</button>', "inline: inline event handler:"),
    "style built in JS": ("data.js", 'x.innerHTML = `<b style="color:red">`;', "inline: style/on* built in JS:"),
    "<style> block": ("templates/table.html", "<style>.x{margin:0}</style>", "one-stylesheet: <style> block:"),
    "inline script": ("charts.html", "<script>1</script>", "inline: inline <script>:"),
    "extra stylesheet link": ("forms.html", '<link rel="stylesheet" href="extra.css">', "one-stylesheet: only v1/bv.css and doc.css may be linked"),
    "extra stylesheet file": ("extra.css", ".x{margin:0}", "one-stylesheet: doc.css is the only stylesheet"),
    "hex colour": ("doc.css", ".x { color: #123456; }", "colours: `color: #123456`: use a var(--bv-*) token"),
    "named colour": ("doc.css", ".x { background: white; }", "colours: `background: white`: use a var(--bv-*) token"),
    "colour in a custom property": ("doc.css", ".x { --y: rgb(1 2 3); }", "colours: `--y: rgb(1 2 3)`: use a var(--bv-*) token"),
    "kit class restyled": ("doc.css", ".bv-card { margin: 0; }", "overrides: `.bv-card` restyles a kit class; use a token"),
    "kit class inside a selector list": ("doc.css", ".bv-card,\n.x { margin: 0; }", "overrides: `.bv-card, .x` restyles a kit class; use a token"),
    "!important": ("doc.css", ".x { margin: 0 !important; }", "kit-audit important: "),
    "hand-built part": ("doc.css", ".my-toast { margin: 0; }", "kit-audit handbuilt: toast/banner: `.my-toast`"),
    "literal SVG fill": ("states.html", '<svg><path fill="#fff"/></svg>', 'colours: fill="#fff":'),
    "image without alt": ("index.html", '<img src="x.png">', "alt: <img> without alt"),
}


def self_test(site):
    bad = 0
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "site"
        shutil.copytree(site, copy)
        clean = problems(copy)
        print(f"{'FAIL' if clean else 'ok  '} untouched site passes")
        bad += bool(clean)
        for name, (rel, text, rule) in PLANTS.items():
            f = copy / rel
            old = f.read_text() if f.exists() else None
            if f.suffix == ".html":
                f.write_text(old.replace("</body>", f"{text}\n</body>"))
            else:
                f.write_text(f"{old or ''}\n{text}\n")
            new = [x for x in problems(copy) if x not in clean]
            hit = [x for x in new if rule in x and rel in x]
            print(f"{'ok  ' if hit else 'FAIL'} planted {name}: {hit[0] if hit else f'its own rule ({rule.strip()}) did not catch it; others: {new}'}")
            bad += not hit
            if old is None:
                f.unlink()
            else:
                f.write_text(old)
    return bad


def main():
    args = [a for a in sys.argv[1:] if a != "--self-test"]
    site = Path(args[0] if args else HERE.parent / "site").resolve()
    if "--self-test" in sys.argv:
        bad = self_test(site)
        print(f"site-rules self-test: {bad} failed" if bad else "site-rules self-test: every planted violation is caught by its own rule")
        sys.exit(1 if bad else 0)
    found = problems(site)
    print("\n".join(found + [f"site rules: {len(found)} problem(s)"]) if found else "site rules: ok (0 findings)")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
