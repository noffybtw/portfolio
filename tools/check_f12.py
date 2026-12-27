#!/usr/bin/env python3
"""check_f12.py FOLDER_OR_URL [--only place,shade,...] [--width 1440] [--theme dark,light]: his wide photos and the one shade that lets them sink into the page (version 12, part F).

(the shade itself, both ends of every photo and what the eye finds there: check_f13.py, since version 13)
place   the photo covers the height of its section, he stands at his place (STANDS, version 13), up to a window of 1920 px no photo is drawn larger than its file
words   every word over a photo 4.5 : 1, large ones 3 : 1, on the pixels that are really there: both languages, the three rules, the form empty and full
moon    whole, in the free sky, 64 px under the edge, not dimmed by the shade
lamps   the light of the square step by step, the lamps of the street field by field
him     the first screen: he is whole at rest, gathering and loosened, and nobody stands behind the grains
old     no painted side and no upright photo is asked for from 601 px on, no picture twice, none over 420 KB
A folder is served by the check itself. Every part has to be red on the finished build of version 11."""
import argparse, asyncio, functools, http.server, io, math, pathlib, re, sys, threading
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

BAD, PART, DONE, LANGS = [], [""], [], ["", "cs/"]
SOFT = "#ask, [class*=ask-], .site-header, .ptr-dot, [class^=ptr] { visibility: hidden !important; }"
GRAINS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
BROKEN = " .fade, .ink { opacity: 0 !important; } .patch, canvas.dust { visibility: hidden !important; }"      # the canvas lays the empty place over him too, both have to go
FULL = "for (const [f, v] of [['name', 'Jana'], ['company', 'Firma'], ['email', 'a@b.cz'], ['message', 'Hello, I have a question about your work.']]) { const e = document.getElementById('f-' + f); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }"
BOX = "q => (r => [r.left, r.top, r.right, r.bottom])(document.querySelector(q).getBoundingClientRect())"


def ok(good, text):
    print(f"{'ok ' if good else 'BAD'} {PART[0]:<6} {text}", flush=True); DONE.append(PART[0])
    if not good:
        BAD.append(PART[0])


async def page(b, url, w, h, theme="dark", path="", **kw):
    c = await b.new_context(viewport={"width": w, "height": h}, color_scheme=theme, **kw)
    await c.add_init_script("try { localStorage.setItem('yk-lang-seen', '1') } catch (e) {}")
    p = await c.new_page(); p.asked = []; p.on("request", lambda r: p.asked.append(r.url))
    sep = "&" if "?" in path else "?"
    await p.goto(f"{url}/{path}{sep}theme={theme}", wait_until="load"); await p.evaluate("t => { document.documentElement.dataset.theme = t }", theme)
    await p.add_style_tag(content=SOFT + (BROKEN if "--break" in sys.argv else "")); return p


async def look(p):
    return np.asarray(Image.open(io.BytesIO(await p.screenshot())).convert("RGB")).astype(np.float32)


async def rule(p, n):
    """the square stands still at the rule n of the address (?rule=n)"""
    await p.evaluate("() => { const s = document.querySelector('#rules'), g = document.querySelector('.stage'); scrollTo({ top: scrollY + s.getBoundingClientRect().top - (parseFloat(getComputedStyle(g).top) || 0) + (s.offsetHeight - g.offsetHeight) * .5, behavior: 'instant' }) }")
    await ready(p, "#rules"); await p.wait_for_timeout(500)


async def street(p, full, end=False):
    await p.evaluate("e => document.querySelector('#contact').scrollIntoView({ block: e ? 'end' : 'start', behavior: 'instant' })", end)
    await p.wait_for_function("document.querySelector('.street') && document.querySelector('.street').classList.contains('on')", timeout=20000)
    if full:
        await p.evaluate(FULL)
    await ready(p, "#contact"); await p.wait_for_timeout(1500)


async def ready(p, q):
    await p.wait_for_function("q => [...document.querySelectorAll(q + ' img')].filter(i => i.offsetWidth && i.currentSrc).every(i => i.complete && i.naturalWidth)", arg=q, timeout=30000)


def lum(x):
    c = np.asarray(x, np.float32) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); return c @ np.float32([.2126, .7152, .0722])


# ---------- words ----------
LINES = """q => { const out = [], root = document.querySelector(q), walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.vh, .ct-trap, template, .ct-sent, canvas')) continue;
    const s = getComputedStyle(e), r = document.createRange(); r.selectNodeContents(n); let a = 1; for (let x = e; x && x !== root; x = x.parentElement) a *= +getComputedStyle(x).opacity;
    for (const b of r.getClientRects()) if (b.width > 3 && b.top >= 0 && b.bottom <= innerHeight) out.push({ text: n.textContent.trim().slice(0, 34), at: [b.left, b.top, b.right, b.bottom], color: s.color, a, size: parseFloat(s.fontSize), weight: +s.fontWeight }); }
  for (const e of root.querySelectorAll('input:not([type=hidden]):not([tabindex="-1"]), textarea')) if (e.value) { const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (b.top >= 0 && b.bottom <= innerHeight) out.push({ text: '"' + e.value.slice(0, 30) + '"', at: [b.left, b.top + 9, Math.min(b.right, b.left + e.value.length * 9), b.top + 39], color: s.color, a: 1, size: 18, weight: 400 }); }
  return out; }"""


async def contrast(p, q, name):
    lines = await p.evaluate(LINES, q); tag = await p.add_style_tag(content=f"{q} :is(.shell, .hero-copy, .hero-bottom, .meet), {q} :is(.shell, .hero-copy, .hero-bottom, .meet) * {{ color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; transition: none !important; text-decoration-color: transparent !important; }}")
    await p.wait_for_timeout(250); x = lum(await look(p)); await tag.evaluate("e => e.remove()"); low = (99, "")
    for v in lines:
        x0, y0, x1, y1 = (int(round(k)) for k in v["at"]); part = x[max(0, y0):y1, max(0, x0):x1]
        if part.shape[0] < 6 or part.shape[1] < 6:
            continue
        cut = part[:part.shape[0] // 6 * 6, :part.shape[1] // 6 * 6].reshape(part.shape[0] // 6, 6, -1, 6).mean((1, 3)); c = [float(k) for k in re.findall(r"[\d.]+", v["color"])]; f = float(lum(c[:3])); a = v["a"] * (c[3] if len(c) > 3 else 1)
        r = min((max(g + (f - g) * a, g) + .05) / (min(g + (f - g) * a, g) + .05) for g in (float(cut.max()), float(cut.min())))      # the brightest and the darkest place of 6 px under the line
        need = 3 if v["size"] >= 24 or v["size"] >= 18.66 and v["weight"] >= 700 else 4.5
        low = min(low, (r / need * 4.5, f"{r:.2f} of {need} on «{v['text']}» at {x0}, {y0}"))
    ok(low[0] >= 4.5 and lines, f"{name}: {len(lines)} lines, the weakest {low[1]}")


async def words(b, url, w, h, theme):
    for lang in LANGS:
        tag = f"{w} {theme} {lang or 'en/'}"; p = await page(b, url, w, h, theme, lang, reduced_motion="reduce"); await ready(p, ".hero"); await p.wait_for_timeout(500); await contrast(p, ".hero", tag + " hero")
        if theme == "light":
            await reach(p, "band"); await contrast(p, ".band", tag + " band")
        await p.context.close()
        for n in (1, 2, 3):
            p = await page(b, url, w, h, theme, f"{lang}?rule={n}"); await rule(p, n); await contrast(p, "#rules", f"{tag} rule {n}"); await p.context.close()
        p = await page(b, url, w, h, theme, lang)
        for full in (False, True):
            for end in (False, True):
                await street(p, full, end); await contrast(p, "#contact", f"{tag} form {'full' if full else 'empty'}")
        await p.context.close()


# ---------- place ----------
# his middle, his hair and his soles as parts of each photo (tools/photos.py and tools/scene.py measure his outline); the band: read off the picture
PHOTOS = dict(paris=(".shot[data-set=n] .base", ".hero-photo", .6135, .3139, .9463, 1920), brussels=(".shot[data-set=d] .base", ".hero-photo", .6008, .4741, 1, 1920), band=(".band .ph img", ".band", .4545, .421, .855, 1672),
              vienna=(".stage .sc", ".stage .view", .7427, .4324, .9065, 1920), antwerp=(".contact .st", ".contact .ct-pic", .1831, .5111, 1, 1920))
SEEN = """([q, sec]) => { const e = document.querySelector(q), s = document.querySelector(sec), a = e.getBoundingClientRect(), b = s.getBoundingClientRect(), i = e.matches('img') ? e : e.querySelector('picture img, img');
  return { at: [a.left - b.left, a.top - b.top, a.width, a.height], box: [b.width, b.height], src: i ? i.currentSrc.split('/').pop() : '', full: i ? i.naturalWidth : 0 }; }"""


async def reach(p, name):
    """scrolls the section of a photo into the window and waits for its pictures"""
    if name == "vienna":
        return await rule(p, 3)
    if name == "antwerp":
        return await street(p, False)
    q = PHOTOS[name][1]; await p.evaluate("q => document.querySelector(q).scrollIntoView({ block: 'center', behavior: 'instant' })", q); await ready(p, q); await p.wait_for_timeout(400)
    # the band comes in with a scale of 1.04, the first photo of the page opens with 1.06: measured when it stands
    await p.wait_for_function("q => (s => !s.querySelector('.mv-wait') && s.getAnimations({ subtree: true }).every(a => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity))(document.querySelector(q))", arg=q, timeout=20000)


def here(theme):
    return ("paris", "vienna", "antwerp") if theme == "dark" else ("brussels", "band", "vienna", "antwerp")


async def place(b, url, w, h, theme):
    p = await page(b, url, w, h, theme, "?rule=3")
    for name in here(theme):
        q, sec, mid, hair, soles, wide = PHOTOS[name]
        await reach(p, name); g = await p.evaluate(SEEN, [q, sec]); (x, y, pw, ph), (W, H) = g["at"], g["box"]; V = max(min(W, 2560), min(W, H * 16 / 9));
        end = H * .9 if name == "vienna" and 600 < w < h else H      # an upright window has the text under the photo there, on the page
        ok(y <= 1 and y + ph >= end - 1, f"{w} {theme} {name}: the photo {x:.0f} {y:.0f} to {x + pw:.0f} {y + ph:.0f} covers the height of its section of {W:.0f} x {H:.0f}")
        at, want = (x + mid * pw - (W - V)) / V, STANDS[name].get(w)
        if want:
            ok(abs(at - want) <= .015, f"{w} {theme} {name}: his middle at {at:.3f} of the photo's box, his place is {want:.3f}")
        if w <= 1920:
            ok(pw <= wide * (1.025 if name == "band" else 1.003) + 1, f"{w} {theme} {name}: {pw:.0f} px wide on the screen, the file has {wide}")
        ok(g["full"] >= min(wide, pw) * .97 and any(k in g["src"] for k in ("paris", "brussels", "vienna", "antwerp")), f"{w} {theme} {name}: asks for {g['src']} with {g['full']} px in mind")
    await p.context.close()


# ---------- moon ----------
async def moon(b, url, w, h, theme):
    p = await page(b, url, w, h, theme, "?rule=3"); await rule(p, 3)
    m, v, o = await p.evaluate(BOX, ".moon-pic img"), await p.evaluate(BOX, ".stage .view"), await p.evaluate("getComputedStyle(document.querySelector('.moon-pic')).opacity")
    cx, cy, r = (m[0] + m[2]) / 2, (m[1] + m[3]) / 2, (m[2] - m[0]) * .152
    ok(cx + r <= v[2] - 4 and cy - r >= v[1] + 64, f"{w} {theme}: the moon {2 * r:.0f} px wide at {cx:.0f}, {cy - v[1]:.0f} of the stage lies whole in it")
    sc = await p.evaluate(BOX, ".stage .sc"); fx, fy = (cx - sc[0]) / (sc[2] - sc[0]), (cy - sc[1]) / (sc[3] - sc[1])
    ok(fx >= .885 and fy <= .5, f"{w} {theme}: in the free sky of the wide photo, {fx:.3f} / {fy:.3f} of it")
    yy, xx = np.mgrid[0:h, 0:w]; on = np.hypot(xx - cx, yy - cy) < r * .8; ring = (np.hypot(xx - cx, yy - cy) > r * 3.4) & (np.hypot(xx - cx, yy - cy) < r * 4); im = await look(p); a = lum(im)[on].mean(); black = lum(im)[ring & (xx > cx - r)].max()
    await p.add_style_tag(content=".stage .ink { visibility: hidden !important }"); await p.wait_for_timeout(150); free = lum(await look(p))[on].mean()
    ok(float(o) == 1 and a >= .97 * free and a > .35, f"{w} {theme}: brightness {a:.2f}, without the shade {free:.2f}"); ok(black < .06, f"{w} {theme}: the sky round it is dark, {black:.3f}")
    await p.context.close()


# ---------- lamps ----------
async def lamps(b, url, w, h, theme):
    p = await page(b, url, w, h, theme); seen = []
    for k in (.08, .3, .5, .7, .98):
        await p.evaluate("k => { const s = document.querySelector('#rules'), g = document.querySelector('.stage'); scrollTo({ top: scrollY + s.getBoundingClientRect().top - (parseFloat(getComputedStyle(g).top) || 0) + (s.offsetHeight - g.offsetHeight) * k, behavior: 'instant' }) }", k)
        await ready(p, "#rules"); await p.wait_for_timeout(1100); sc = await p.evaluate(BOX, ".stage .sc"); im = lum(await look(p)); W, H = sc[2] - sc[0], sc[3] - sc[1]
        cut = lambda x0, y0, x1, y1: float(im[max(0, int(sc[1] + y0 * H)):int(sc[1] + y1 * H), max(0, int(sc[0] + x0 * W)):min(w, int(sc[0] + x1 * W))].mean())
        seen.append([cut(.86, .55, .93, .75), cut(.45, .82, .68, .92), cut(.52, .25, .68, .6), cut(.70, .43, .785, .55)])
    s = np.array(seen); names = ("the street lamp", "the stones", "the front of the house", "he")
    for i, n in enumerate(names):
        ok(s[-1, i] > 1.25 * s[0, i], f"{w} {theme}: {n} gets light on the way, " + " ".join(f"{v:.3f}" for v in s[:, i]))
    first = [int(np.argmax(s[:, i] > (s[0, i] + s[-1, i]) / 2)) for i in range(4)]; ok(s[0, 0] > 5 * s[0, 1:].max() and first[1] < first[2] < first[3], f"{w} {theme}: the street lamp glows first, then the stones, the front, he: half of their light after step {first[1:]}")
    await street(p, False, True); await p.wait_for_timeout(500); r = await p.evaluate(BOX, ".contact .st"); a = lum(await look(p)); got = []
    for q, v in (("name", "Jana"), ("company", "Firma"), ("email", "a@b.cz"), ("message", "Hello, I have a question about your work.")):
        await p.evaluate("([f, v]) => { const e = document.getElementById('f-' + f); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }", [q, v]); await p.wait_for_timeout(1300); z = lum(await look(p)); x1 = min(w, int(r[0] + .5 * (r[2] - r[0]))); got.append(float((z - a)[max(0, int(r[1])):, :x1].mean()))
    ok(all(j > i + .0008 for i, j in zip([0] + got, got)), f"{w} {theme}: every field lights lamps in the street, " + " ".join(f"{v:.4f}" for v in got))
    await p.context.close()


# ---------- him ----------
async def him(b, url, w, h, theme):
    name = "paris" if theme == "dark" else "brussels"; q, sec, mid, hair, soles, _ = PHOTOS[name]
    async def photo(path, wait, **k):
        p = await page(b, url, w, h, theme, path, **k); await ready(p, ".hero")
        if not k and not path:
            await p.wait_for_function("document.querySelector('.hero').classList.contains('him')", timeout=40000)
        await p.wait_for_timeout(wait); g = await p.evaluate(SEEN, [q, sec]); im = await look(p); s = await p.evaluate("() => [document.querySelector('.hero').className, scrollY]"); await p.context.close(); return im, g, s
    still, g, _ = await photo("", 700, reduced_motion="reduce"); x, y, pw, ph = g["at"]
    cut = pathlib.Path(__file__).resolve().parents[1] / f"site/assets/hero/{name}-him.webp"; box = [float(v) for v in re.search(rf"'{'n' if theme == 'dark' else 'd'}': \{{.*?'patch': \[(.*?)\]", (pathlib.Path(__file__).parent / "templates/photos.html").read_text()).group(1).split(",")]
    X0, Y0, X1, Y1 = (round(v) for v in (x + box[0] * pw, y + box[1] * ph, x + box[2] * pw, y + box[3] * ph)); m = np.asarray(Image.open(cut).convert("RGBA").getchannel("A").resize((X1 - X0, Y1 - Y0), 3)) > 250; foot = min(h, Y1, round(h * .82)); m = m[:foot - Y0]
    man = lambda im: im[Y0:foot, X0:X1][m]
    rest, _, s = await photo("", 2500); d = np.abs(man(rest) - man(still)).mean(); ok(d < 3, f"{w} {theme}: at rest he is the photo itself, {d:.2f} of 255 apart ({s[0]})")
    away, _, _ = await photo("?t=0", 4000); d = np.abs(man(away) - man(still)).mean(); ok(d > 18, f"{w} {theme}: before the grains land the place is empty, {d:.1f} apart")
    rim = np.zeros_like(m); rim[:-1] |= m[1:] != m[:-1]; n = [np.abs(np.diff(im[Y0:foot, X0:X1].mean(2), axis=1))[:, :][m[:, 1:] != m[:, :-1]].mean() for im in (still, away)]; ok(n[1] < .5 * n[0], f"{w} {theme}: no ghost of his outline there, {n[1]:.1f} against {n[0]:.1f}")


# ---------- old ----------
OLD = re.compile(r"/(n|d)-(left|960|1440|1920|empty|him)\.|-side|rules-(left|back|low|him|rim)|contact-(right|street|dusk|lamp|him)|band-wide|band-(900|1800)|-tall|-(empty|him)-s\.")


async def old(b, url, w, h, theme):
    p = await page(b, url, w, h, theme, "?rule=3")
    for name in here(theme):
        await reach(p, name)
    await p.wait_for_timeout(500); pics = [u.split("/assets/")[-1].split("?")[0] for u in p.asked if re.search(r"/assets/(hero|photos|band)/", u)]; bad = sorted({u for u in pics if OLD.search("/" + u)})
    ok(not bad, f"{w} {theme}: {len(pics)} photos asked for, painted or upright ones: {' '.join(bad) or 'none'}")
    big = [u for u in set(pics) if re.search(r"-(1280|1600|1920|1672|1100)\.", u)]; twice = {re.sub(r"-\d+\.\w+$", "", u) for u in big if sum(re.sub(r"-\d+\.\w+$", "", u) == re.sub(r"-\d+\.\w+$", "", v) for v in big) > 1}
    ok(not twice and len(pics) == len(set(pics)), f"{w} {theme}: no photo twice {' '.join(twice)}")
    size = await p.evaluate("() => performance.getEntriesByType('resource').filter(e => /assets.(hero|photos|band)/.test(e.name)).map(e => [e.name.split('/').pop(), e.encodedBodySize])"); most = max(size, key=lambda e: e[1])
    ok(most[1] <= 420 * 1024, f"{w} {theme}: the heaviest is {most[0]} with {most[1] // 1024} KB")
    await p.context.close()


# where he stands in version 13: the whole photo is on the page for a longer way out, so he stands where he stands in his picture (light.css, hero.css: --at)
STANDS = dict(paris={768: .388, 1024: .626, 1280: .629, 1440: .629, 1920: .631, 2560: .632}, brussels={768: .364, 1024: .623, 1280: .620, 1440: .620, 1920: .618, 2560: .618}, band=dict.fromkeys((768, 1024, 1280, 1440, 1920, 2560), .612),
              vienna={768: .401, 1024: .743, 1280: .743, 1440: .743, 1920: .743}, antwerp={768: .343, 1024: .289, 1280: .233, 1440: .216, 1920: .183})
WIDE = ((768, 1024), (1024, 768), (1280, 800), (1440, 900), (1920, 1080), (2560, 1300))
MORE = WIDE + ((1536, 864), (1728, 1117))      # 26.12.2026: sizes of laptops between the two that everybody checks; what stands beside a photo has to be read there too
PARTS = dict(place=(place, WIDE), words=(words, MORE), moon=(moon, WIDE), lamps=(lamps, WIDE[3:4]), him=(him, WIDE[1:5]), old=(old, WIDE))


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("where"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", default=""); ap.add_argument("--theme", default="dark,light"); ap.add_argument("--break", dest="broken", action="store_true", help="the page without its shade and without the place he leaves empty: words and him have to be red"); ap.add_argument("--lang", default="en,cs", help="words: one language only, a wide window needs over a minute for each"); a = ap.parse_args(); LANGS[:] = [{"en": "", "cs": "cs/"}[v] for v in a.lang.split(",")]; url = a.where.rstrip("/")
    if not url.startswith("http"):
        class H(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *x): pass
        s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=url)); s.daemon_threads = True; threading.Thread(target=s.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{s.server_port}"
    async with async_playwright() as pw:
        for n in a.only.split(","):
            PART[0] = n; b = await pw.chromium.launch(args=GRAINS if n == "him" else ["--disable-3d-apis"])      # only this part needs the grains, everywhere else they would cost time
            for w, h in PARTS[n][1]:
                if a.width and str(w) not in a.width.split(","):
                    continue
                for t in a.theme.split(","):
                    try:
                        await PARTS[n][0](b, url, w, h, t)
                    except Exception as e:
                        ok(False, f"{w} {t}: {str(e).splitlines()[0][:200]}")
            await b.close()
    if not DONE:      # a width this part does not know: nothing looked at is not good
        BAD.append("nothing"); print("BAD nothing was checked")
    print(f"check_f12: {len(BAD)} failed" if BAD else "check_f12: all good"); return 1 if BAD else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
