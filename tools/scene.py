#!/usr/bin/env python3
"""scene.py --src DIR [--out DIR] [--only NAME]: the layers of the two sections whose light answers the visitor (src/js/light.js, src/js/contact.js).

A phone (up to 600 px) shows the old 3:4 frames, everything wider one wide photo, 16:9, whole and unpainted: vienna = How I work, antwerp = Contact.
DIR holds, wide, 1920 x 1080: vienna.png, vienna-cut.png (his outline, white on black), vienna-empty.png (the same place without him), antwerp.png, antwerp-cut.png;
for the phone, 3:4: rules.png, rules-him.png (he alone, cut out), rules-empty.png, contact.png, contact-him.png.
How I work   *-back = the square in full light, *-low = the same with every light off, *-him = he alone, *-him-edge = the thin line of light round him when the lamp
             of the visitor burns behind him, *-rim and *-him-rim = the edge the moon draws, cloud
Contact      *-street, *-dusk = the street with its lamps low, *-lamp-1a .. 3c = the lamps as they are in the photo, cut out softly.
             All of them lie in the same frame; he is part of the street, the lamp of the visitor lights him too.
The wide photo is only scaled: in full light every pixel is his picture. Every light that is on is made of pixels of the photo itself.
Writes site/assets/photos/ (rules-, contact- for the phone, vienna-, antwerp-) and one line per photo in tools/templates/scene.html."""
import argparse, base64, pathlib, sys
import cv2
import numpy as np
from PIL import Image
from photos import DARK, ROOT, dither, him_box, resize, smooth, tiny

WIDTHS = (900, 1350)          # a phone, a dense phone
WIDE = (1280, 1920)           # the wide photo: a tablet, a computer; it is never drawn larger than it is
# windows with a light of their own behind them, parts of the frame
PANES = [(.243, .553, .309, .648), (.476, .624, .528, .702), (.735, .560, .815, .640), (.848, .600, 1, .760), (.935, .525, .955, .550)]
# the lamps of the street in pixels of a 960x1280 frame, every part from near to far
LAMPS = {"1a": [(540, 565, 632, 606)], "1b": [(500, 594, 640, 634)], "1c": [(470, 628, 640, 694)],
         "2a": [(232, 440, 312, 520), (4, 300, 132, 612)], "2b": [(140, 384, 236, 525), (236, 320, 340, 580)], "2c": [(340, 360, 476, 760)],
         "3a": [(800, 540, 960, 770)], "3b": [(560, 632, 700, 735)], "3c": [(488, 404, 542, 580)]}

# the same places in the wide photos, in pixels of 1920x1080
VIENNA_PANES = [(1282, 612, 1328, 712), (1478, 690, 1520, 770), (1796, 784, 1916, 832), (1858, 734, 1908, 784)]
VIENNA_DOOR = (1360, 640, 1470, 800)          # behind his jeans, brighter than the wall
ANTWERP_LAMPS = {"1a": [(528, 500, 690, 536)], "1b": [(526, 534, 672, 553)], "1c": [(504, 546, 600, 580)],
                 "2a": [(222, 372, 312, 452), (0, 250, 136, 535)], "2b": [(138, 327, 230, 454), (228, 268, 325, 503)], "2c": [(323, 303, 455, 666)],
                 "3a": [(742, 485, 806, 612), (610, 565, 742, 640)], "3b": [(495, 580, 608, 645)], "3c": [(522, 335, 582, 506)]}
LANTERN = (270, 480, 25)             # the street lamp: its middle and the reach of its halo
BARE = ("1a", "1b", "1c", "3c")      # against the sky only the yellow and the red is taken: everything else there is evening


def rgb(x):
    return cv2.cvtColor(np.clip(np.round(x), 0, 255).astype(np.uint8), cv2.COLOR_BGRA2RGBA if x.shape[2] == 4 else cv2.COLOR_BGR2RGB)


def write(out, name, x, q, avif=0):
    f = out / f"photos/{name}.webp"
    Image.fromarray(rgb(x)).save(f, quality=q, method=4)
    note = f"{name:20} {x.shape[1]}x{x.shape[0]} webp {f.stat().st_size // 1024:4} KB"
    if avif:
        f = f.with_suffix(".avif"); Image.fromarray(rgb(x)).save(f, quality=avif, speed=4)
        note += f", avif {f.stat().st_size // 1024:4} KB"
    print(note, flush=True)


def boxes(W, H, list_, soft):
    m = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in list_:
        m[round(y0 * H):round(y1 * H), round(x0 * W):round(x1 * W)] = 1
    return cv2.GaussianBlur(m, (0, 0), soft * W)


def grade(im, ground=0, purple=1):
    """the colours of the site: a shadow is neutral and as deep as the page, the stones under his feet lose their brown (`ground` = the row where they begin), a bright place keeps its drawing"""
    x = im / 255; y = x @ np.float32((.114, .587, .299)); H = im.shape[0]
    rows = np.arange(H, dtype=np.float32)[:, None] / H
    keep = .22 + .70 * smooth(.04, .42, y)
    if ground:
        keep = keep * (1 - .5 * smooth(ground - .03, ground + .03, rows))
    if purple < 1:
        b, g, r = cv2.split(x); keep = keep * (1 - (1 - purple) * np.clip((np.minimum(b, r) - g) * 6, 0, 1))
    x = y[..., None] + (x - y[..., None]) * keep[..., None]
    x = x * (np.clip((y - .035) / np.maximum(y, .001), 0, 1) ** .8)[..., None]            # the black of a phone photo is a grey
    top = x.max(2, keepdims=True)
    x = x * np.where(top > .72, (.72 + .22 * np.tanh((top - .72) / .30)) / np.maximum(top, .001), 1)
    return np.maximum(x * 255, np.float32(DARK) * .9)


def lights_off(im, panes=PANES, row=lambda y: y):
    """the square before anything is lit: dark stone, a little light from the ground up, and the windows with a light behind them"""
    H, W = im.shape[:2]
    y = np.arange(H, dtype=np.float32)[:, None] / H
    level = np.repeat(.12 + .09 * smooth(row(.25), row(.74), y) - .05 * smooth(row(.80), 1, y), W, 1)
    lit = boxes(W, H, panes, .004) * smooth(.42, .72, im.max(2) / 255) * .5
    lit = np.maximum(lit, cv2.GaussianBlur(lit, (0, 0), .004 * W) * .9)
    level = level * (1 - .55 * smooth(150, 245, im.max(2)))              # the lamp is out: its glass is no brighter than the wall
    k = np.maximum(level, lit)[..., None]
    cold = 1 - np.clip(lit * 2, 0, 1)[..., None]
    night = (im * .45 + im.mean(2, keepdims=True) * .55) * np.float32((1.18, 1.0, .88))
    return np.maximum(im * k * (1 - cold) + night * k * cold, np.float32(DARK) * .9)


def outline(him, u=0):
    """his outline: no jags, half a hair inside, and at the edge the colour of his clothes, not of the wall he was cut from"""
    H, W = him.shape[:2]; u = u or W / 960
    a = him[..., 3].astype(np.float32) / 255
    a = smooth(.42, .88, cv2.GaussianBlur(a, (0, 0), 1.7 * u))
    a = cv2.GaussianBlur(a, (0, 0), .45 * u)
    core = cv2.erode((a > .97).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(1.6 * u) + 1,) * 2)).astype(np.float32)
    near = him[..., :3].astype(np.float32); s = 2.2 * u
    fill = cv2.GaussianBlur(near * core[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(core, (0, 0), s), .004)[..., None]
    k = np.clip(cv2.GaussianBlur(core, (0, 0), 1.0 * u) * 1.25, 0, 1)[..., None]
    fill = np.where(cv2.GaussianBlur(core, (0, 0), s)[..., None] > .02, np.minimum(fill, near * 1.25 + 8), near)
    return np.dstack([near * k + fill * (1 - k), a * 255])


def scaled(solid, w, h):
    """scaled with its transparency, or the edge takes the colour of the ground"""
    pre = resize(np.dstack([solid[..., :3] * solid[..., 3:] / 255, solid[..., 3]]).astype(np.float32), w, h); al = np.clip(pre[..., 3:], 0, 255)
    return np.dstack([np.clip(pre[..., :3] * 255 / np.maximum(al, 1), 0, 255), al])


def shift(x, dx, dy):
    return cv2.warpAffine(x, np.float32([[1, 0, dx], [0, 1, dy]]), (x.shape[1], x.shape[0]), borderMode=cv2.BORDER_REPLICATE)


MOONLIGHT = (255, 226, 206)


def tower_rim(im, u=0, row=lambda y: y):
    """the edge the moon draws on the towers: stone with the open sky on its right"""
    H, W = im.shape[:2]; u = u or W / 960; v = cv2.GaussianBlur(im.max(2), (0, 0), 1.2 * u)
    dark = ((v < 46) & (np.arange(H)[:, None] < row(.56) * H)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)))
    sky = np.isin(lab, [i for i in range(1, n) if st[i, 4] > .004 * W * H and st[i, 1] < 3 * u]).astype(np.float32)
    stone = 1 - cv2.GaussianBlur(sky, (0, 0), .7 * u)
    near = cv2.GaussianBlur(shift(sky, -3.2 * u, 1.2 * u), (0, 0), 1.1 * u); wide = cv2.GaussianBlur(shift(sky, -11 * u, 4 * u), (0, 0), 5 * u)
    grain = .35 + .65 * smooth(60, 190, im.max(2))
    low = 1 - smooth(row(.44), row(.56), np.arange(H, dtype=np.float32)[:, None] / H)
    al = np.clip(near * .62 + wide * .30, 0, .8) * stone * grain * low
    return np.dstack([np.broadcast_to(np.float32(MOONLIGHT), im.shape), al * 255])


def him_rim(him):
    a = him[..., 3] / 255; H, W = a.shape; u = H / 1214
    edge = a * (1 - shift(a, -5 * u, 3 * u)) * .55 + a * (1 - cv2.GaussianBlur(shift(a, -13 * u, 9 * u), (0, 0), 6 * u)) * .30
    right = smooth(.42, .6, np.arange(W, dtype=np.float32)[None] / W)
    rows = np.arange(H, dtype=np.float32)[:, None] / H
    al = np.clip(cv2.GaussianBlur(edge, (0, 0), .8 * u), 0, .8) * a * right * (1 - smooth(.13, .36, rows))            # the cap and the shoulder: down the arm it would read as a cut
    return np.dstack([np.broadcast_to(np.float32(MOONLIGHT), him.shape[:2] + (3,)), al * 255])


DOOR = (.38, .615, .47, .72)         # painted behind his jeans, brighter than anything round it: its light would tell of a door nobody sees


def him_edge(him, behind):
    """he stands before the lamp of the visitor: only a thin line of his outline takes the light of the wall behind it, as strong as the wall is bright there"""
    a = him[..., 3] / 255; H, W = a.shape; u = H / 1214
    line = a * np.clip((1 - cv2.GaussianBlur(a, (0, 0), 2.2 * u)) * 1.7, 0, 1) + a * (1 - cv2.GaussianBlur(a, (0, 0), 9 * u)) * .22
    y = behind.max(2, keepdims=True); tone = np.clip(behind / np.maximum(y, 1) * 236, 0, 255)
    rows = np.arange(H, dtype=np.float32)[:, None] / H
    al = np.clip(line, 0, .85) * smooth(18, 120, y[..., 0]) * (1 - .75 * smooth(.62, .9, rows))
    return np.dstack([tone * .8 + tone.mean(2, keepdims=True) * .2, al * 255])


def cloud(out):
    """a thin cloud that lies before the moon and moves off it: layered noise, longer than it is high"""
    rng = np.random.default_rng(7); w, h = 640, 256; x = np.zeros((h, w), np.float32)
    for i, n in enumerate((3, 6, 12, 24, 48)):
        x += cv2.resize(rng.normal(0, 1, (n, n * 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * .55 ** i
    x = (x - x.min()) / (x.max() - x.min())
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); fade = 1 - smooth(.3, 1, np.hypot(X, Y))
    al = (.35 + .65 * smooth(.25, .7, x)) * fade
    write(out, "cloud", np.dstack([np.broadcast_to(np.float32((30, 25, 22)), (h, w, 3)) + (x * 26)[..., None], al * 255]).astype(np.float32), 70)


def ebb(W):
    """on a phone the evening ebbs away before the right edge of the street"""
    return 1 - .80 * smooth(.72, 1, np.arange(W, dtype=np.float32)[None, :, None] / W)


def rules(src, out):
    raw = cv2.imread(str(src / "rules.png")).astype(np.float32); him = cv2.imread(str(src / "rules-him.png"), cv2.IMREAD_UNCHANGED)
    H, W = raw.shape[:2]; a = him[..., 3]
    empty = cv2.imread(str(src / "rules-empty.png"))
    if empty is None:
        el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
        body = (a > 8).astype(np.uint8); ring = cv2.dilate(body, el(3)) - cv2.erode(body, el(round(W * .02)))
        empty = cv2.inpaint(raw.astype(np.uint8), ring, 7, cv2.INPAINT_TELEA)
    empty = grade(empty.astype(np.float32), .755); low = lights_off(empty)
    ys, xs = np.where(a > 4); p = 6
    x0, y0, x1, y1 = max(0, xs.min() - p), max(0, ys.min() - p), min(W, xs.max() + p), min(H, ys.max() + p)
    solid = outline(him)[y0:y1, x0:x1]
    hide = np.ones((H, W, 1), np.float32); hide[round(DOOR[1] * H):round(DOOR[3] * H), round(DOOR[0] * W):round(DOOR[2] * W)] = 0
    wall = cv2.GaussianBlur(empty * hide, (0, 0), .016 * W) / np.maximum(cv2.GaussianBlur(hide, (0, 0), .016 * W), .01)[..., None]
    edge, rim = him_edge(solid, wall[y0:y1, x0:x1]), him_rim(solid)
    fine = lambda x, w: x + (x - cv2.GaussianBlur(x, (0, 0), 1.1 * w / 1350)) * .22          # what the scaling and the packing take from the edges
    for w in WIDTHS:
        h = round(w * H / W); s = w / W; bw, bh = round((x1 - x0) * s), round((y1 - y0) * s)
        write(out, f"rules-back-{w}", fine(resize(empty, w, h), w), 80, 58)
        write(out, f"rules-low-{w}", dither(resize(low, w, h), 5, .8), 80, 58)
        write(out, f"rules-him-{w}", scaled(solid, bw, bh), 86)
    write(out, "rules-him-edge", scaled(edge, round((x1 - x0) * WIDTHS[1] / W), round((y1 - y0) * WIDTHS[1] / W)), 74)
    write(out, "rules-rim", scaled(tower_rim(empty), 900, round(900 * H / W))[:round(.58 * 900 * H / W)], 70)
    write(out, "rules-him-rim", scaled(rim, round((x1 - x0) * 900 / W), round((y1 - y0) * 900 / W)), 70)
    cloud(out)
    b = him_box(a)
    pc = lambda v, whole: round(100 * float(v) / whole, 3)
    return dict(w=[WIDTHS[0], round(WIDTHS[0] * H / W), WIDTHS[1], round(WIDTHS[1] * H / W)], box=[pc(x0, W), pc(y0, H), pc(x1 - x0, W), pc(y1 - y0, H)], feet=[round(100 * b[4], 2), round(100 * b[3], 2)], tiny=tiny(low))


def vienna(src, out):
    """How I work from 601 px on: the layers of rules() cut from the wide photo, which stays as it is"""
    raw, empty = [cv2.imread(str(src / f"vienna{n}.png")).astype(np.float32) for n in ("", "-empty")]; a = cv2.imread(str(src / "vienna-cut.png"), 0)
    H, W = raw.shape[:2]; u = .888; row = lambda y: 1.0527 * y - .003                         # u and row: the size and the rows of the old frame in the new photo
    low = lights_off(empty, [(x0 / W, y0 / H, x1 / W, y1 / H) for x0, y0, x1, y1 in VIENNA_PANES], row)
    ys, xs = np.where(a > 4); p = 6; x0, y0, x1, y1 = xs.min() - p, ys.min() - p, xs.max() + p, ys.max() + p
    solid = outline(np.dstack([raw, a]), u)[y0:y1, x0:x1]
    hide = np.ones((H, W, 1), np.float32); hide[VIENNA_DOOR[1]:VIENNA_DOOR[3], VIENNA_DOOR[0]:VIENNA_DOOR[2]] = 0
    wall = cv2.GaussianBlur(empty * hide, (0, 0), 15) / np.maximum(cv2.GaussianBlur(hide, (0, 0), 15), .01)[..., None]
    for w in WIDE:
        s = w / W; h = round(H * s); bw, bh = round((x1 - x0) * s), round((y1 - y0) * s)
        write(out, f"vienna-back-{w}", resize(empty, w, h), 88, 72)
        write(out, f"vienna-low-{w}", dither(resize(low, w, h), 5, .8), 80, 58)
        write(out, f"vienna-him-{w}", scaled(solid, bw, bh), 90)
    write(out, "vienna-him-edge", him_edge(solid, wall[y0:y1, x0:x1]), 74)
    rim = tower_rim(empty, u, row); rim[..., 3] *= smooth(.5, .66, np.arange(W, dtype=np.float32)[None] / W)            # the moon stands on the far right
    write(out, "vienna-rim", rim[:round(.62 * H)], 70)
    write(out, "vienna-him-rim", him_rim(solid), 70)
    b = him_box(a); pc = lambda v, whole: round(100 * float(v) / whole, 3)
    return dict(w=WIDE, box=[pc(x0, W), pc(y0, H), pc(x1 - x0, W), pc(y1 - y0, H)], feet=[round(100 * b[4], 2), round(100 * b[3], 2)], tiny=tiny(low))


def lantern(x, u, at=LANTERN, wall=(380, 450, 10, 180), cast=(225, 510)):
    """the street lamp on the left while it is out: what it threw on the houses loses its yellow and its brightness, the wall its halo had eaten is taken
    from the storey above (a blur there was a smudge), and on it hangs the lamp itself, dark"""
    H, W = x.shape[:2]; cx, cy, r = [v * u for v in at]
    Y, X = np.mgrid[:H, :W].astype(np.float32); d = np.hypot(X - cx, Y - cy)
    grey = lambda p: p.mean(2, keepdims=True) + 1
    wall = x[round(wall[0] * u):round(wall[1] * u), round(wall[2] * u):round(wall[3] * u)]; tint = np.median(wall / grey(wall), (0, 1))
    b, g = x[..., 0], x[..., 1]
    yellow = np.clip((g * float(tint[0] / tint[1]) - b) / grey(x)[..., 0] * 1.6, 0, 1) * (1 - smooth(120 * u, 190 * u, np.hypot(X - cast[0] * u, Y - cast[1] * u)))
    yellow = cv2.GaussianBlur(yellow, (0, 0), 2 * u)[..., None]
    x = x * (1 - yellow) + grey(x) * tint * (1 - .16 * yellow) * yellow
    far = round(3.6 * r); lum = x.mean(2); ring = np.round(d).astype(int)
    prof = np.array([np.percentile(lum[ring == max(i, 1)], 70) for i in range(far + 8)], np.float32)
    prof = np.convolve(np.pad(prof, 3, mode="edge"), np.ones(7) / 7, mode="valid")
    gain = np.interp(d, np.arange(len(prof)), np.minimum(1, prof[far] / np.maximum(prof, 1))).astype(np.float32)[..., None]
    halo = (1 - smooth(far * .55, far, d))[..., None]
    x = x * (1 - halo) + grey(x) * tint * halo
    x = np.clip(x * (1 - halo + halo * gain), 0, 255)
    # the patch: the shift whose edges fit the ring around the hole best, then joined to the light of its new place
    lum = x.mean(2); edges = cv2.Sobel(lum, cv2.CV_32F, 1, 0), cv2.Sobel(lum, cv2.CV_32F, 0, 1)
    e = np.hypot(X - cx, (Y - cy) / 1.1); ys, xs = np.where((e > 1.75 * r) & (e < 2.9 * r))
    _, dx, dy = min((sum(float(np.abs(g[ys + j, xs + i] - g[ys, xs]).mean()) for g in edges), i, j)
                    for j in range(round(-5.3 * r), round(-2.7 * r)) for i in range(round(-1.05 * r), round(1.05 * r)))
    hole = (e < 1.75 * r).astype(np.uint8) * 255
    hy, hx = np.where(hole); mid = (int(hx.min() + hx.max() + 1) // 2, int(hy.min() + hy.max() + 1) // 2)
    x = cv2.seamlessClone(shift(x, -dx, -dy).astype(np.uint8), x.astype(np.uint8), hole, mid, cv2.NORMAL_CLONE)
    # the lamp, drawn four times as large and scaled down: its arm from the pole, a dark hood, a dull glass
    k = 4; big = cv2.resize(x, (W * k, H * k), interpolation=cv2.INTER_CUBIC)
    at_ = lambda i, j: (round((cx + i * r) * k), round((cy + j * r) * k))
    cv2.polylines(big, [np.int32([at_(-1.5, .28), at_(-1.05, .02), at_(-.55, -.11), at_(-.1, -.12)])], False, (44, 38, 40), round(.09 * r * k), cv2.LINE_AA)
    cv2.ellipse(big, at_(0, .09), (round(.27 * r * k), round(.17 * r * k)), 0, 0, 360, (112, 106, 108), -1, cv2.LINE_AA)
    cv2.ellipse(big, at_(0, .03), (round(.4 * r * k), round(.21 * r * k)), 0, 180, 360, (48, 42, 44), -1, cv2.LINE_AA)
    return cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)


def split(im, him, u, list_):
    """the lamps of the street one by one as soft masks, and where any of them burns"""
    H, W = im.shape[:2]; v, (b, g, r) = im.max(2), cv2.split(im)
    sky = ((b - g > 34) & (v > 135) & (np.arange(H)[:, None] < 560 * u)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sky); sky = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    sky = cv2.GaussianBlur(cv2.morphologyEx(sky, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), (0, 0), 1.5 * u)
    hot = np.clip((np.maximum(r, g * 1.05) - b * .95 - 12) / 60, 0, 1) * smooth(95, 170, v)      # yellow and red light, not the pale walls and not the sky
    lamps, every = {}, np.zeros((H, W), np.float32)
    for key, places in list_.items():
        where = boxes(W, H, [(x0 / W, y0 / H, x1 / W, y1 / H) for x0, y0, x1, y1 in places], .004 * 960 * u / W)
        lamp = where * (hot if key in BARE else np.maximum(hot, smooth(150, 225, v) * .9))
        glow = np.clip(cv2.GaussianBlur(lamp, (0, 0), 7 * u) * .9 + cv2.GaussianBlur(lamp, (0, 0), 24 * u) * .8, 0, 1)
        lamps[key] = np.clip(np.maximum(lamp, glow), 0, 1) * (1 - him) * (1 - sky)
        every = np.maximum(every, where * hot * (1 - him))
    return lamps, every


def evening(x):
    return (x * .66 + x.mean(2, keepdims=True) * .34) * np.float32((.64, .57, .56))


def out_of_light(im, every, u):
    """the street while its lamps are out: a lamp is no brighter than what is around it"""
    dusk = evening(im)
    glass = cv2.GaussianBlur(cv2.dilate(every, np.ones((3, 3), np.uint8)), (0, 0), 1.6 * u)[..., None]
    dusk = dusk * (1 - .6 * glass) + dusk.mean(2, keepdims=True) * np.float32((1.1, .98, 1)) * .6 * glass
    return dusk * (1 - glass * (1 - np.minimum(1, 80 / np.maximum(dusk.max(2, keepdims=True), 1))))


def pieces(out, name, lamps, pic):
    """every lamp only as its own piece of the frame: nine whole frames are too much for the memory of a phone. Returns their places in percent"""
    h, w = pic.shape[:2]; place = {}
    for key, m in lamps.items():
        al = resize(m * 255, w, h)[..., None]; al = np.where(al < 5, 0, np.clip(al, 0, 255))
        ys, xs = np.where(al[..., 0] > 0); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        write(out, f"{name}-lamp-{key}", np.dstack([np.where(al > 0, pic, 0), al])[y0:y1, x0:x1], 80)
        place[key] = [round(100 * float(v), 3) for v in (x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h)]
    return place


def burning_low(dusk, im, tall, wide, tower=.5, hung=.68):
    """the lit tower (its box: `tall`) and the ornaments over the street (`wide`) never go out, they burn low: their own colours, only darker. Taken out they were a green blur and dark smudges in the evening (two juries, 29.12.2026)"""
    H, W = im.shape[:2]; more = lambda q, x, y: (q[0] - x, q[1] - y, q[2] + x, q[3] + y); b, g, r = cv2.split(im)
    calm = boxes(W, H, [more((*tall[:3], tall[3] - .007), .012, .007), more(wide, .003, .002)], .004)[..., None]; x = dusk * (1 - calm) + evening(im) * calm      # no lamp was taken out of the sky and the walls around them
    # the tower is what is gold in its box, with the dark windows between: the sky is violet, near the houses white, never yellow
    m = smooth(-4, 14, cv2.GaussianBlur((r + g) / 2 - b, (0, 0), .6)); m = (cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) * boxes(W, H, [tall], .0008))[..., None]
    x = x * (1 - m) + (im * .82 + im.mean(2, keepdims=True) * .18) * tower * m
    own = np.clip(np.maximum((r - b - 40) / 40, (np.minimum(r, g) - b - 20) / 40), 0, 1) * smooth(95, 150, r) * boxes(W, H, [wide], .001) * (1 - m[..., 0])
    own = cv2.GaussianBlur(cv2.dilate(own.astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), .8)[..., None]
    return x * (1 - own) + im * hung * own


def antwerp(src, out):
    """Contact from 601 px on: the lamps and the evening out of the wide photo, which stays as it is"""
    im = cv2.imread(str(src / "antwerp.png")).astype(np.float32); a = cv2.imread(str(src / "antwerp-cut.png"), 0); u = .9105
    lamps, every = split(im, cv2.dilate(a, np.ones((5, 5), np.uint8)).astype(np.float32) / 255, u, ANTWERP_LAMPS)
    dusk = lantern(out_of_light(im, every, u), u, (267.5 / u, 412.5 / u, 25), (320 / u, 385 / u, 20 / u, 172 / u), (225 / u, 440 / u)); H, W = a.shape
    dusk = burning_low(dusk, im, (.272, .301, .305, .470), (.255, .458, .365, .567))
    for w in WIDE:
        write(out, f"antwerp-street-{w}", resize(im, w, round(w * H / W)), 85, 72)
        write(out, f"antwerp-dusk-{w}", dither(resize(dusk, w, round(w * H / W)), 21, .8), 80, 58)
    place = pieces(out, "antwerp", lamps, im); place["tiny"] = tiny(dusk)
    return place


def contact(src, out):
    raw = cv2.imread(str(src / "contact.png")).astype(np.float32); H, W = raw.shape[:2]; u = W / 960
    cut = cv2.imread(str(src / "contact-him.png"), cv2.IMREAD_UNCHANGED)
    him = cv2.dilate(cut[..., 3], np.ones((5, 5), np.uint8)).astype(np.float32) / 255
    skin = cv2.GaussianBlur(him, (0, 0), 2 * u)[..., None]
    im = (grade(raw, 0, .80) * (1 - skin) + raw * skin) * ebb(W)         # his skin and his clothes keep their colours
    lamps, every = split(im, him, u, {k: [[v * u for v in b] for b in l] for k, l in LAMPS.items()})
    dusk = burning_low(lantern(out_of_light(im, every, u), u), im, (.505, .310, .565, .446), (.475, .437, .660, .528))
    sharp = lambda x, w: (lambda y: y + (y - cv2.GaussianBlur(y, (0, 0), 1.6 * w / 1350)) * .15)(resize(x, w, round(w * H / W)))
    w = WIDTHS[0]; write(out, f"contact-street-{w}", sharp(im, w), 80, 58); write(out, f"contact-dusk-{w}", dither(sharp(dusk, w), 21, .8), 80, 58)
    w = WIDTHS[1]; place = pieces(out, "contact", lamps, sharp(im, w));
    place["tiny"] = tiny(dusk)
    phone = lambda x: resize(x[round(.0625 * H):], 900, 1125)
    light = np.zeros((1125, 900, 3), np.float32)
    for m in lamps.values():
        light = np.maximum(light, phone(im) * phone(m)[..., None])
    # what the lamps leave on wet ground in front of them: their mirror image, long and soft, in the colour of the lamp and without the white of it
    light[:, 740:] *= .6                                                  # the shop window is wide and near, it would drown the lamps
    wet = resize((light - light.min(2, keepdims=True) * .78)[:760][::-1], 60, 90)
    wet = cv2.GaussianBlur(np.vstack([wet, np.zeros((30, 60, 3), np.float32)]), (0, 0), sigmaX=1.5, sigmaY=14, borderType=cv2.BORDER_CONSTANT)
    high = wet.max(2, keepdims=True); wet = wet / np.maximum(high, .01) * (high / high.max()) ** .55 * 235
    ok, buf = cv2.imencode(".webp", wet.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
    place["streaks"] = "data:image/webp;base64," + base64.b64encode(buf.tobytes()).decode()
    return place


HEAD = """{# written by tools/scene.py, do not edit: sizes of the layers, the place of the figure and of every lamp in them, in percent of the frame #}
"""


def keep(out, name, data):
    """one line per photo in scene.html, the other line stays as it is"""
    if out != ROOT / "site/assets":
        return
    f = ROOT / "tools/templates/scene.html"; head = "{% set " + name + " = "
    old = [l for l in f.read_text(encoding="utf-8").splitlines() if l.startswith("{% set") and not l.startswith(head)] if f.is_file() else []
    f.write_text(HEAD + "\n".join(sorted(old + [head + repr(data) + " %}"])) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", default=str(ROOT / "site/assets"))
    ap.add_argument("--only", choices=("rules", "contact", "vienna", "antwerp"))
    a = ap.parse_args()
    src, out = pathlib.Path(a.src), pathlib.Path(a.out)
    (out / "photos").mkdir(parents=True, exist_ok=True)
    for f, name in ((rules, "scene"), (vienna, "vienna"), (contact, "lamps"), (antwerp, "antwerp")):
        if a.only in (None, f.__name__):
            keep(out, name, f(src, out))
    return 0


if __name__ == "__main__":
    cv2.setNumThreads(2)
    sys.exit(main())
