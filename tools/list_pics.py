#!/usr/bin/env python3
"""list_pics.py [slug ...] [--large] [--material DIR] [--sheet DIR]: the pictures of the project list, photographed from tools/templates/list_pics.html.

Writes site/assets/list/<slug>-1280.webp and -640.webp (English) and <slug>-cs-1280.webp, -640.webp where the picture has words of its own.
The photograph is the last frame of the drawing, its letters smoothed in grey as in the moving one: else the letters jump by half a pixel when the drawing gives way to it.
For the small cards on a phone also <slug>-m.webp (and -cs-m.webp), 576 x 360: the close-up named in `close` of list_pics.html, the drawing with a window of it (and, where the words are too wide, its closeup()).
One ground for both themes: it is deep enough for the dark page and full enough for the light one.
Without a slug it makes all of them. grain.webp (the fine grain of every ground) is made when it is missing.
--large         only <slug>-1920.webp (and -cs-1920.webp where there is a Czech one): the same drawing photographed at one and a half times the size, for the large pictures of a project page on a sharp screen
--material DIR  makes the real screens (m-*.webp) again from the originals in DIR: igw-overview, igw-events, vid-board, vid-player, etf-page (png)
--sheet DIR     writes all-dark.jpg and all-light.jpg, every picture on the two page colours"""
import argparse, io, json, os, pathlib, sys
import numpy as np
from jinja2 import Environment, FileSystemLoader, StrictUndefined
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "site/assets/list"
LIMIT = {1920: 230 * 1024, 1280: 130 * 1024, 640: 45 * 1024, "m": 30 * 1024}
MATERIAL = {"igw-overview": (780, 1360), "igw-events": (780, 1360), "vid-board": (1220, 762), "vid-player": (1220, 762), "etf-page": (1280, 2077)}


def grain():
    """a tile of 256 px: fine noise and a few single grains, half of them light, half dark. Steps of 4 in the alpha and no loss: 26 KB (a tile of 400 px with loss was 134 KB, every phone fetched it before the photo of the first screen was there)"""
    r = np.random.default_rng(11); n = 256
    a = r.normal(0, 8.3, (n, n)); hit = r.random((n, n)); a[hit > .9965] += 57; a[hit < .0018] -= 42
    px = np.zeros((n, n, 4), np.uint8); px[..., 3] = np.clip(np.round(np.abs(a) / 4) * 4, 0, 88); px[..., :3] = np.where((a > 0) & (px[..., 3] > 0), 255, 0)[..., None]
    Image.fromarray(px, "RGBA").save(OUT / "grain.webp", lossless=True, quality=100, method=6)


def material(src):
    for name, size in MATERIAL.items():
        f = pathlib.Path(src) / f"{name}.png"
        if not f.is_file(): print("no", f); continue
        im = Image.open(f).convert("RGB"); im = im.crop((0, 0, im.width, min(im.height, round(im.width * size[1] / size[0]))))
        im.resize((size[0], round(size[0] * im.height / im.width)), Image.LANCZOS).save(OUT / f"m-{name}.webp", quality=82, method=6)
        print(f"m-{name}.webp", (OUT / f"m-{name}.webp").stat().st_size)


def save(im, path, limit):
    for q in range(86, 48, -4):
        b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6)
        if b.tell() <= limit: break
    path.write_bytes(b.getvalue()); return b.tell()


def sheet(slugs, folder, name="all", end="640"):
    """five in a row, 1000 px wide, on the colour of the page"""
    w, h, gap = 188, 118, 10
    for theme, bg, ink in (("dark", "#060709", "#b3b9c2"), ("light", "#eef0f2", "#3b4148")):
        rows = -(-len(slugs) // 5); s = Image.new("RGB", (1000, 10 + rows * (h + 26)), bg); d = ImageDraw.Draw(s)
        for i, slug in enumerate(slugs):
            x, y = 10 + i % 5 * (w + gap), 10 + i // 5 * (h + 26)
            s.paste(Image.open(OUT / f"{slug}-{end}.webp").convert("RGB").resize((w, h), Image.LANCZOS), (x, y)); d.text((x, y + h + 4), slug[:30], fill=ink)
        s.save(pathlib.Path(folder) / f"{name}-{theme}.jpg", quality=90)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("slugs", nargs="*"); ap.add_argument("--large", action="store_true"); ap.add_argument("--material"); ap.add_argument("--sheet"); o = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if not (OUT / "grain.webp").exists(): grain()
    if o.material: material(o.material)
    projects = sorted((json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "content/projects").glob("*.json")), key=lambda p: p["order"])
    names = [p["slug"] for p in projects]; big = 0
    env = Environment(loader=FileSystemLoader(str(ROOT / "tools/templates")), undefined=StrictUndefined, autoescape=True, trim_blocks=True, lstrip_blocks=True)
    env.globals["media"] = lambda src: (ROOT / "site" / src).resolve(strict=True).as_uri()
    font = (ROOT / "src/css/base.css").read_text(encoding="utf-8").split("/* local stand-in")[0].split("*/", 1)[1].replace("/fonts/", (ROOT / "site/fonts").as_uri() + "/")
    close = env.get_template("list_pics.html").make_module({"lang": "en"}).close
    page_t = env.from_string('{% import "list_pics.html" as Q with context %}<!doctype html><html lang="{{ lang }}"><style>{{ font | safe }}body{margin:0;background:#000}{{ Q.style() }}{{ Q.own_moves() }}</style>{{ Q.scene(slug) }}')
    if not o.sheet or o.slugs:
        with sync_playwright() as pw:
            b = pw.chromium.launch(args=["--use-gl=swiftshader", "--disable-lcd-text"]); pg = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.5 if o.large else 1)
            tmp = OUT / f".scene-{os.getpid()}.html"
            for slug in o.slugs or names:
                shots = {}
                z = close.get(slug); near = {}
                for lang in ("en", "cs"):
                    tmp.write_text(page_t.render(lang=lang, slug=slug, font=font), encoding="utf-8"); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.decode())))")
                    pg.evaluate("document.querySelector('.pc').classList.add('play'); document.getAnimations().forEach(a => a.effect.getComputedTiming().endTime < Infinity ? a.finish() : a.cancel())")      # its last frame
                    wide = pg.evaluate("[...document.querySelectorAll('.pc p')].filter(p => p.scrollWidth > p.clientWidth + 2 && p.clientWidth).map(p => p.textContent)")
                    if wide: print("  too wide", slug, lang, wide)
                    shots[lang] = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
                    if z and not o.large:                   # its close-up: the same drawing, the same last frame, a window of it
                        x, y, w = z["win"]; own_vars = {"--zf": "none", "--zc": "contents"} if z.get("own") else {}
                        if z.get("hide"): own_vars["--zh"] = "none"
                        if z.get("scale"): own_vars["--zs"] = str(z["scale"])
                        pg.evaluate("""([v, t]) => { const pc = document.querySelector('.pc'); pc.classList.remove('play'); for (const k in v) document.body.style.setProperty(k, v[k]); pc.style.transform = t; pc.getBoundingClientRect(); pc.classList.add('play');
                            document.getAnimations().forEach(a => a.effect.getComputedTiming().endTime < Infinity ? a.finish() : a.cancel()); }""", [own_vars, f"scale({576 / w}) translate({-x}px,{-y}px)"])
                        near[lang] = Image.open(io.BytesIO(pg.screenshot(clip={"x": 0, "y": 0, "width": 576, "height": 360}))).convert("RGB")
                if o.large:
                    for lang, im in shots.items():
                        if lang == "cs" and not (OUT / f"{slug}-cs-1280.webp").is_file(): continue
                        n = save(im, OUT / f"{slug}{'-cs' if lang == 'cs' else ''}-1920.webp", LIMIT[1920]); big += n > LIMIT[1920]; print(slug, lang, im.width, n, flush=True)
                    continue
                own = np.abs(np.asarray(shots["en"], np.int16) - np.asarray(shots["cs"], np.int16)).max() > 8
                for lang, im in shots.items():
                    if lang == "cs" and not own: continue
                    for w in (1280, 640):
                        n = save(im if w == 1280 else im.resize((640, 400), Image.LANCZOS), OUT / f"{slug}{'-cs' if lang == 'cs' else ''}-{w}.webp", LIMIT[w]); big += n > LIMIT[w]
                        if w == 1280: print(slug, lang, n)
                if near:
                    (OUT / f"{slug}-cs-m.webp").unlink(missing_ok=True)
                    differ = np.abs(np.asarray(near["en"], np.int16) - np.asarray(near["cs"], np.int16)).max() > 8
                    for lang, im in near.items():
                        if lang == "cs" and not differ: continue
                        n = save(im, OUT / f"{slug}{'-cs' if lang == 'cs' else ''}-m.webp", LIMIT["m"]); big += n > LIMIT["m"]; print(slug, lang, "close-up", n)
            tmp.unlink(missing_ok=True); b.close()
    if o.sheet: sheet(names, o.sheet); sheet([n for n in names if n in close], o.sheet, "close", "m")
    print("PICS OK" if not big else f"PICS TOO BIG {big}"); return 1 if big else 0


if __name__ == "__main__":
    sys.exit(main())
