#!/usr/bin/env python3
"""photos.py --src DIR [--out DIR]: every photo of the site from the pictures in one folder.

DIR holds plain pictures named by their role (png or jpg, any size, the same framing as before):
  night, day, smile    first screen; with night-empty / day-empty (the same frame without him) and night-him / day-him (his outline with a margin, white on black)
                       and night-figure / day-figure (his exact outline, for the grains of src/js/dust.js; without it the outline with the margin is used): the upright frames, for a phone
  paris, brussels      the same two photos as one wide picture of 1920x1080, from 601 px on; with -empty (without him) and -cut (his exact outline)
  band-wide            the wide picture of the band
  band, band-alt       photo band under the first screen;  rules, contact   the two sections with a photo;  me   the round picture in the header
Better originals later: put them into the folder under the same names and run it again. Nothing here is sized in pixels of a source.
Writes site/assets/hero/, site/assets/photos/ and tools/templates/photos.html (sizes and tiny placeholders for the templates).
Only crop, scale and soft outer edges: light, contrast and colours stay as they are in the picture."""
import argparse, ast, base64, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
LIMIT = 160 * 1024
cv2.setNumThreads(2)

# first screen: picture name, crop for a phone (left, top, right, bottom as parts of the frame)
HERO = {"n": ("night", (0, .125, 1, .985)), "d": ("day", (0, .398, .70, 1)), "s": ("smile", (0, .10, 1, .96))}
# the wide photo of the same evening and the same day: its name and its widths, one pixel of the file is at least one pixel of the screen up to a window of 1920 px
CITY = {"n": "paris", "d": "brussels"}
WIDTHS, HEAVY = (1280, 1600, 1920), 415 * 1024
# sections: computer = a 1800x1200 frame, the photo is `width` of it, starts at `x`, `top` = its first row, and melts into the dark on the sides named in `melt` (parts of the frame)
#           phone = a crop of its own, 900x1125
DARK = (9, 7, 6)          # b, g, r of the night page
BANDS = {
    "band": dict(x=.30, width=.70, top=.07, melt=(.30, .58), phone=(0, .04, 1, .9775)),
    "band-alt": dict(x=.30, width=.70, top=.07, melt=(.30, .58), phone=(0, .04, 1, .9775)),
    "rules": dict(x=.30, width=.70, top=.13, melt=(.30, .60), phone=(0, .0625, 1, 1)),
    "contact": dict(x=0, width=.78, top=.33, melt=(.78, .36), phone=(0, .0625, 1, 1)),
}


def read(src, name, flag=cv2.IMREAD_COLOR):
    for ext in ("png", "jpg", "jpeg", "webp"):
        f = src / f"{name}.{ext}"
        if f.is_file():
            return cv2.imread(str(f), flag)
    return None


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * t * (t * (6 * t - 15) + 10)


def dither(x, seed, amount=1.1):
    """a little grain, so that the melting side of a photo has no steps after the compression"""
    return x + np.random.default_rng(seed).normal(0, amount, x.shape[:2] + (1,)).astype(np.float32)


def resize(x, w, h):
    return cv2.resize(x, (w, h), interpolation=cv2.INTER_AREA if w < x.shape[1] else cv2.INTER_LANCZOS4)


def crop(x, box):
    H, W = x.shape[:2]
    return x[round(box[1] * H):round(box[3] * H), round(box[0] * W):round(box[2] * W)]


def save(path, x, q=84, limit=LIMIT):
    x = np.clip(np.round(x), 0, 255).astype(np.uint8)
    while True:
        ok, buf = cv2.imencode(".webp", x, [cv2.IMWRITE_WEBP_QUALITY, q])
        if len(buf) <= limit or q <= 50:
            break
        q -= 3
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(buf.tobytes())
    print(f"{path.name:22} {x.shape[1]}x{x.shape[0]} {len(buf) // 1024:4} KB  q{q}")
    return x


def avif(path, x, q):
    """the lighter twin of a photo: as close to the picture as its webp, a quarter to a third smaller"""
    Image.fromarray(cv2.cvtColor(np.clip(np.round(x), 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)).save(path, "AVIF", quality=q, speed=5)
    print(f"{path.name:22} {x.shape[1]}x{x.shape[0]} {path.stat().st_size // 1024:4} KB  q{q}")


def twins(src, out):
    """the photos of the first screen once more as AVIF. Every other browser takes the webp"""
    work = []
    for key, name in CITY.items():
        im = read(src, HERO[key][0]).astype(np.float32); p = crop(im, HERO[key][1]); pw = min(1170, max(780, round(.9 * p.shape[1])))
        work += [(f"{key}-tall-780", p, 780, 64), (f"{key}-tall", p, pw, 66)]
        im = read(src, name).astype(np.float32); work += [(f"{name}-{w}", im, w, 72) for w in WIDTHS]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda j: avif(out / f"hero/{j[0]}.avif", resize(j[1], j[2], round(j[2] * j[1].shape[0] / j[1].shape[1])), j[3]), work))


def steps(x):
    """the soft edge in 16 steps: a small file weighs a quarter less, and the edge lies on the same picture anyway"""
    x = x.copy(); x[..., 3] = np.round(x[..., 3] / 17) * 17
    return x


def tiny(x):
    x = np.clip(x[..., :3], 0, 255).astype(np.uint8)
    s = cv2.GaussianBlur(cv2.resize(x, (20, max(4, round(20 * x.shape[0] / x.shape[1]))), interpolation=cv2.INTER_AREA), (0, 0), .8)
    return "data:image/webp;base64," + base64.b64encode(cv2.imencode(".webp", s, [cv2.IMWRITE_WEBP_QUALITY, 40])[1].tobytes()).decode()


def him_box(mask):
    ys, xs = np.where(mask > 127)
    H, W = mask.shape[:2]
    top, bottom = ys.min(), ys.max() + 1
    head = xs[ys < top + (bottom - top) * .10]
    return [round(float(v), 4) for v in (xs.min() / W, top / H, (xs.max() + 1) / W, bottom / H, head.mean() / W)]


def body_rows(mask, n=16):
    """his left and right edge in n slices from the hair to the lowest row, as parts of the frame: the names of the agents follow it"""
    ys = np.where(mask.max(1) > 127)[0]
    H, W = mask.shape
    out = []
    for part in np.array_split(np.arange(ys.min(), ys.max() + 1), n):
        xs = np.where(mask[part] > 127)[1]
        out += [round(float(xs.min()) / W, 3), round(float(xs.max() + 1) / W, 3)]
    return [round(float(ys.min()) / H, 4), round(float(ys.max() + 1) / H, 4)] + out


def bright_spots(im, box, n=44, seed=4, cols=150, rows=200, left=0):
    """places the light comes from (lamps, sky, wet stones), as parts of the frame: the grains leave from there. `left`: up to here the shade of the page lies over the photo, no light is seen there"""
    c = cv2.GaussianBlur(cv2.resize(im, (cols, rows), interpolation=cv2.INTER_AREA), (0, 0), 1.2).astype(np.float64) / 255
    g = c.mean(2) * (1 + 1.4 * (1 - c.min(2) / np.maximum(c.max(2), .01)))          # a lamp has a colour, a cloud has less
    x, y = (np.arange(cols) + .5) / cols, (np.arange(rows) + .5) / rows
    him = ((x > box[0] - .02) & (x < box[2] + .02))[None] & ((y > box[1] - .02) & (y < box[3] + .02))[:, None]
    w = np.where(him | (x < left)[None], 0, g ** 9)
    low = y > .60                                    # the ground gives a third of them, however dark it is
    w[~low] /= w[~low].sum() / .66
    w[low] /= w[low].sum() / .34
    pick = np.random.default_rng(seed).choice(w.size, n, replace=False, p=(w / w.sum()).ravel())
    return [round(float(v), 3) for i in sorted(pick) for v in (x[i % cols], y[i // cols])]


def in_crop(d, c):
    """his numbers of the upright frame as parts of the crop a phone shows"""
    X, Y = (lambda v: (v - c[0]) / (c[2] - c[0])), (lambda v: (v - c[1]) / (c[3] - c[1])); r4 = lambda q: [round(float(v), 4) for v in q]
    b, p, r, l = d["him"], d["patch"], d["rows"], d.get("lights", [])
    out = dict(him=r4((X(b[0]), Y(b[1]), X(b[2]), Y(b[3]), X(b[4]))), patch=r4((X(p[0]), Y(p[1]), X(p[2]), Y(p[3]))), rows=r4([Y(r[0]), Y(r[1])] + [X(v) for v in r[2:]]))
    return out | (dict(lights=r4(Y(v) if i % 2 else X(v) for i, v in enumerate(l)), fill=d["fill"]) if l else {})


def hero(src, out, key, data):
    name, phone = HERO[key]
    im = read(src, name)
    if im is None:
        print("no picture", name); return
    H, W = im.shape[:2]
    full = im.astype(np.float32)
    widths = [] if key in CITY else [w for w in (960, 1440, 1920) if w <= W * 1.02] or [W]
    for w in widths:
        save(out / f"hero/{key}-{w}.webp", resize(full, w, round(w * H / W)), 86, 270 * 1024 * w // 960)
    p = crop(full, phone)
    pw = min(1170, max(780, round(.9 * p.shape[1])))
    tall = [780, pw] if pw > 900 else [pw]      # a phone with a 2x screen takes the small one, an iPhone (3x) the full one
    save(out / f"hero/{key}-tall.webp", resize(p, pw, round(pw * p.shape[0] / p.shape[1])), 84, 290 * 1024)
    if len(tall) > 1:
        save(out / f"hero/{key}-tall-780.webp", resize(p, 780, round(780 * p.shape[0] / p.shape[1])), 84, 150 * 1024)
    data[key] = dict(w=W, h=H, widths=widths, tall=tall, tw=pw, th=round(pw * p.shape[0] / p.shape[1]), tiny=tiny(full), tiny_tall=tiny(p))
    mask, empty = read(src, name + "-him", cv2.IMREAD_GRAYSCALE), read(src, name + "-empty")
    if mask is None:
        print("no outline for", key); return
    mask = cv2.resize(mask, (W, H)); bare = empty is not None; empty = resize(empty if bare else im, W, H)
    box = him_box(mask)
    grow = max(3, round(W * .010))
    soft = cv2.GaussianBlur(cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2)).astype(np.float32) / 255, (0, 0), W * .0032)
    # the patch: the same place without him. It lies over the finished photo while the particles gather, then fades away
    pad = 4 * grow / W
    cut = (max(0, box[0] - pad), max(0, box[1] - pad), min(1, box[2] + pad), min(1, box[3] + pad))
    rgba = np.dstack([empty.astype(np.float32), soft * 255])
    if key not in CITY:
        save(out / f"hero/{key}-empty.webp", crop(rgba, cut), 80, 130 * 1024)
    data[key].update(him=box, patch=[round(float(v), 4) for v in cut], bare=bare)
    fig = read(src, name + "-figure", cv2.IMREAD_GRAYSCALE)
    fig = mask if fig is None else cv2.resize(fig, (W, H), interpolation=cv2.INTER_LINEAR)
    data[key].update(rows=body_rows(fig))
    if not bare:
        data[key]["phone"] = in_crop(data[key], phone); return
    # for the grains: the same patch for a phone, and he alone (his colours, his outline in the alpha), small: every grain takes one colour from it
    soft3 = soft[..., None]; wash = cv2.GaussianBlur(rgba[..., :3], (0, 0), W * .02)          # what the alpha hides costs no bytes
    small = crop(np.dstack([np.where(soft3 > .004, rgba[..., :3], wash), soft * 255]), cut); k = 780 / W / (phone[2] - phone[0])
    save(out / f"hero/{key}-empty-s.webp", steps(resize(small, round(small.shape[1] * k), round(small.shape[0] * k))), 74, 22 * 1024)
    data[key].update(lights=bright_spots(im, box), fill=round(him(out, key, full, fig, cut), 3))
    data[key]["phone"] = in_crop(data[key], phone)


def city(src, out, key, data):
    """the wide photo: scaled and encoded, nothing else; the place without him and he alone, cut out of it; his numbers as parts of it"""
    name = CITY[key]; im, empty, cut = read(src, name), read(src, name + "-empty"), read(src, name + "-cut", cv2.IMREAD_GRAYSCALE)
    if im is None:
        print("no picture", name); return
    H, W = im.shape[:2]; full = im.astype(np.float32)
    for w in WIDTHS:
        save(out / f"hero/{name}-{w}.webp", resize(full, w, round(w * H / W)), 90, HEAVY * w // 1920)
    box, grow, pad = him_box(cut), 9, 38
    soft = cv2.GaussianBlur(cv2.dilate(cut, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2)).astype(np.float32) / 255, (0, 0), 3)
    p = (max(0, box[0] - pad / W), max(0, box[1] - pad / H), min(1, box[2] + pad / W), min(1, box[3] + pad / H)); p = [round(v, 4) for v in p]
    save(out / f"hero/{name}-empty.webp", crop(np.dstack([empty.astype(np.float32), soft * 255]), p), 84, 110 * 1024)
    fill = him(out, name, full, cut, p, .47)
    data[key].update(city=name, w=W, h=H, widths=list(WIDTHS), tiny=tiny(full), him=box, patch=p, bare=True, rows=body_rows(cut), lights=bright_spots(im, box, cols=267, rows=150, left=.42), fill=round(fill, 3))


def him(out, key, full, fig, cut, k=1):
    """he alone for the grains (src/js/dust.js): every landed grain shows its own piece of the photo, so the picture is as sharp as he is on the screen. A few px around the
    outline are the photo itself, not a fill: his edge is the same with grains and without them. Returns how much of the box he fills.
    k: how large he is in this photo, the upright frame of 1920 px is 1"""
    W = full.shape[1] * k; a = fig.astype(np.float32)[..., None] / 255
    near = cv2.GaussianBlur(cv2.dilate(a[..., 0], np.ones((11, 11) if k == 1 else (7, 7))), (0, 0), 2)[..., None]
    flat = cv2.GaussianBlur(full * a, (0, 0), W * .02) / np.maximum(cv2.GaussianBlur(a, (0, 0), W * .02)[..., None], .01)
    one = crop(np.dstack([full * near + flat * (1 - near), a * 255]), cut); w = min(900, one.shape[1])
    if key not in CITY:
        save(out / f"hero/{key}-him.webp", steps(resize(one, w, round(w * one.shape[0] / one.shape[1]))), 88 if k < 1 else 84, 88 * 1024)
    if k == 1:
        save(out / f"hero/{key}-him-s.webp", steps(resize(one, 480, round(480 * one.shape[0] / one.shape[1]))), 80, 46 * 1024)
    return float((one[..., 3] > 127).mean())


def stands():
    """the numbers that stand in photos.html already"""
    return {ast.literal_eval(k): ast.literal_eval(v.rstrip(",")) for k, _, v in (line.strip().partition(": ") for line in (ROOT / "tools/templates/photos.html").read_text(encoding="utf-8").splitlines()) if k[:1] == "'"}


def band(src, out, key, data):
    im, b = read(src, key), BANDS[key]
    if im is None:
        print("no picture", key); return
    H, W = im.shape[:2]
    full = im.astype(np.float32)
    fw, fh = 1800, 1200
    pw = round(b["width"] * fw); part = resize(full, pw, round(pw * H / W))
    top = min(round(b["top"] * part.shape[0]), part.shape[0] - fh)
    frame = np.ones((fh, fw, 3), np.float32) * np.float32(DARK)
    x0 = round(b["x"] * fw)
    frame[:, x0:x0 + pw] = part[top:top + fh]
    x = np.arange(fw, dtype=np.float32) / fw
    a = smooth(b["melt"][0], b["melt"][1], x) if b["melt"][0] < b["melt"][1] else 1 - smooth(b["melt"][1], b["melt"][0], x)
    frame = np.float32(DARK) + (frame - np.float32(DARK)) * a[None, :, None]
    frame = save(out / f"photos/{key}-1800.webp", dither(frame, 21), 84)
    p = resize(crop(full, b["phone"]), 900, 1125)
    save(out / f"photos/{key}-900.webp", dither(p, 22), 82, 130 * 1024)
    data[key] = dict(w=fw, h=fh, tw=900, th=1125, tiny=tiny(frame), tiny_tall=tiny(p))


def band_wide(src, out, data):
    """the wide picture of the band: as large as it is, and once smaller"""
    im = read(src, "band-wide")
    if im is None:
        print("no picture band-wide"); return
    H, W = im.shape[:2]
    for w in (W, 1100):
        save(out / f"photos/band-paris-{w}.webp", resize(im.astype(np.float32), w, round(w * H / W)), 93, HEAVY)
    data["band"].update(wide=[W, 1100], ww=W, wh=H, tiny=tiny(im))


def me(src, out, box):
    im = read(src, "me")
    if im is None:
        print("no picture me"); return
    H, W = im.shape[:2]
    x, y, s = box[0] * W, box[1] * H, box[2] * W
    q = im[round(y):round(y + s), round(x):round(x + s)].astype(np.float32)
    for n in (96, 192):
        save(out / f"photos/me-{n}.webp", resize(q, n, n), 90, 20 * 1024)


HEAD = """{# written by tools/photos.py, do not edit: sizes and tiny placeholders of the photos.
   {% import "photos.html" as PH with context %}  then {{ PH.bg("band") }} = the photo behind a section: a landscape frame, on a screen up to 900 px a portrait one of its own #}
"""
MACRO = """{% macro bg(k, eager=false) %}<picture class="ph" style="--tiny: url({{ photo[k].tiny }}); --tiny-tall: url({{ photo[k].tiny_tall }})"><source media="(max-width: 900px)" srcset="{{ media('assets/photos/' ~ k ~ '-900.webp') }}" width="900" height="1125"><img src="{{ media('assets/photos/' ~ k ~ '-1800.webp') }}" width="1800" height="1200" alt="" decoding="async"{% if not eager %} loading="lazy"{% endif %}></picture>{% endmacro %}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", default=str(ROOT / "site/assets"))
    ap.add_argument("--me", default="0,0.185,1", help="square of the round picture: left, top, side as parts of the frame")
    ap.add_argument("--only", choices=("wide", "avif"), help="wide: only the wide pictures, everything else as it stands in photos.html; avif: only the lighter twins of the first screen")
    a = ap.parse_args()
    src, out, data = pathlib.Path(a.src), pathlib.Path(a.out), {}
    if a.only == "avif":
        twins(src, out); return 0
    if a.only:
        data = stands()
    else:
        for k in HERO:
            hero(src, out, k, data)
        for k in BANDS:
            band(src, out, k, data)
        me(src, out, [float(v) for v in a.me.split(",")])
    for k in CITY:
        city(src, out, k, data)
    band_wide(src, out, data)
    if out == ROOT / "site/assets":
        rows = ",\n".join(f"  {k!r}: {v!r}" for k, v in data.items())
        (ROOT / "tools/templates/photos.html").write_text(HEAD + "{% set photo = {\n" + rows + "\n} %}\n" + MACRO, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
