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
'cannot check contrast (light): set the pair to colours or tokens the audit can read'
"""

import math
import re

RULE = re.compile(r"([^{}]+)\{([^{}]*)\}", re.S)
STATE = re.compile(r":(?:hover|active|focus-visible|focus|enabled)\b|:(?:not|where|is)\([^()]*\)")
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


def check(css, tokens, sheet_tokens=None):
    """[(offset, message)] for every rule of `css` that sets the pair badly. A state rule (:hover...) that sets one of the two
    takes the other from the rule it builds on."""
    css = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), css, flags=re.S)
    tokens = {**tokens, **(sheet_tokens or {})}
    rules = []
    for m in RULE.finditer(css):
        sel = m[1].strip().split("\n")[-1].strip()
        decls = {k: v.strip() for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;]+)", m[2])}
        if any(k in decls for k in PAIR):
            local = {k: v for k, v in decls.items() if k not in PAIR}
            rules.append((m.start(2), sel, decls, local))
    base = {}
    for _, sel, decls, _local in rules:
        for s in _split(sel):
            base.setdefault(STATE.sub("", s), {}).update({k: decls[k] for k in PAIR if k in decls and not STATE.search(s)})
    out = []
    for off, sel, decls, local in rules:
        for s in _split(sel):
            pair = {**base.get(STATE.sub("", s), {}), **{k: decls[k] for k in PAIR if k in decls}}
            if len(pair) < 2:
                out.append((off, "only one of --bv-btn-bg / --bv-btn-fg is set: the button keeps its normal colours"))
                break
            bad = None
            for scheme in ("light", "dark"):
                bg, fg = (colour(pair[k], {**tokens, **local}, scheme) for k in PAIR)
                if bg is None or fg is None:
                    bad = f"cannot check contrast ({scheme}): set the pair to colours or tokens the audit can read"
                elif contrast(bg, fg) < 4.5:
                    bad = f"text contrast {contrast(bg, fg):.1f} to 1 ({scheme}), needs 4.5"
                if bad:
                    break
            if bad:
                out.append((off, bad))
                break
    return out


def root_tokens(css):
    """Custom properties declared on a bare :root (first level of any block whose selector starts with :root and has no attribute)."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out = {}
    for m in RULE.finditer(css):
        if m[1].strip().split("\n")[-1].strip() == ":root":
            out.update({k: v.strip() for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;]+)", m[2])})
    return out
