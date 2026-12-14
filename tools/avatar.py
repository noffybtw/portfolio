"""avatar.py: writes site/assets/avatar.svg, the "YK" monogram (Newsreader italic outlines, no font needed)."""
import io, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
font = TTFont(ROOT / "site/fonts/newsreader-italic-200-800-latin.woff2")
font = instantiateVariableFont(font, {"wght": 460, "opsz": 48})
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
upm = font["head"].unitsPerEm

def outline(text, kern=-60):
    x, parts = 0, []
    for ch in text:
        g = cmap[ord(ch)]
        parts.append((g, x)); x += hmtx[g][0] + kern
    b = BoundsPen(gs)
    for g, dx in parts:
        gs[g].draw(TransformPen(b, (1, 0, 0, 1, dx, 0)))
    return parts, b.bounds

parts, (x0, y0, x1, y1) = outline("YK")
size = 64; target_h = 23  # cap height in px inside a 64 px disc
s = target_h / (y1 - y0)
w = (x1 - x0) * s
tx = (size - w) / 2 - x0 * s - 0.5
ty = size / 2 + target_h / 2 + y0 * s + 0.5
pen = SVGPathPen(gs)
for g, dx in parts:
    gs[g].draw(TransformPen(pen, (s, 0, 0, -s, tx + dx * s, ty)))
import re
d = re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.2f}", pen.getCommands())
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="YK">
<circle cx="32" cy="32" r="32" fill="#0c1117"/>
<circle cx="32" cy="32" r="29.5" fill="none" stroke="#26313c" stroke-width="1"/>
<path fill="#e9eef2" d="{d}"/>
<circle cx="53" cy="53" r="8" fill="#f3f5f6"/>
<circle cx="53" cy="53" r="5" fill="#2fd07c"/>
</svg>
'''
(ROOT / "site/assets/avatar.svg").write_text(svg)
print("ok", len(svg))
