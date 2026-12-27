#!/usr/bin/env python3
"""shade.py: writes src/css/shade.css, the one shade that lets his photos sink into the page, and the two noise tiles it needs (site/assets/noise/).

One side of a photo is a skewed gaussian step. m(z) = how much of the photo is left, z = distance from the middle inwards in units of --*-soft:
inside (z > 0) it bends quickly, outside its tail is TAIL times as long, so the last tenth of the photo takes a third of the window to go. Both ends are exactly 0 and 1.
Why two layers and why noise: a browser counts in whole levels after every step. A layer in the colour of the page (6 7 9) with this mask gives only 6 to 9 steps of light on its way in, a photo of 10 to 30 levels as few on its way
out, and every step is a straight line that the eye finds (his screenshots of 26.12.2026). So the mask is not a but a +- a little, pixel by pixel, with a tile of noise that has no low frequencies: the mean of a few pixels follows the
curve to a fifth of a level. The light of the page needs +- .07 for that, and in one layer the same noise lay on the photo too: 5 levels on bright clouds, a fine net over the sky (seen on 26.12. at 16:35). Therefore the photo goes out under
a black layer with little noise (AMP) and the light of the page comes in as a layer of its own (LIGHT; white of that hue with 9 of 255 parts, a tile moved by a quarter), +- half a level everywhere, whatever lies under it.
The first screen of the light theme (page of 240 levels) needs only the first layer, in the colour of the page. All other photos lie on the dark ground in both themes.
The mask is lo + (1 - lo) * tile * up, three plain layers put together by mask-composite; a browser that does not know it, or a tile that is missing, shows the curve without the noise.
Where the photo ends, the noise reaches up to the full page: the browser cuts the last level off, without noise the first step stands there as one straight line.
The second tile (grain) lies over the photo itself: 0 to 2 levels of white. His file has this fine grain, the compression takes it out of the dark places and leaves flat blocks.
A gradient cannot be told a function, so it gets stops of it. tools/check_f12.py and check_f13.py read the shade back from the screen."""
import io
import math
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/css/shade.css"
TAIL, END, AMP, LIGHT = 2, 2.6, .015, .07
INSIDE = (2.6, 2.1, 1.7, 1.35, 1, .66, .33)
OUTSIDE = (0, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.2, 2.4, 2.6)          # times TAIL
FINE = [-TAIL * v for v in reversed(OUTSIDE)] + list(reversed(INSIDE)); ROUGH = [-5.2, -4.4, -3.5, -2.5, -1.5, -.8, 0, .5, 1, 1.5, 2, 2.6]          # the light may miss the curve by a hundredth, nobody sees a tenth of a level


def phi(z):
    return .5 * (1 + math.erf(z / math.sqrt(2)))


def left(z):
    """how much of the photo is left at z, 0 at the far end of the tail and 1 at the end inside"""
    m = lambda z: 1 - 2 / (TAIL + 1) * (1 - phi(z)) if z >= 0 else 2 * TAIL / (TAIL + 1) * phi(z / TAIL)
    a, b = m(-END * TAIL), m(END)
    return min(1, max(0, (m(z) - a) / (b - a)))


def num(v):
    return f"{v:.4f}".rstrip("0").rstrip(".").replace("0.", ".", 1) if round(v, 4) else "0"


def stops(mid, soft, first, most, at):
    """lo and up of one side; first: the page stands before the photo (left, top), otherwise after it; most: the noise"""
    out = []
    for z in at:
        a = 1 - left(z); amp = min(a, 1 - a, most); lo = a - amp; up = 2 * amp / (1 - lo) if lo < 1 else 1; d = z if first else -z
        out.append((f"var({mid})" if not z else f"calc(var({mid}) {'-' if d < 0 else '+'} {num(abs(d))} * var({soft}))", lo, up))
    return out if first else out[::-1]


def pair(name, turn, one, two, most, at):
    """the two gradients of one direction: the page, the photo, the page"""
    s = stops(*one, True, most, at) + stops(*two, False, most, at); line = lambda k: f"linear-gradient({turn}, " + ", ".join(f"rgb(0 0 0 / {num(v[k])}) {v[0]}" for v in s) + ")"
    return f"  --lo-{name}: {line(1)};\n  --up-{name}: {line(2)};\n"


def both(most, at=FINE):
    return pair("x", "90deg", ("--l", "--l-soft"), ("--r", "--r-soft"), most, at) + pair("y", "180deg", ("--t", "--t-soft"), ("--b", "--b-soft"), most, at)


TEXT = f"""/* shade.css - written by tools/shade.py, do not edit: how his photos sink into the page. Two plain layers over a photo, no picture lies inside them: a black one with this mask takes the photo out, a second one brings
   the light of the page in. Each side has a middle and a softness: --l and --l-soft on the left, --r right, --t top, --b bottom (parts of the layer). A side that is not wanted has its middle far outside. The noise keeps the steps from being seen */
.fade, .ink {{ --l: -100%; --l-soft: 1%; --r: 200%; --r-soft: 1%; --t: -100%; --t-soft: 1%; --b: 200%; --b-soft: 1%; }}
:is(.fade, .ink)::before, :is(.fade, .ink)::after {{
  content: ""; position: absolute; inset: 0; background: #000; --move: 0 0;
{both(AMP)}
  -webkit-mask-image: var(--lo-x), var(--lo-y), var(--noise), var(--up-x), var(--up-y); mask-image: var(--lo-x), var(--lo-y), var(--noise), var(--up-x), var(--up-y);
  -webkit-mask-composite: source-over, source-over, source-in, source-over; mask-composite: add, add, intersect, add;
  -webkit-mask-size: auto, auto, var(--tile) var(--tile), auto, auto; mask-size: auto, auto, var(--tile) var(--tile), auto, auto;
  -webkit-mask-position: 0 0, 0 0, var(--move), 0 0, 0 0; mask-position: 0 0, 0 0, var(--move), 0 0, 0 0;
}}
:is(.fade, .ink)::after {{
  background: rgb(170 198 255 / .0353); --move: calc(var(--tile) / 4) calc(var(--tile) / 2);      /* over black exactly 6 7 9 */
{both(LIGHT, ROUGH)}}}
/* the light first screen: 240 levels of page, one layer in its colour is enough */
html[data-theme="light"] .hero .fade::before {{ background: var(--bg); }}
html[data-theme="light"] .hero .fade::after {{ content: none; }}
/* one pixel of a tile is one pixel of the screen */
:root {{ --tile: 128px; --noise: url("/assets/noise/mask.webp"); --grain-tile: url("/assets/noise/grain.webp"); }}
@media (min-resolution: 1.2dppx) {{ :root {{ --tile: 102.4px; }} }}
@media (min-resolution: 1.4dppx) {{ :root {{ --tile: 85.333px; }} }}
@media (min-resolution: 1.7dppx) {{ :root {{ --tile: 73.143px; }} }}
@media (min-resolution: 1.9dppx) {{ :root {{ --tile: 64px; }} }}
@media (min-resolution: 2.4dppx) {{ :root {{ --tile: 48.762px; }} }}
@media (min-resolution: 2.9dppx) {{ :root {{ --tile: 42.667px; }} }}
"""


def blue(n, seed):
    """even noise without its low frequencies: a random field, high-passed and put back to even ranks, over and over"""
    x = np.random.default_rng(seed).random((n, n)); f = np.fft.fftfreq(n); keep = 1 - np.exp(-(np.hypot(*np.meshgrid(f, f)) / .28) ** 2)
    for _ in range(30):
        y = np.fft.ifft2(np.fft.fft2(x) * keep).real; z = np.empty(n * n); z[np.argsort(y.ravel())] = (np.arange(n * n) + .5) / (n * n); x = z.reshape(n, n)
    return x


def tile(name, alpha, white):
    a = np.zeros(alpha.shape + (4,), np.uint8); a[..., :3] = 255 if white else 0; a[..., 3] = alpha; b = io.BytesIO(); Image.fromarray(a, "RGBA").save(b, "WEBP", lossless=True, exact=True, method=6)
    f = ROOT / f"site/assets/noise/{name}.webp"; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b.getvalue()); print(f.name, len(b.getvalue()), "bytes, mean", round(float(alpha.mean()), 2))


if __name__ == "__main__":
    OUT.write_text(TEXT, encoding="utf-8"); print(OUT.name, len(TEXT), "bytes")
    tile("mask", np.round(blue(128, 3) * 31).astype(np.uint8) * 8 + 4, False)          # 32 steps are enough for +- AMP and weigh a third less
    tile("grain", np.minimum(2, (blue(128, 8) * 3).astype(np.uint8)), True)
