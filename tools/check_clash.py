#!/usr/bin/env python3
"""check_clash.py [folder with the css]: the css of all parts lies in one file, so a short class name with a rule of its own in two parts hits both (24.12.2026: `.sc` of the list, opacity 0, hid the whole cathedral `.sc`).
Lists every class that has a rule of its own (the class alone, with a state or a pseudo element, not inside another selector) in the files of two different parts. Exit 1 when there is one.
A rule that only sets variables (--mid, --g-left: shade.css, the recipe that all photos share) moves and hides nothing: it does not count."""
import collections, pathlib, re, sys
PART = {"base": "T", "about": "T", "shell": "T", "hero": "H", "light": "L", "contact": "L", "foot": "L", "home": "P", "live": "P", "route": "P", "panels": "P", "list": "D", "case": "D", "ask": "S", "pages": "L"}
root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "src/css"
own = collections.defaultdict(lambda: collections.defaultdict(list)); files = sorted(root.glob("*.css"))
for f in files:
    s = re.sub(r"/\*.*?\*/", "", f.read_text(), flags=re.S)
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", s):
        if m.group(2).strip() and all(d.strip().startswith("--") for d in m.group(2).split(";") if d.strip()): continue
        for sel in m.group(1).split(","):
            q = re.fullmatch(r"\.([\w-]+)((?:\.[\w-]+|::?[\w-]+(?:\([^)]*\))?)*)", sel.strip())
            if q: own[q.group(1)][PART.get(f.stem, f.stem)].append((f.name, m.group(2).strip()[:80]))
bad = {c: d for c, d in own.items() if len(d) > 1}
for c, d in sorted(bad.items()): print(f"CLASH .{c}: " + " | ".join(f"{k} {v[0][0]} {{ {v[0][1]} }}" for k, v in d.items()))
print(f"{'CLASHES ' + str(len(bad)) if bad else 'CLASH OK'}: {len(own)} classes in {len(files)} files"); sys.exit(bool(bad))
