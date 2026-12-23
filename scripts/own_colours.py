"""Contrast of the own-colour button pairs (--bv-btn-bg / --bv-btn-fg) an app declares, for kit-audit.py. Pure Python, no packages.

Resolves var() (app :root over the kit's tokens), light-dark(), color-mix() in srgb/oklab, hex, rgb(), oklch(), white/black.
>>> t = {"--bv-ink": "light-dark(#000, #fff)", "--bv-bg": "light-dark(#fff, #000)"}
>>> check(".a { --bv-btn-bg: var(--bv-ink); --bv-btn-fg: var(--bv-bg); }", t)
[]
>>> check(".a { --bv-btn-bg: #777; --bv-btn-fg: #888; }", t)[0][1]
'text contrast 1.3 to 1 (light), needs 4.5'
>>> check(".a { --bv-btn-bg: #000; }", t)[0][1]
'only one of --bv-btn-bg / --bv-btn-fg is set: the button keeps its normal colours'
>>> check(".a { --bv-btn-bg: #000; --bv-btn-fg: #fff } .a:hover { --bv-btn-bg: #eee }", t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(".a { --bv-btn-bg: var(--brand); --bv-btn-fg: #fff }", t)[0][1]
'cannot check .a: set the pair to colours or tokens the audit can read (light)'
>>> pair = ".a { --bv-btn-bg: #000; --bv-btn-fg: #fff; "
>>> check(pair + "&:hover { --bv-btn-bg: #eee } }", t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(".bar { .a { --bv-btn-bg: #777; --bv-btn-fg: #888 } }", t)[0][1]
'text contrast 1.3 to 1 (light), needs 4.5'
>>> var = ".a { --bv-btn-bg: var(--x); --bv-btn-fg: #fff }"
>>> check(var + 'html { --x: #eee }', t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(var + 'html { --x: #eee } :root { --x: #000 }', t)
[]
>>> check(var + ':root { --x: #000 } :root[data-theme="dark"] { --x: #eee }', t)[0][1]
'cannot check .a: --x has another value under :root[data-theme="dark"]'
>>> check(var + ':root { --x: #eee } @media (prefers-color-scheme: dark) { :root { --x: #000 } }', t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(var + ':root { --x: #000 } @media (prefers-color-scheme: dark) { :root { --x: #eee } }', t)[0][1]
'text contrast 1.2 to 1 (dark), needs 4.5'
>>> check(var + ':root { --x: #000 } @media (min-width: 40em) { :root { --x: #eee } }', t)[0][1]
'cannot check .a: --x has another value under @media (min-width: 40em) :root'
>>> check(".a { --x: #000; --bv-btn-bg: var(--x); --bv-btn-fg: #fff } .a:hover { --x: #eee }", t)[0][1]
'cannot check .a: --x has another value under .a:hover'
>>> check(".a { --bv-btn-bg: color-mix(in srgb, #000 40%, #000 40%); --bv-btn-fg: #fff }", t)[0][1]
'cannot check .a: set the pair to colours or tokens the audit can read (light)'
>>> check("@scope (.x) { .a { --bv-btn-bg: #000; --bv-btn-fg: #fff } }", t)[0][1]
'cannot check .a: @scope (.x) is not read by the audit'
>>> check(".a { --bv-btn-bg: #000; --bv-btn-fg: #fff", t)[0][1]
'cannot check .a { --bv-btn-bg: #000; --bv-btn-fg: #fff: the audit cannot parse this rule'
>>> check(".a,\\n.b { --bv-btn-bg: #000 }", t)[0][1]
'only one of --bv-btn-bg / --bv-btn-fg is set: the button keeps its normal colours'
>>> check(".a,\\n.b { --bv-btn-bg: #777; --bv-btn-fg: #888 }", t)[0][1]
'text contrast 1.3 to 1 (light), needs 4.5'
>>> check(".a,\\n.b { --bv-btn-bg: #000; --bv-btn-fg: #fff } .a:hover { --bv-btn-bg: #eee }", t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(pair + '} [data-theme="dark"] .a { --bv-btn-bg: #222 }', t)
[]
>>> check(pair + '} :root[data-theme="dark"] .a { --bv-btn-bg: #eee }', t)[0][1]
'text contrast 1.2 to 1 (dark), needs 4.5'
>>> check(pair + '} .bar .a.on { --bv-btn-bg: #eee }', t)[0][1]
'text contrast 1.2 to 1 (light), needs 4.5'
>>> check(pair + '} .a.on .icon, .b.a-x { --bv-btn-bg: #eee }', t)[0][1]
'only one of --bv-btn-bg / --bv-btn-fg is set: the button keeps its normal colours'
>>> check(".bar .a { --bv-btn-bg: #000; --bv-btn-fg: #fff } .a.on { --bv-btn-bg: #eee }", t)[0][1]
'cannot check .a.on: it sets one of the pair and the other may come from .bar .a'
>>> check(".a { --bv-btn-bg: color-mix(in srgb, #000 0%, #fff 0%); --bv-btn-fg: #fff }", t)[0][1]
'cannot check .a: set the pair to colours or tokens the audit can read (light)'
>>> check(":root { --bv-btn-bg: initial; --bv-btn-fg: initial }", t)
[]
"""

import math
import re

TOKEN = re.compile(r""""(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#\{[^{}]*\}|[(){};]""")
SCHEME = re.compile(r"@media (?:(?:screen|all) and )?\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)")
ROOTS = {"html": 0, ":root": 1, "html:root": 1, ":host": 1}  # cascade rank of the selectors that mean "everywhere"
SCHEMES = ("light", "dark")
STATE = re.compile(r":(?:hover|active|focus-visible|focus|enabled)\b|:not\((?:[^()]|\([^()]*\))*\)|:(?:where|is)\(\s*:(?:[^()]|\([^()]*\))*\)")
THEME = re.compile(r"""\[data-[\w-]*theme[^\]]*=\s*["']?(dark|light)\b|(?:^|[\s>+~])(?:html|body|:root)?\.(dark|light)(?=[\s>+~])""")
PAIR = ("--bv-btn-bg", "--bv-btn-fg")


def _split(s):
    """Split on top-level commas."""
    out, depth, cur = [], 0, ""
    for ch in s:
        depth += (ch == "(") - (ch == ")")
        if ch == "," and not depth:
            out.append(cur.strip())
            cur = ""
        else:
            cur += ch
    return [*out, cur.strip()]


def _blank(css):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), css, flags=re.S)


def _blocks(css):
    """[(body offset, preludes from the outermost in, {custom property: value}, declaration offsets)], nested blocks too."""
    out, stack, last, depth = [], [], 0, 0
    for m in TOKEN.finditer(css):
        ch = m[0]
        if ch in "()":
            depth = max(0, depth + (1 if ch == "(" else -1))
        if ch not in ("{", "}", ";") or (ch == ";" and depth):
            continue
        text, at, last, depth = css[last : m.start()], last, m.end(), 0
        if ch == "{":
            stack.append((" ".join(text.split()), m.end(), {}, []))
            continue
        if stack and (d := re.match(r"\s*(--[\w-]+)\s*:(.*)", text, re.S)):
            stack[-1][2][d[1]] = d[2].strip()
            stack[-1][3].append(at + d.start(1))
        if ch == "}" and stack:
            out.append((stack[-1][1], [f[0] for f in stack], stack[-1][2], stack[-1][3]))
            stack.pop()
    return sorted(out, key=lambda b: b[0])


def _scope(preludes):
    """(at-rules around the block, its selectors with the nesting written out)."""
    at, sels = [], [""]
    for p in preludes:
        if p.startswith("@"):
            if not p.startswith("@layer"):
                at.append(p)
        else:
            sels = [x.replace("&", up) if "&" in x else f"{up} {x}".strip() for up in sels for x in _split(p)]
    return at, sels


def _parts(selector):
    """[simple selectors] of each compound, the outermost first."""
    compounds = re.split(r"\s*[>+~]\s*(?![^\[(]*[\])])|\s+(?![^\[(]*[\])])", selector.strip())
    return [re.findall(r"::?[\w-]+(?:\([^()]*\))?|\[[^\]]*\]|[.#]?[\w-]+|\*|&", c) for c in compounds]


def _covers(k, s):
    """Does a rule for `k` also apply to every element `s` picks?"""
    a, b = _parts(k), _parts(s)
    return 0 < len(a) <= len(b) and set(a[-1]) <= set(b[-1]) and a[:-1] == b[len(b) - len(a) : -1]


def _schemes(at):
    """The schemes a block under these at-rules can show in."""
    only = {m[1] for p in at if (m := SCHEME.fullmatch(p))}
    return SCHEMES if not only else tuple(only) if len(only) == 1 else ()


def app_tokens(css, tokens):
    """({scheme: tokens}, {name: [(selector, value, described)]}): what :root / html give, and every value set anywhere else."""
    found, other = [], {}
    for off, preludes, decls, _ in _blocks(_blank(css)):
        at, sels = _scope(preludes)
        plain = all(SCHEME.fullmatch(p) for p in at)
        for s in sels:
            if plain and s in ROOTS:
                found.append((ROOTS[s], off, _schemes(at), decls))
                continue
            for k, v in decls.items():
                if k not in PAIR:
                    other.setdefault(k, []).append((s, v, " ".join([*at, s])))
    env = {scheme: dict(tokens) for scheme in SCHEMES}
    for _, _, schemes, decls in sorted(found, key=lambda f: f[:2]):
        for scheme in schemes:
            env[scheme].update(decls)
    return env, other


def _deps(values, tokens):
    """Every name the values reach through var()."""
    seen, todo = set(), list(values)
    while todo:
        for name in re.findall(r"var\(\s*(--[\w-]+)", todo.pop()):
            if name not in seen:
                seen.add(name)
                todo.append(tokens.get(name, ""))
    return sorted(seen)


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _gam(c):
    c = max(0.0, min(1.0, c))
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def _to_oklab(rgb):
    r, g, b = map(_lin, rgb)
    def cbrt(x):
        return math.copysign(abs(x) ** (1 / 3), x)

    lo = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return (0.2104542553 * lo + 0.793617785 * m - 0.0040720468 * s,
            1.9779984951 * lo - 2.428592205 * m + 0.4505937099 * s,
            0.0259040371 * lo + 0.7827717662 * m - 0.808675766 * s)


def _from_oklab(lab):
    L, a, b = lab
    lo = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    return (_gam(4.0767416621 * lo - 3.3077115913 * m + 0.2309699292 * s),
            _gam(-1.2684380046 * lo + 2.6097574011 * m - 0.3413193965 * s),
            _gam(-0.0041960863 * lo - 0.7034186147 * m + 1.707614701 * s))


def colour(v, tokens, scheme, seen=()):
    """sRGB (0..1) triple, or None when this value cannot be read (unknown name, transparency...)."""
    v = v.strip()
    low = v.lower()
    if low in ("white", "black"):
        return (1.0,) * 3 if low == "white" else (0.0,) * 3
    if m := re.fullmatch(r"#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})", v):
        h = m[1] if len(m[1]) == 6 else "".join(c * 2 for c in m[1])
        return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))
    m = re.fullmatch(r"([\w-]+)\((.*)\)", v, re.S)
    if not m:
        return None
    fn, args = m[1].lower(), _split(m[2])
    if fn == "var":
        name = args[0]
        if name in tokens and name not in seen:
            return colour(tokens[name], tokens, scheme, (*seen, name))
        return colour(",".join(args[1:]), tokens, scheme, seen) if len(args) > 1 else None
    if fn == "light-dark" and len(args) == 2:
        return colour(args[scheme == "dark"], tokens, scheme, seen)
    if fn in ("rgb", "oklch"):
        n = [x for x in re.split(r"[\s,/]+", m[2].strip()) if x]
        if len(n) != 3:
            return None
        try:
            num = [float(x.rstrip("%deg")) for x in n]
        except ValueError:
            return None
        if fn == "rgb":
            return tuple(x / (100 if t.endswith("%") else 255) for x, t in zip(num, n))
        L, C, H = num[0] / (100 if n[0].endswith("%") else 1), num[1], math.radians(num[2])
        return _from_oklab((L, C * math.cos(H), C * math.sin(H)))
    if fn == "color-mix" and len(args) == 3:
        space = args[0].split()[-1]
        parts = []
        for a in args[1:]:
            p = re.search(r"\s+([\d.]+)%$|^([\d.]+)%\s+", a)
            c = colour(re.sub(r"\s+[\d.]+%$|^[\d.]+%\s+", "", a), tokens, scheme, seen)
            if c is None:
                return None
            parts.append((c, float(p[1] or p[2]) / 100 if p else None))
        (c1, p1), (c2, p2) = parts
        p1 = p1 if p1 is not None else (1 - p2 if p2 is not None else 0.5)
        p2 = p2 if p2 is not None else 1 - p1
        if min(p1, p2) < 0 or p1 + p2 < 0.999999:  # under 100% the result is see-through; 0% and 0% is invalid
            return None
        t = p1 / (p1 + p2)
        if space == "srgb":
            return tuple(a * t + b * (1 - t) for a, b in zip(c1, c2))
        if space == "oklab":
            return _from_oklab([a * t + b * (1 - t) for a, b in zip(_to_oklab(c1), _to_oklab(c2))])
    return None


def contrast(a, b):
    def lum(c):
        return 0.2126 * _lin(c[0]) + 0.7152 * _lin(c[1]) + 0.0722 * _lin(c[2])

    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def check(css, tokens, app_css=None):
    """[(offset, message)] for every rule of `css` that sets the pair badly. A state rule (:hover...) that sets one of the two
    takes the other from the rule it builds on. `app_css` is all the app's styles, when `css` is one sheet of them."""
    css = _blank(css)
    env, other = app_tokens(css if app_css is None else app_css, tokens)
    rules, base, local, read = [], {}, {}, set()
    for off, preludes, decls, offsets in _blocks(css):
        at, sels = _scope(preludes)
        read.update(offsets)
        pair = {k: decls[k] for k in PAIR if k in decls}
        for s in sels:
            key = STATE.sub("", s)
            if s not in ROOTS:
                local.setdefault((tuple(at), s), {}).update({k: v for k, v in decls.items() if k not in PAIR})
            if pair and not STATE.search(s):
                base.setdefault((tuple(at), key), {}).update(pair)
        if pair:
            rules.append((off, at, sels, pair))
    out = []
    for off, at, sels, own in rules:
        for s in sels:
            if msg := _judge(s, at, own, base, local, env, other):
                out.append((off, msg))
                break
    for m in re.finditer(r"--bv-btn-(?:bg|fg)\s*:", css):
        if m.start() not in read:
            line = css[css.rfind("\n", 0, m.start()) + 1 :].split("\n")[0].strip()
            out.append((m.start(), f"cannot check {line}: the audit cannot parse this rule"))
    return sorted(out)


def _judge(s, at, own, base, local, env, other):
    """What is wrong with the pair `own` set by selector `s`, or None."""
    name = s or " ".join(at)
    if unread := [p for p in at if not p.startswith(("@media", "@supports", "@container"))]:
        return f"cannot check {name}: {unread[0]} is not read by the audit"
    if not s or "#{" in s:
        return f"cannot check {name}: not a plain selector"
    key, ctx = STATE.sub("", s), tuple(at)
    if len(own) == 2 and all(v == "initial" for v in own.values()):
        return None  # a reset: no own colours here
    # the other half comes from the rules that also match this element, the most specific last
    under = sorted((k for k in base if k[0] in ((), ctx) and _covers(k[1], key)), key=lambda k: sum(map(len, _parts(k[1]))))
    pair = {}
    for k in under:
        pair.update(base[k])
    pair.update(own)
    schemes = _schemes(at)
    if len(own) < 2 and (theme := {a or b for a, b in THEME.findall(s)}) and len(theme) == 1:
        schemes = tuple(x for x in schemes if x in theme)  # a half changed under a dark (or light) parent shows only there
    if len(pair) < 2:
        mine_names = {p for p in _parts(key)[-1] if p[:1] in ".#"}
        if near := [k for _, k in base if mine_names & set(_parts(k)[-1]) and len(base[(_, k)]) == 2]:
            return f"cannot check {name}: it sets one of the pair and the other may come from {near[0]}"
        return "only one of --bv-btn-bg / --bv-btn-fg is set: the button keeps its normal colours"
    over = local.get((ctx, s), {})  # this very rule's names beat the ones of the rule it builds on
    mine = {**local.get(((), key), {}), **local.get((ctx, key), {}), **local.get(((), s), {}), **over}
    for scheme in schemes:
        tokens = {**env[scheme], **mine}
        bg, fg = (colour(pair[k], tokens, scheme) for k in PAIR)
        if bg is None or fg is None:
            return f"cannot check {name}: set the pair to colours or tokens the audit can read ({scheme})"
        if contrast(bg, fg) < 4.5:
            return f"text contrast {contrast(bg, fg):.1f} to 1 ({scheme}), needs 4.5"
    for scheme in schemes:
        tokens = {**env[scheme], **mine}
        for dep in _deps(pair.values(), tokens):
            for sel, value, where in other.get(dep, []):
                beaten = sel == s or (sel == key and dep in over)
                if value != tokens.get(dep) and not beaten and (dep not in mine or STATE.sub("", sel) == key):
                    return f"cannot check {name}: {dep} has another value under {where}"
    return None


def root_tokens(css):
    """Custom properties that :root / html give everywhere (the light values where a dark media block differs)."""
    return app_tokens(css, {})[0]["light"]
