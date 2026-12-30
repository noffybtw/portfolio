#!/usr/bin/env python3
"""fonts.py: the files of Mona Sans and Fragment Mono the site loads, cut out of the full ones in src/fonts/.

  python3 tools/fonts.py          writes site/fonts/mona-sans-latin.woff2, -rest.woff2, -latin-ext.woff2, fragment-mono-latin.woff2, -rest.woff2
  python3 tools/fonts.py --check  exit 1 when a page, style or script uses a letter, a weight or a width no file has

latin       what the pages are written with (LETTERS): it is asked for before the first words, so it has to be small
rest        the other letters of western Europe: only a page that shows one of them loads it (unicode-range in src/css/base.css)
latin-ext   Czech and the other languages of central Europe
Mona Sans keeps the weights and widths in KEEP and the features in FEATURES; the full files have 200 to 900 and 75 % to 125 %."""
import argparse, html, io, pathlib, re, sys
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parents[1]
KEEP = {"wdth": (100, 100, 125), "wght": (300, 300, 700)}
FEATURES = ["kern", "mark", "ccmp", "locl", "liga", "pnum", "tnum"]
LETTERS = {*range(0x20, 0x7F), *map(ord, "\u00a0©®°·×«»ÁÉÍÓÚÝáéíóúý‘’‚“”„•…€™−\u2013\u2014")}


def cut(name, letters):
    f = TTFont(ROOT / "src/fonts" / name); b = io.BytesIO()
    if "fvar" in f:
        instancer.instantiateVariableFont(f, KEEP).save(b); b.seek(0); f = TTFont(b)      # written and read again: the subsetter wants an entry for every letter
    o = Options(); o.layout_features = FEATURES; o.name_IDs = ["*"]; o.notdef_outline = True
    s = Subsetter(o); s.populate(unicodes=letters(set(f.getBestCmap()))); s.subset(f)
    b = io.BytesIO(); f.flavor = "woff2"; f.save(b); return b.getvalue(), sorted(f.getBestCmap())


def ranges(css):
    """unicode-range of every file in base.css: {file: set of numbers}"""
    out = {}
    for rule in re.findall(r"@font-face\s*{[^}]*}", css):
        m = re.search(r"(mona-sans|fragment-mono)-[a-z-]+", rule)
        if m:
            out[m.group(0)] = {n for a, b in re.findall(r"U\+([0-9A-F]+)(?:-([0-9A-F]+))?", rule) for n in range(int(a, 16), int(b or a, 16) + 1)}
    return out


def check():
    bad = []; say = ranges((ROOT / "src/css/base.css").read_text(encoding="utf-8"))
    has = {n: set(TTFont(ROOT / f"site/fonts/{n}.woff2").getBestCmap()) for n in say}
    for n, r in say.items():
        kin = [m for m in say if m[:4] == n[:4]]; full = set().union(*(has[m] for m in kin))
        bad += [f"{n}: base.css sends {chr(c)!r} (U+{c:04X}) to this file, it is in another one" for c in sorted((r & full) - has[n])]
        bad += [f"{chr(c)!r} is asked from {n} and {m}" for m in kin if m > n for c in sorted(r & say[m])]
        bad += [f"{chr(c)!r} is in {n}, but no rule asks for it" for c in sorted(has[n] - set().union(*(say[m] & has[m] for m in kin)))]
    full = has["mona-sans-latin"] | has["mona-sans-rest"] | has["mona-sans-latin-ext"]
    text = "".join(html.unescape(f.read_text(encoding="utf-8")) for d in ("content", "src/js", "src/ask", "tools/templates") for f in (ROOT / d).rglob("*") if f.suffix in (".json", ".js", ".html"))
    far = {c for c in map(ord, set(text)) if c in full and c not in LETTERS and c not in has["mona-sans-latin-ext"]}
    bad += [f"{chr(c)!r} (U+{c:04X}) stands in a text of the site, put it into LETTERS" for c in sorted(far)]
    for f in [*(ROOT / "src/css").glob("*.css"), *(ROOT / "tools/templates").glob("*.html")]:
        t = f.read_text(encoding="utf-8")
        for prop, (lo, _, hi) in (("font-weight", KEEP["wght"]), ("font-stretch", KEEP["wdth"])):
            bad += [f"{f.name}: {prop} {v} is outside the files" for v in re.findall(prop + r":\s*(\d+)%?\s*[;}\"]", t) if not lo <= int(v) <= hi]
    return bad


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("--check", action="store_true"); a = a.parse_args()
    if a.check:
        bad = check(); print("\n".join("BAD " + b for b in bad) or "FONTS OK"); sys.exit(bool(bad))
    near, far = lambda c: c & LETTERS, lambda c: c - LETTERS
    for new, old, letters in (("mona-sans-latin", "mona-sans-latin", near), ("mona-sans-rest", "mona-sans-latin", far), ("mona-sans-latin-ext", "mona-sans-latin-ext", lambda c: c),
                              ("fragment-mono-latin", "fragment-mono-latin", near), ("fragment-mono-rest", "fragment-mono-latin", far)):
        data, chars = cut(old + ".woff2", letters); (ROOT / f"site/fonts/{new}.woff2").write_bytes(data)
        run = []
        for c in chars:
            if run and c == run[-1][1] + 1: run[-1][1] = c
            else: run.append([c, c])
        print(f"{new}.woff2 {len(data) / 1024:.1f} KB, {len(chars)} letters: " + ", ".join(f"U+{x:04X}" + (f"-{y:04X}" if y > x else "") for x, y in run))
