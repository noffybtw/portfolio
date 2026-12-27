#!/usr/bin/env python3
"""check_f13.py <folder> [--size 1920x907,1440x900] [--theme dark,light] [--only hero,band,rules,contact] [--dpr 1] [--break]: can the eye find the end of a photo (his three screenshots of 26.12.2026)?
Every photo is exchanged for one even colour, the shade stays as it is. 1920x907 is his own window.
net  = first of all, on the photo itself: what the noise inside the shade does to it (the same picture with the noise tile and with an even tile, spread of the difference in blocks of 64 px, the 99th of 100). On 26.12. at 16:35 it lay on the bright clouds
with 5 to 6 levels, a fine net that no line could show. Red: over 2.2.
Then the shade itself is read (photo white, layer black: 255 steps), from that the ideal picture is known to a tenth of a level. What the screen shows beside it is the fault of the 8 bits:
off  = the largest distance of the column mean (21 px) from the ideal, line = the largest jump of that distance from one stretch of 16 px to the next: a straight line down the photo, that is what the eye finds.
ends = how far the first and the last 6 px are from the page. way = px in which the photo goes from 9/10 to 1/10 on the left and on the right, cut = a hard end inside the way (share of the photo).
From 900 px on red as well: more than 12 % of the photo at an edge of the window, a way under 5 % of the window, a cut over 2 %. --break takes the shade away: all red. Red: a line over the limit, .45 levels on the dark ground, .75 on the light one: one level is a third more light at 7, but only
1 % at 240, and that is about what an eye can just tell. Version 12, the one he complained about: .90 to 1.25 in all seven photos, all red.
The page stands still while it is measured, so a slow server only makes it longer: one or two photos in a call (--only), each waits up to 100 s for its pictures (26.12.2026: under a load of 20 the usual 30 s ran out, two calls were red without a fault)."""
import argparse, asyncio, functools, http.server, io, sys, threading
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(folder):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=folder)); threading.Thread(target=s.serve_forever, daemon=True).start(); return f"http://127.0.0.1:{s.server_port}"
PAGE = {"dark": (6, 7, 9), "light": (238, 240, 242)}
WHAT = {"hero": (".hero", ".hero-photo", {"dark": (30, 33, 41), "light": (120, 122, 126)}), "band": (".band", ".band", {"light": (26, 25, 24)}), "rules": (".stage", ".stage", {"dark": (28, 25, 24), "light": (28, 25, 24)}), "contact": ("#contact", "#contact", {"dark": (30, 27, 38), "light": (30, 27, 38)})}
EVEN = "x => { const e = document.getElementById('even') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'even' })); e.textContent = x ? ':root:root { --noise: linear-gradient(rgb(0 0 0 / .502), rgb(0 0 0 / .502)) !important }' : '' }"
CSS = """([sec, photo, layer]) => { const x = document.getElementById('flat') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'flat' })), s = document.querySelector(sec);
  document.querySelectorAll('[data-keep]').forEach(e => delete e.dataset.keep); s.querySelectorAll('.fade, .ink').forEach(e => e.dataset.keep = 1); s.querySelector('.hero-photo, .ph, .view, .ct-pic').dataset.keep = 2;
  x.textContent = `body * { visibility: hidden !important; animation: none !important; transition: none !important } [data-keep="1"] { visibility: visible !important } ${layer ? `[data-keep="1"]::before { background: ${layer} !important } [data-keep="1"]::after { content: none !important }` : ''} [data-keep="2"] { visibility: visible !important } ${photo ? `[data-keep="2"] { background: ${photo} !important } .hero-photo::before, .hero-photo::after, .ph::after { display: none !important }` : '[data-keep="2"] :not(canvas) { visibility: visible !important }'}`; }"""
THERE = "q => { const a = [...document.querySelector(q).querySelectorAll('img')].filter(i => i.offsetWidth); return a.length && a.every(i => i.complete && i.naturalWidth) }"
rgb = lambda c: "rgb(%d %d %d)" % c
def runs(v, k): return np.convolve(v, np.ones(k) / k, "valid")
def spread(d, n=64): h, w = d.shape[0] // n * n, d.shape[1] // n * n; return d[:h, :w].reshape(h // n, n, w // n, n, 3).std((1, 3)).max(2)
async def main():
    a = argparse.ArgumentParser(); a.add_argument("folder"); a.add_argument("--size", default="1920x907,1440x900"); a.add_argument("--theme", default="dark,light"); a.add_argument("--only", default="hero,band,rules,contact"); a.add_argument("--dpr", type=float, default=1); a.add_argument("--break", dest="broken", action="store_true"); a = a.parse_args(); u = serve(a.folder); bad = n = 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS)
        for size in a.size.split(","):
            w, h = map(int, size.split("x"))
            for t in a.theme.split(","):
                c = await b.new_context(viewport={"width": w, "height": h}, color_scheme=t, reduced_motion="reduce", device_scale_factor=a.dpr); p = await c.new_page(); p.set_default_timeout(100000); await p.goto(f"{u}/?theme={t}", wait_until="load"); await p.evaluate("t => { document.documentElement.dataset.theme = t }", t)
                look = lambda im: np.asarray(Image.open(io.BytesIO(im)).convert("RGB")).astype(np.float32)
                for name in a.only.split(","):
                    sec, box, col = WHAT[name]
                    if t not in col: continue
                    await p.evaluate("q => document.querySelector(q).scrollIntoView({ block: 'start', behavior: 'instant' })", sec); await p.wait_for_timeout(250); page = np.float32(PAGE[t] if name == "hero" else PAGE["dark"]); photo = np.float32(col[t])
                    await p.wait_for_function(THERE, arg=sec, timeout=15000); await p.evaluate("q => Promise.all([...document.querySelector(q).querySelectorAll('img')].filter(i => i.offsetWidth).map(i => i.decode()))", sec); await p.evaluate(CSS, [sec, None, None]); await p.wait_for_timeout(250); net = look(await p.screenshot()); await p.evaluate(EVEN, True); await p.wait_for_timeout(150); net = float(np.percentile(spread(net - look(await p.screenshot())), 99)); await p.evaluate(EVEN, False)
                    await p.evaluate(CSS, [sec, "#fff", "transparent" if a.broken else "#000"]); await p.wait_for_timeout(200); m = look(await p.screenshot()) / 255
                    await p.evaluate(CSS, [sec, rgb(tuple(col[t])), "transparent" if a.broken else None]); await p.wait_for_timeout(200); im = look(await p.screenshot()); r = await p.evaluate("q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.top, b.bottom] }", box); await p.evaluate("() => document.getElementById('flat').textContent = ''")
                    y0, y1 = [int(max(0, min(h, v)) * a.dpr) for v in r]; s = slice(int(y0 + (y1 - y0) * .32), int(y0 + (y1 - y0) * .72)); want = page + (photo - page) * m[s].mean(0); e = im[s].mean(0) - want; off = max(np.abs(runs(e[:, k], 21)).max() for k in range(3)); at = max(((np.abs(q[16:] - q[:-16]).max(), int(np.abs(q[16:] - q[:-16]).argmax()) + 16) for q in (runs(e[:, k], 16) for k in range(3))))
                    ends = [float(np.abs(im[s][:, v].mean((0, 1)) - page).max()) for v in (slice(0, 6), slice(-6, None))]; q = m[s].mean((0, 2)); z = runs(q, 3); jump = np.abs(z[3:] - z[:-3]); cut = max(jump[x] - np.median(jump[max(0, x - 24):x + 25]) for x in range(len(jump)))
                    side = lambda v: next((x for x in range(len(v)) if v[x] > .9), len(v)) - next((x for x in range(len(v)) if v[x] > .1), len(v)); way = side(q), side(q[::-1]); rest = max(q[:6].mean(), q[-6:].mean())
                    no = at[0] > (.75 if t == "light" and name == "hero" else .45) or w >= 900 and (rest > .12 or min(way) < .05 * w * a.dpr or cut > .02) or net > 2.2; bad += no; n += 1
                    print(f"{'BAD' if no else 'ok '} {w} {t:5} {name:8} net {net:.2f}  off {off:.2f}  line {at[0]:.2f} at x {at[1]}  ends {ends[0]:.2f} {ends[1]:.2f}  way {way[0]} {way[1]}  cut {cut:.3f}  grain {im[s].std(0).max():.2f}", flush=True)
                await c.close()
        await b.close()
    print(f"check_f13: {f'{bad} failed' if bad else 'all good'}, {n} photos" if n else "check_f13: nothing was checked"); return bad or not n
if __name__ == "__main__": sys.exit(1 if asyncio.run(main()) else 0)
