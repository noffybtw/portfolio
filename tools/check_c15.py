"""check_c15.py <built folder | base url> [--part plates,light,deal,home] [--home <built folder of the version before>] [--selftest]: the five certificates of /experience/.
plates  five of them, title, number = end of the address, right link; every word uncovered; no grain of a sign on a word or cut off (the ink of the canvas is read), at eight widths, EN dark and CS light
light   the contrast of the words, taken from the picture, at rest and with the light of the pointer right on the word: 7:1
deal    they wait as a pile, move, and stand to half a pixel where they stand without motion; nothing moves with reduced motion or after «Pause motion», pressed before or in the middle of the dealing
home    the same signs on the home page are the same grains as in the version before: canvas for canvas, gathering, under the pointer, at rest (clock and Math.random are held by the test)
--selftest: each of these broken on purpose has to be found."""
import argparse, asyncio, io, json, pathlib, sys, time
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
from check_pairs import serve

ROOT = pathlib.Path(__file__).resolve().parent.parent
CERTS = json.loads((ROOT / "content/site.json").read_text())["background"]["certificates"]
WIDTHS = {360: 780, 390: 844, 430: 932, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 907}
NEED, AIR = 7, 3                 # contrast; px between a grain and a word
EN, CS = "/experience/", "/cs/experience/"

TOP = "() => { const u = document.querySelector('.yr-certs ul'), r = u.getBoundingClientRect(); scrollTo({ top: r.top + scrollY - Math.max(70, (innerHeight - r.height) / 2), behavior: 'instant' }); }"
WHOLE = "() => [...document.querySelectorAll('.yr-certs li')].every(l => l.querySelector('canvas') && l.querySelector('canvas').width > 1)"

PLATES = """([air]) => {
  const out = [], bad = m => out.push(m), lis = [...document.querySelectorAll('.yr-certs li')], phone = innerWidth <= 600;
  const words = a => { const r = []; for (const [name, el] of [['title', a.querySelector('b')], ['number', a.querySelector('.yr-no')], ['link', a.querySelector('.yr-verify')]]) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest('.vh')) continue; const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) r.push({ name, l: q.left, t: q.top, r: q.right, b: q.bottom }); }
    for (const s of el.querySelectorAll('svg')) { const q = s.getBoundingClientRect(); r.push({ name: 'arrow', l: q.left, t: q.top, r: q.right, b: q.bottom }); } } return r; };
  const plates = lis.map((li, i) => {
    const a = li.querySelector('a'), box = a.getBoundingClientRect(), next = lis[i + 1] && lis[i + 1].getBoundingClientRect(), end = phone && next ? next.top : box.bottom, all = words(a), at = `plate ${i + 1}: `;
    for (const w of all) {
      if (w.l < box.left + 10 || w.r > box.right - 10 || w.t < box.top + 6 || w.b > end - 2) bad(at + `${w.name} leaves its plate or lies under the next one (${Math.round(w.b)} of ${Math.round(end)})`);
      for (const [x, y] of [[w.l + 1, w.t + 2], [w.r - 1, w.t + 2], [w.l + 1, w.b - 2], [w.r - 1, w.b - 2], [(w.l + w.r) / 2, (w.t + w.b) / 2]]) { const e = document.elementFromPoint(x, y); if (!e || e.closest('a') !== a) { bad(at + `${w.name} is covered at ${Math.round(x)},${Math.round(y)}`); break; } }
    }
    const rows = new Set(all.filter(w => w.name === 'title').map(w => Math.round(w.t))).size; if (phone && rows > 2) bad(at + `the title has ${rows} lines`);
    const c = a.querySelector('canvas'); let grains = 0; if (!c || c.width < 2) bad(at + 'no sign'); else {
      const q = c.getBoundingClientRect(), k = c.width / q.width, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, hit = {}; let edge = 0, l = 1e9, r = -1, t = 1e9, b = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { if (d[(y * c.width + x) * 4 + 3] < 20) continue; grains++; const X = q.left + x / k, Y = q.top + y / k; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); if (!x || !y || x === c.width - 1 || y === c.height - 1 || Y > end - 1) edge++; for (const w of all) if (X > w.l - air && X < w.r + air && Y > w.t - air + 2 && Y < w.b + air - 2) hit[w.name] = (hit[w.name] || 0) + 1; }
      if (grains < 300) bad(at + `the sign has only ${grains} px of ink`); if (edge) bad(at + `the sign is cut off (${edge} px)`); for (const n in hit) bad(at + `the sign lies on the ${n} (${hit[n]} px)`);
      li.sign = [Math.round(r - l), Math.round(b - t)]; if (Math.max(r - l, b - t) < (phone ? 66 : 92)) bad(at + `the sign is only ${li.sign.join(' x ')} px`);
    }
    if (end - box.top < 44) bad(at + 'less than 44 px to press');
    return { title: a.querySelector('b').textContent.trim(), lang: a.querySelector('b').lang, no: a.querySelector('.yr-no').innerText.trim(), href: a.href, sign: li.sign, high: Math.round(end - box.top), box: [box.left, box.top, box.right, box.bottom] };
  });
  for (const a of phone ? document.querySelectorAll('.yr-certs a') : []) {          // the plate with the ring comes to the front and may not lie on the words of the next one
    a.focus({ preventScroll: true }); if (!a.matches(':focus-visible') || getComputedStyle(a).outlineStyle === 'none') bad('no ring of the keyboard');
    for (const b of document.querySelectorAll('.yr-certs a')) for (const w of words(b)) { const e = document.elementFromPoint((w.l + w.r) / 2, w.t + 2); if (!e || e.closest('a') !== b) { bad(`with the ring on «${a.querySelector('b').textContent}» the ${w.name} of «${b.querySelector('b').textContent}» is covered`); break; } }
    a.blur();
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) bad('the page is wider than the window');
  return { out, plates };
}"""

WORDS = """() => [...document.querySelectorAll('.yr-certs li')].flatMap((li, i) => [...li.querySelectorAll('b, .yr-no, .yr-verify')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = [...g.getClientRects()].filter(r => r.width > 3 && r.height > 3), l = Math.min(...q.map(r => r.left)), t = Math.min(...q.map(r => r.top)); return { plate: i + 1, what: e.className || 'title', l, t, r: Math.max(...q.map(r => r.right)), b: Math.max(...q.map(r => r.bottom)) }; }))"""
PLACES = "() => { const u = document.querySelector('.yr-certs ul').getBoundingClientRect(); return [...document.querySelectorAll('.yr-certs li, .yr-certs a')].map(e => { const r = e.getBoundingClientRect(); return [r.left - u.left, r.top - u.top, r.width, r.height]; }); }"
RUNNING = "() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.target && a.effect.target.closest('.yr-certs')).length"


def lum(rgb):
    v = np.asarray(rgb, float) / 255
    v = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
    return v @ np.array([.2126, .7152, .0722])


async def pic(page, only=False):
    """the window, or only the certificates in it"""
    box = await page.evaluate("() => { const r = document.querySelector('.yr-certs ul').getBoundingClientRect(), y = Math.max(0, r.top - 12); return { x: 0, y, width: innerWidth, height: Math.min(innerHeight, r.bottom + 12) - y }; }") if only else None
    return np.asarray(Image.open(io.BytesIO(await page.screenshot(clip=box))).convert("RGB"))


async def visit(browser, base, path, width, theme="dark", motion=False, css="", js="", off=False, scale=1, height=None):
    phone = width < 700
    ctx = await browser.new_context(viewport={"width": width, "height": height or WIDTHS[width]}, device_scale_factor=scale, is_mobile=phone, has_touch=phone, reduced_motion="no-preference" if motion else "reduce")
    await ctx.add_init_script(f"try {{ localStorage.setItem('yk-motion', '{'off' if off else 'on'}') }} catch (e) {{}}")
    page = await ctx.new_page()
    page.errs = []
    page.on("pageerror", lambda e: page.errs.append(str(e)))
    await page.goto(f"{base}{path}?theme={theme}", wait_until="load")
    await page.evaluate("document.fonts.ready.then(() => 1)")
    if css:
        await page.add_style_tag(content=css)
    if js:
        await page.evaluate(js)
    return ctx, page


async def plates(browser, base, width, path, theme, css="", js=""):
    ctx, page = await visit(browser, base, path, width, theme, css=css, js=js, height=max(WIDTHS[width], 900))
    await page.evaluate(TOP)
    await page.wait_for_function(WHOLE, timeout=15000)
    await page.wait_for_timeout(350)
    got = await page.evaluate(PLATES, [AIR])
    out, ps = got["out"], got["plates"]
    if len(ps) != len(CERTS) or len(ps) != 5:
        out.append(f"{len(ps)} plates instead of 5")
    for i, (p, c) in enumerate(zip(ps, CERTS)):
        end = c["url"].rsplit("/", 1)[1]
        word = "Č. " if path == CS else "No. "
        if p["title"] != c["t"] or p["lang"] != "en":
            out.append(f"plate {i + 1}: title «{p['title']}» instead of «{c['t']}»")
        if p["href"] != c["url"]:
            out.append(f"plate {i + 1}: leads to {p['href']}")
        if p["no"].replace(" ", " ") != word + end:
            out.append(f"plate {i + 1}: number «{p['no']}» instead of «{word + end}»")
    out += [f"error in the page: {e}" for e in page.errs]
    await ctx.close()
    return out, f"signs {' '.join('%dx%d' % tuple(p['sign']) for p in ps if p['sign'])}, seen height {'/'.join(str(p['high']) for p in ps)}"


async def contrast(browser, base, width, path, theme, css=""):
    ctx, page = await visit(browser, base, path, width, theme, css=css, scale=2, height=1000)
    await page.evaluate(TOP)
    await page.wait_for_function(WHOLE, timeout=15000)
    await page.wait_for_timeout(300)
    words = await page.evaluate(WORDS)
    shown = await pic(page)
    hide = await page.add_style_tag(content=".yr-certs a :is(b, span, svg) { color: transparent !important; stroke: transparent !important; } .yr-certs canvas { visibility: hidden; }")
    grounds = [("at rest", await pic(page))]
    for what in ("title", "yr-no", "yr-verify"):          # the light of the pointer in the middle of each word
        await page.evaluate("""([ws]) => document.querySelectorAll('.yr-certs a').forEach((a, i) => { const r = a.getBoundingClientRect(), w = ws[i]; a.style.setProperty('--lx', (w.l + w.r) / 2 - r.left + 'px'); a.style.setProperty('--ly', (w.t + w.b) / 2 - r.top + 'px'); })""", [[w for w in words if w["what"] == what]])
        if what == "title":
            await page.add_style_tag(content=".yr-metal::after { opacity: 1 !important; transition: none !important; }")
        await page.wait_for_timeout(120)
        grounds.append((f"light on {what}", await pic(page)))
    await ctx.close()
    out, worst = [], (99, "")
    bright = theme == "dark"          # bright metal, dark words
    for w in words:
        cut = (slice(max(0, int(w["t"] * 2)), int(w["b"] * 2)), slice(max(0, int(w["l"] * 2)), int(w["r"] * 2)))
        ink = lum(shown[cut]).ravel()
        if not ink.size:
            out.append(f"plate {w['plate']} {w['what']}: not in the picture")
            continue
        ink = np.sort(ink)[8] if bright else np.sort(ink)[-9]          # the word itself: its fullest pixels
        for name, g in grounds:
            l = lum(g[cut])
            l = l.min() if bright else l.max()
            c = (max(l, ink) + .05) / (min(l, ink) + .05)
            worst = min(worst, (c, f"plate {w['plate']} {w['what']} {name}"))
            if c < NEED:
                out.append(f"plate {w['plate']} {w['what']} {name}: contrast {c:.1f}")
    return out, f"lowest contrast {worst[0]:.1f} ({worst[1]})"


async def still(page, out, what):
    """two pictures, half a second apart, a pointer over a plate in between: nothing may differ"""
    a = await pic(page, True)
    r = await page.evaluate("() => { const r = document.querySelectorAll('.yr-certs li')[1].getBoundingClientRect(); return [r.left + 40, r.top + 40]; }")
    n = await page.evaluate(RUNNING)
    await page.wait_for_timeout(500)
    b = await pic(page, True)
    if n or np.abs(a.astype(int) - b).max() > 2:
        out.append(f"{what}: something moves ({n} running, {int((np.abs(a.astype(int) - b).max(2) > 2).sum())} px differ)")
    before = await page.evaluate(PLACES)
    await page.mouse.move(*r)
    await page.mouse.move(r[0] + 30, r[1] + 30)
    await page.wait_for_timeout(400)
    if far(before, await page.evaluate(PLACES)) > .1:
        out.append(f"{what}: the plate moves under the pointer")


def far(a, b):
    return max(abs(x - y) for p, q in zip(a, b) for x, y in zip(p, q))


async def deal(browser, base, width, path=EN, css="", js=""):
    out = []
    ctx, page = await visit(browser, base, path, width, css=css)          # without motion: the places
    if await page.evaluate("() => !!document.querySelector('.is-pile')"):
        out.append("reduced motion: they wait as a pile")
    await page.evaluate(TOP)
    await page.wait_for_function(WHOLE, timeout=15000)
    await page.wait_for_timeout(300)
    rest = await page.evaluate(PLACES)
    await still(page, out, "reduced motion")
    await ctx.close()

    ctx, page = await visit(browser, base, path, width, css=css, off=True)          # paused on the page before
    await page.evaluate(TOP)
    await page.wait_for_timeout(500)
    if far(rest, await page.evaluate(PLACES)) > .5:
        out.append("paused before: the plates do not stand in their places")
    await still(page, out, "paused before")
    await ctx.close()

    ctx, page = await visit(browser, base, path, width, motion=True, css=css)          # the dealing
    if not await page.evaluate("() => !!document.querySelector('.is-pile')"):
        out.append("they do not wait as a pile")
    await page.evaluate("""() => { const log = window.dealt = { far: 0, light: 0, props: [], t: 0 }, li = [...document.querySelectorAll('.yr-certs li')], t0 = performance.now();
      (function look() { li.forEach(l => { const m = new DOMMatrix(getComputedStyle(l).transform); if (!document.querySelector('.is-pile')) log.far = Math.max(log.far, Math.hypot(m.e, m.f)); });
        document.getAnimations().forEach(a => { const e = a.effect; if (!e.target || !e.target.closest('.yr-certs')) return; if (e.pseudoElement === '::before' && !a.counted) { a.counted = 1; log.light++; } if (!(a instanceof CSSTransition)) e.getKeyframes().forEach(k => Object.keys(k).forEach(p => { if (!['offset', 'computedOffset', 'easing', 'composite', 'transform'].includes(p) && !log.props.includes(p)) log.props.push(p); })); });
        if (performance.now() - t0 < 6000) requestAnimationFrame(look); })(); }""")
    await page.evaluate(TOP)
    await page.wait_for_timeout(3600)
    log, now = await page.evaluate("() => window.dealt"), await page.evaluate(PLACES)
    if log["far"] < 60:
        out.append(f"the dealing: the plates came only from {log['far']:.0f} px")
    if log["light"] != 5:
        out.append(f"the band of light ran over {log['light']} plates")
    if log["props"]:
        out.append(f"moved with {log['props']}, not only transform")
    if far(rest, now) > .5:
        out.append(f"after the dealing a plate stands {far(rest, now):.1f} px beside its place")
    if not await page.evaluate("() => [...document.querySelectorAll('.yr-certs canvas')].length === 5 && [...document.querySelectorAll('.yr-certs canvas')].every(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n > 300; })"):
        out.append("after the dealing a sign is missing")
    out += [f"error in the page: {e}" for e in page.errs]
    await ctx.close()

    ctx, page = await visit(browser, base, path, width, motion=True, css=css)          # paused in the middle of it
    await page.evaluate(TOP)
    await page.wait_for_timeout(260)
    await page.evaluate("() => document.querySelector('.pause').click()")
    await page.wait_for_timeout(250)
    if far(rest, await page.evaluate(PLACES)) > .5:
        out.append("paused in the middle: the plates do not stand in their places at once")
    await still(page, out, "paused in the middle")
    await ctx.close()
    return out, f"came from {log['far']:.0f} px, end {far(rest, now):.2f} px from the place without motion"


HOLD = """(() => { let s = 1; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const make = document.createElement; document.createElement = function (t) { if (String(t).toLowerCase() === 'canvas') s = 4711; return make.apply(this, arguments); };
  let q = new Map(), id = 0, now = 1000; window.requestAnimationFrame = f => { q.set(++id, f); return id; }; window.cancelAnimationFrame = i => q.delete(i); window.stepped = n => { for (; n--;) { now += 16; const a = [...q.values()]; q = new Map(); a.forEach(f => f(now)); } }; })()"""
CANVAS = "() => [...document.querySelectorAll('.certs li')].map(l => { const c = l.querySelector('canvas'); return (c ? c.toDataURL() : 'none') + l.firstElementChild.style.cssText; })"


async def home_shots(browser, base, width, path, theme, edit=None, down=0):
    phone = width < 700
    ctx = await browser.new_context(viewport={"width": width, "height": WIDTHS[width]}, is_mobile=phone, has_touch=phone)
    await ctx.add_init_script(HOLD)
    if down:          # before the first layout: the browser keeps the part of a pixel on which a card was painted first, a style that comes later changes nothing in the picture
        await ctx.add_init_script("new MutationObserver((_, o) => { if (document.documentElement) { document.documentElement.style.paddingTop = '%.6fpx'; o.disconnect(); } }).observe(document, { childList: true })" % down)
    if edit:
        async def other(route):
            r = await route.fetch()
            text = await r.text()
            assert edit[0] in text, "the selftest does not find what it wants to break"
            await route.fulfill(response=r, body=text.replace(*edit))
        await ctx.route("**/js/home.js*", other)
    page = await ctx.new_page()
    await page.goto(f"{base}{path}?theme={theme}", wait_until="load")
    await page.evaluate("document.fonts.ready.then(() => 1)")
    for _ in range(12):
        await page.evaluate("stepped(4)")
        await page.wait_for_timeout(25)
    # as a person comes: the block is near first and gets its signs, then it is in the window. A jump right into it let the server's load decide what came first, the sign or its arrival (28.12: sign 3 at 390 px stood still in one of two runs of the same build)
    await page.evaluate("() => window.scrollTo({ top: document.querySelector('.certs').getBoundingClientRect().top + scrollY - innerHeight * 1.25, behavior: 'instant' })")
    await page.wait_for_function("() => document.querySelectorAll('.certs canvas').length === 5", timeout=15000, polling=100)
    for _ in range(2):          # twice: the pictures on the way load and move the block
        await page.evaluate("document.querySelector('.certs').scrollIntoView({ block: 'center', behavior: 'instant' })")
        await page.wait_for_timeout(1300)          # nothing is stepped here, so that every sign begins with the same picture
    out = []
    for n in (3, 12, 12, 40):
        await page.evaluate(f"stepped({n})")
        out.append(("gathering", await page.evaluate(CANVAS)))
    box = await page.evaluate("() => { const r = document.querySelector('.certs').getBoundingClientRect(); return { x: r.left, y: Math.max(0, r.top), width: r.width, height: Math.min(innerHeight - Math.max(0, r.top), r.height) }; }")
    out.append(("at rest, the picture", await page.screenshot(clip=box)))
    if not phone:
        for i in range(5):
            r = await page.evaluate(f"() => {{ const r = document.querySelectorAll('.certs li')[{i}].getBoundingClientRect(); return [r.left + r.width * .6, r.top + r.height * .5]; }}")
            await page.mouse.move(*r)
            await page.wait_for_timeout(30)
            await page.evaluate("stepped(30)")
            out.append((f"pointer on {i + 1}", await page.evaluate(CANVAS)))
    at = await page.evaluate("document.querySelector('.certs').getBoundingClientRect().top + scrollY")
    await ctx.close()
    return out, at


async def home(browser, base, old, width, path, theme, edit=None):
    (a, y), (b, z) = await asyncio.gather(home_shots(browser, old, width, path, theme), home_shots(browser, base, width, path, theme, edit))
    # a new block above (31.12: the words of people, 568.44 px high) moves this one by a part of a pixel, and the browser then sets «Verify» one pixel lower in its card. So the version before is looked at once more, moved by the same part: 1715 px differ without it, none with it
    if .01 < (z - y) % 1 < .99:
        a, y = await home_shots(browser, old, width, path, theme, down=(z - y) % 1)
        assert abs((z - y + .5) % 1 - .5) < .02, f"the two blocks stand on different parts of a pixel ({y:.3f}, {z:.3f})"
    out = []
    for (what, x), (_, y) in zip(a, b):
        if isinstance(x, bytes):
            p, q = (np.asarray(Image.open(io.BytesIO(v)).convert("RGB")).astype(int) for v in (x, y))
            if p.shape != q.shape or np.abs(p - q).max() > 0:
                out.append(f"home page, {what}: {'another size' if p.shape != q.shape else str(int((np.abs(p - q).max(2) > 0).sum())) + ' px differ'}")
        elif x != y:
            out.append(f"home page, {what}: {sum(u != v for u, v in zip(x, y))} of {len(x)} signs differ")
        elif any(v.startswith("none") for v in x):
            out.append(f"home page, {what}: no canvas to compare")
    return out, f"{len(a)} moments of five signs the same"


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("site")
    ap.add_argument("--part", default="plates,light,deal,home")
    ap.add_argument("--home", help="built folder of the version before, for the part home")
    ap.add_argument("--widths", help="only these, for the parts plates, light, deal and home")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    here = [int(w) for w in a.widths.split(",")] if a.widths else list(WIDTHS)
    base = a.site.rstrip("/") if a.site.startswith("http") else serve(a.site)
    old = serve(a.home) if a.home else None
    parts, jobs, t0 = a.part.split(","), [], time.time()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        if a.selftest:          # name, what has to be in the message, the call
            jobs = [("sign on the words", "the sign lies on", plates(browser, base, 1440, EN, "dark", css=".yr-sign { margin-top: -90px !important; }")),
                    ("covered in the wallet", "covered", plates(browser, base, 390, EN, "dark", css=".yr-certs li + li { margin-top: -80px !important; }")),
                    ("the ring covers the next title", "with the ring", plates(browser, base, 390, EN, "dark", css=".yr-certs a:focus-visible { height: 150px !important; }")),
                    ("wrong number and link", "number", plates(browser, base, 1440, CS, "light", js="() => { const a = document.querySelectorAll('.yr-certs a')[2]; a.querySelector('.yr-no').lastElementChild.textContent = '223n4396ve38'; a.href = 'https://example.org/'; }")),
                    ("a plate less", "4 plates", plates(browser, base, 768, EN, "dark", js="() => document.querySelector('.yr-certs li').remove()")),
                    ("grey words", "contrast", contrast(browser, base, 1440, EN, "dark", css=".yr-certs a { color: #555 !important; }")),
                    ("grey words on dark metal", "contrast", contrast(browser, base, 1440, EN, "light", css=".yr-certs a { color: #888 !important; }")),
                    ("movement that does not ask", "reduced motion: something moves", deal(browser, base, 1440, css="@keyframes wob { to { transform: translateX(9px) } } .yr-certs li:nth-child(2) { animation: wob .3s infinite alternate !important; }")),
                    ("beside its place", "beside its place", deal(browser, base, 390, css=".has-motion .yr-certs li:nth-child(3) { translate: 4px 0; }"))]
            if old:
                jobs.append(("one number of a sign changed", "signs differ", home(browser, base, old, 1440, "/", "dark", edit=("TILT = .46", "TILT = .47"))))
        else:
            if "plates" in parts:
                jobs += [(f"plates {w} {p} {t}", None, plates(browser, base, w, p, t)) for w in here for p, t in ((EN, "dark"), (CS, "light"))]
            if "light" in parts:
                jobs += [(f"light {w} {t}", None, contrast(browser, base, w, CS, t)) for w in (390, 768, 1440, 1920) if w in here for t in ("dark", "light")]
            if "deal" in parts:
                jobs += [(f"deal {w}", None, deal(browser, base, w)) for w in (390, 768, 1440) if w in here]
            if "home" in parts:
                if old:
                    jobs += [(f"home {w} {p} {t}", None, home(browser, base, old, w, p, t)) for w, p, t in ((1440, "/", "dark"), (1440, "/cs/", "light"), (390, "/", "dark")) if w in here]
                else:
                    print("home: not compared, --home <folder of the version before> is missing")
        gate, faults, blind = asyncio.Semaphore(4), 0, 0

        async def go(name, want, job):
            nonlocal faults, blind
            async with gate:
                try:
                    out, say = await job
                except Exception as e:
                    out, say = [f"broke off: {str(e).splitlines()[0][:160]}"], ""
            if a.selftest:
                hit = [o for o in out if want in o]
                blind += not hit
                print(f"  {'found' if hit else 'NOT FOUND'}: {name}: {(hit or out or ['nothing'])[0]}")
                return
            faults += len(out)
            print(f"  {'ok  ' if not out else 'FAIL'} {name}: {say}" + "".join(f"\n       {o}" for o in out[:12]))
        await asyncio.gather(*(go(*j) for j in jobs))
        await browser.close()
    print(f"{time.time() - t0:.0f} s")
    if a.selftest:
        print(f"SELFTEST {'OK' if not blind else 'BAD'}: {len(jobs) - blind} of {len(jobs)} faults found")
        return 1 if blind else 0
    print(f"C15 {'OK' if not faults and jobs else 'PROBLEMS'}: {len(jobs)} visits, {faults} faults")
    return 1 if faults or not jobs else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
