#!/usr/bin/env python3
"""check_l10.py URL [--only hair,rise,lamp,words] [--width 1440,1512] [--break]: How I work and the contact section, measured on the pixels of the page.

hair   the lights that travel over the stones and up the wall do not show the edge of their box; a ledge that is bright in the photo itself (seen while the edge is far away) is no edge of a light
rise   the light rises with every one of 20 places of the scroll and falls by the same way back
lamp   the lamp of the visitor lights what is behind him: the wall beside him gets clearly brighter, he does not (version 11; before it lit him); on the street it lights him too (his wish of 26.12.2026)
words  every text of the three rules and of the form has 4.5:1 against what really lies behind it, a title from 24 px on 4:1 (the norm asks 3:1 of letters that large; 4.39 is the least of version 13, a dim Czech title of 35 px at 1919 px), also at 1512, 1728 and 1919 px (26.12.2026: between 1440 and 1920 nobody had looked, «Email» had 2.7:1 at 1760). Measured is the place of the letters: a title that is a button is as wide as the list, the empty part on its right lies over the bright wall and is nobody's ground (26.12.2026, version 13 with its longer fade: 3.61 for the box, 4.9 for the words)
(seams is gone since version 12: it looked for the joint between a photo and its painted side. There are no painted sides any more, its columns lay on him and on the tree; the one shade is measured by check_f12 shade.)
--break puts a line, a jump of light and a dead lamp into the page on purpose: every part has to fail then. --width 1440 or 390,768 takes only the cases of these widths: a long part in pieces, side by side."""
import argparse, asyncio, contextvars, io, pathlib, re, sys
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
BAD, PART = [], contextvars.ContextVar("part")
BROKEN = """.ink { opacity: .25 !important; }
  .fl { opacity: 0 !important; } .lamp { opacity: 0 !important; } .rules h3 button { color: #4a4f56 !important; } .fd label { color: #4a4f56 !important; }"""
GO = "f => { const s = document.getElementById('rules'), t = s.querySelector('.stage'), y = parseFloat(getComputedStyle(t).top) || 0; scrollTo({ top: scrollY + s.getBoundingClientRect().top - y + (s.offsetHeight - t.offsetHeight) * f, behavior: 'instant' }); }"
READY = "[...document.querySelectorAll('#rules img, #contact img')].filter(i => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0; }).every(i => i.complete)"
# the street in its full light: all four fields filled, every picture there, the evening gone, every lamp on. A busy server needs longer for that than any fixed wait (26.12.2026: measured half way up once, 91 instead of 109)
LIT = """() => { const s = document.querySelector('.contact .street'), o = e => +getComputedStyle(e).opacity; return !!s && s.classList.contains('on') && s.dataset.lit === '4' && o(s) === 1 && o(s.querySelector('.dusk')) === 0
  && [...s.querySelectorAll('.lp')].every(l => o(l) === 1) && [...s.querySelectorAll('img')].every(i => i.complete && i.naturalWidth); }"""
# the titles stand and have their colour: no change of How I work is under way any more
STILL = "() => !document.getElementById('rules').getAnimations({ subtree: true }).some(a => a instanceof CSSTransition && a.playState !== 'finished')"


def ok(good, text):
    print(("  ok   " if good else "  <-   ") + PART.get() + ": " + text, flush=True)
    if not good:
        BAD.append(PART.get())


async def page(b, url, w, h, broken, **kw):
    c = await b.new_context(viewport={"width": w, "height": h}, **kw)
    p = await c.new_page()
    await p.goto(url, wait_until="load", timeout=90000)
    await p.add_style_tag(content="html, * { scroll-behavior: auto !important; cursor: none !important; } .ptr-dot { visibility: hidden !important; }" + (BROKEN if broken else ""))
    return p


async def look(p):
    await p.wait_for_function(READY, timeout=60000)
    a = await p.evaluate("innerWidth"), await p.evaluate("innerHeight")
    x = np.asarray(Image.open(io.BytesIO(await p.screenshot())).convert("RGB")).astype(np.float32)
    return x if x.shape[1] == a[0] else np.asarray(Image.fromarray(x.astype(np.uint8)).resize(a)).astype(np.float32)


def grey(x):
    return x @ np.float32((.2126, .7152, .0722))


async def rest(p):
    """the light has come to rest on the scroll"""
    await p.evaluate("""() => new Promise(done => { const e = document.querySelector('.sc .lit'), f = document.querySelector('.fl'); let was = '', n = 0, t = performance.now();
      (function look() { const now = (e ? getComputedStyle(e).opacity : '') + (f ? f.style.transform : ''); n = now === was ? n + 1 : 0; was = now; if (n > 7 || performance.now() - t > 4000) done(); else requestAnimationFrame(look); })(); })""")


async def hair(b, url, broken):
    """the box of a light that travels never shows its own edge: no single column on the stones and no single row on the wall that is brighter than both sides of it"""
    p = await page(b, url, 1440, 900, broken); worst = (0, "")
    await p.add_style_tag(content="#ask, [class*=ask] { visibility: hidden !important; }")          # the bubble of the assistant stands on the stones, its left side is no edge of a light
    if broken:
        await p.add_style_tag(content=".gr, .fl { overflow: hidden !important; clip-path: inset(3px 0 0 3px); }")
    seen = []
    for at in (.04, .06, .08, .1, .12, .14, .17, .2, .25, .3, .35):
        await p.evaluate(GO, at); await rest(p); await p.wait_for_timeout(300)
        g, f = await p.evaluate("['.gr', '.fl'].map(q => document.querySelector(q).getBoundingClientRect()).map((r, i) => i ? r.top : r.left)")
        x = grey(await look(p)); seen.append((at, dict(stones=(x[690:850].mean(0), round(g)), wall=(x[:, 640:860].mean(1), round(f)))))
    peak = lambda line, k: float(line[k] - max(line[k - 2], line[k + 2]))
    for at, lines in seen[:9]:
        for name, (line, e) in lines.items():
            for k in range(max(90, e - 3), min(len(line) - 4, e + 5)):
                far = [peak(v[name][0], k) / max(float(v[name][0][k]), 1) for _, v in seen if abs(v[name][1] - k) > 60 and v[name][0][k] > 4]          # the photo itself at this place, as a share of its light: every picture in which the edge is somewhere else
                own = max(0., float(np.median(far))) * float(line[k]) if len(far) > 2 else 0
                worst = max(worst, (peak(line, k) - own, f"{name}, light at {at}, {k} px, of it the photo itself {own:.1f}"))
    ok(worst[0] < 1, f"the edge of a travelling light: at most {worst[0]:.1f} brighter than both sides {worst[1]}")
    await p.context.close()


async def rise(b, url, broken, w, h, kw):
    p = await page(b, url, w, h, broken, **kw)
    await p.evaluate(GO, 0); await rest(p); await p.wait_for_timeout(600)
    await p.add_style_tag(content=".stage .shell, .sc .lamp, .stage::after, .melt, .site-header, #ask, [class*=ask] { visibility: hidden !important; }")
    light = {}                                      # without the lamp: on a phone it walks by itself and is not part of the way
    for way in ("down", "up"):
        for i in (range(20) if way == "down" else (15, 10, 5, 0)):
            await p.evaluate(GO, i / 19); await rest(p)
            light[way, i] = float(grey(await look(p)).mean())
    v = [light["down", i] for i in range(20)]; d = np.diff(v)
    ok(d.min() > .02 and v[-1] > v[0] * 2, f"{w} px: the light rises from {v[0]:.1f} to {v[-1]:.1f}, the smallest of 19 steps {d.min():.2f} (at {int(d.argmin()) + 1}), the largest {d.max():.2f}")
    back = max(abs(light["up", i] - v[i]) for i in (15, 10, 5, 0))
    ok(back < .6, f"{w} px: on the way back the same light, off by {back:.2f}")
    await p.context.close()


async def lamp(b, url, broken):
    p = await page(b, url, 1440, 900, broken)
    async def burns(q, how):
        try:
            await p.wait_for_function(f"getComputedStyle(document.querySelector('{q}')).opacity {how}", timeout=9000 if broken else 30000)
        except Exception:
            pass                                    # a lamp that never comes on is measured as it is
        await p.wait_for_timeout(700)
    async def pair(name, box, beside, need, q=".sc .lamp", off=4, him_too=0):
        x0, y0, x1, y1 = [int(v) for v in box]; bx0, by0, bx1, by1 = [int(v) for v in beside]
        await p.mouse.move(off, 500); await burns(q, "< .02")
        a = grey(await look(p)); a, wa = a[y0:y1, x0:x1].mean(), a[by0:by1, bx0:bx1].mean()
        await p.mouse.move((x0 + x1) / 2 - 30, (y0 + y1) / 2); await p.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, steps=4); await burns(q, "> .98")
        z = grey(await look(p)); z, wz = z[y0:y1, x0:x1].mean(), z[by0:by1, bx0:bx1].mean()
        ok((z > a * him_too if him_too else z < a + 4) and wz > wa * need, f"{name}: he is {z:.0f} with the lamp on him and {a:.0f} without it ({f'at least x {him_too}' if him_too else 'at most 4 more'}), beside him {wz:.0f} and {wa:.0f} (x {wz / max(wa, .1):.2f}, wanted {need})")
    him = "(q => { const r = document.querySelector(q).getBoundingClientRect(); return [[r.left + r.width * .36, Math.max(120, r.top + r.height * .3), r.left + r.width * .66, r.top + r.height * .62], [r.right + 40, r.top + 40, r.right + 140, r.top + 220]]; })"
    for at, need in ((.05, 1.5), (1, 1.02)):
        await p.evaluate(GO, at); await rest(p); await p.wait_for_timeout(500)
        await pair(f"square, light at {at}", *(await p.evaluate(him + "('.sc .dim')")), need)
    await p.evaluate("document.getElementById('contact').scrollIntoView({ behavior: 'instant' })"); await p.wait_for_timeout(1700)
    # since version 13 he is no layer of his own: the middle of his coat and the houses on his left, in parts of the wide photo
    x, y, w, h = await p.evaluate("(r => [r.left, r.top, r.width, r.height])(document.querySelector('.st').getBoundingClientRect())"); part = lambda *v: (x + w * v[0], y + h * v[1], x + w * v[2], y + h * v[3])
    await pair("street", part(.165, .55, .20, .68), part(.10, .55, .13, .68), 1.2, ".st .lamp", 1400, 1.2)      # over the form the lamp is out
    await p.context.close()


def lum(c):
    c = np.asarray(c, dtype=np.float32) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ np.float32((.2126, .7152, .0722))


TEXTS = """q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map(e => { const g = document.createRange(); g.selectNodeContents(e); const c = getComputedStyle(e).color.match(/[\\d.]+/g).slice(0, 3).map(Number);
  return { text: e.textContent.trim().slice(0, 26), c, need: parseFloat(getComputedStyle(e).fontSize) >= 24 ? 4 : 4.5, r: [...g.getClientRects()].filter(r => r.width > 2 && r.top >= 0 && r.bottom <= innerHeight).map(r => [r.left, r.top, r.right, r.bottom]) }; })"""


async def words(b, url, broken, w, h, lang):
    p = await page(b, url.replace("/?", f"/{lang}?") if "?" in url else url.rstrip("/") + "/" + lang, w, h, broken, **(dict(is_mobile=True, has_touch=True, device_scale_factor=1) if w < 900 else {})); worst = (99, 99, 0, "")
    async def read(q):
        nonlocal worst
        t = await p.evaluate(TEXTS, q)
        s = await p.add_style_tag(content=f"{q} {{ color: transparent !important; text-decoration-color: transparent !important; transition: none !important; }}")
        x = await look(p); await s.evaluate("e => e.remove()")
        for e in t:
            fg = float(lum(e["c"]))
            for x0, y0, x1, y1 in e["r"]:
                part = x[int(y0):int(y1) + 1, max(0, int(x0)):int(x1) + 1]
                if part.size:
                    bg = float(np.percentile(lum(part), 98)); r = (max(fg, bg) + .05) / (min(fg, bg) + .05); worst = min(worst, (r / e["need"], r, e["need"], f"{e['text']!r}"))
    for at in (.1, .4, .5, .6, 1):                    # .34 to .66 the second rule is open and the third title stands dim over the foot of the wall, the light there is not the same all the way
        await p.evaluate(GO, at); await rest(p); await p.wait_for_function(STILL, timeout=30000); await p.wait_for_timeout(300)
        await read("#rules h2, #rules h3 button, #rules h3:not(:has(button)), #rules li p")
    await p.evaluate("document.getElementById('contact').scrollIntoView({ behavior: 'instant' })"); await p.wait_for_timeout(1500)
    await p.evaluate("for (const [f, v] of [['name', 'A'], ['company', 'B'], ['email', 'a@b.cz'], ['message', 'Hi']]) { const e = document.getElementById('f-' + f); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }")
    await p.wait_for_function(LIT, timeout=60000); await p.wait_for_timeout(300)          # half lit the photo would be darker and the words easier to read than they are
    q = "#contact h2, #contact .ct-lead, #contact label, #contact .ct-links .link"
    for y in ((0,) if w > 900 else (0, .45)):
        await p.evaluate("f => scrollBy({ top: innerHeight * f, behavior: 'instant' })", y); await p.wait_for_timeout(200); await read(q)
    ok(worst[0] >= 1, f"{w} px {lang or 'en/'} lowest contrast {worst[1]:.2f}, wanted {worst[2]}: {worst[3]}")
    await p.context.close()


PHONE = dict(is_mobile=True, has_touch=True, device_scale_factor=1)
PARTS = dict(hair=(hair, [()]), rise=(rise, [(1440, 900, {}), (390, 844, PHONE)]), lamp=(lamp, [()]),
             words=(words, [(w, h, l) for w, h in ((390, 844), (768, 1024), (1024, 768), (1440, 900), (1512, 982), (1728, 1117), (1919, 900), (1920, 1080)) for l in ("", "cs/")]))


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("url"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", type=lambda v: {int(x) for x in v.split(",")}); ap.add_argument("--break", dest="broken", action="store_true")
    a = ap.parse_args(); url = a.url if "?" in a.url else a.url.rstrip("/") + "/?theme=dark"; names = a.only.split(","); gate = asyncio.Semaphore(2)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"])          # neither section draws with WebGL, the first screen would only cost time
        async def run(n, case):
            async with gate:
                PART.set(n)
                try:
                    await PARTS[n][0](b, url, a.broken, *case)
                except Exception as e:
                    ok(False, f"{case[:3]} {str(e).splitlines()[0][:200]}")
        await asyncio.gather(*(run(n, c) for n in names for c in PARTS[n][1] if not (a.width and c and c[0] not in a.width)))
        await b.close()
    blind = [n for n in names if n not in BAD] if a.broken else []
    print(f"check_l10: a broken page is not noticed by {', '.join(blind)}" if blind else f"check_l10: {len(BAD)} failed" if BAD else "check_l10: all good")
    return 3 if blind else 1 if BAD else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
