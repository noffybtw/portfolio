#!/usr/bin/env python3
"""check_g15.py <built folder | base url> [--only cards,life,filter,motion] [--width 390,768,1440,1920] [--selftest]: the gallery of /projects/, EN and CS.

cards   26 projects in both languages, each with a name, a line, a link that answers and a picture with at least as many pixels of its own as it shows (at scale 3 two thirds are enough); up to 600 px every small card shows its close-up (-m.webp) and above that none does; how far down the first picture begins; nothing wider than the window
life    never two drawings at once, in 25 s of the first screen both cards have played; the pointer goes first, a small card plays under it and stops without it; on a phone the small ones play from left to right, the drawing as the same close-up as the picture under it; nothing plays with reduced motion, "Pause motion" or a visitor who saves data
filter  every filter shows the number that stands beside it and says it, no empty half at the end of a group, every large one fills its place after the glide, the line of filters does not move, the one that is pressed is in the window, a step back from a project keeps the choice, and so does its link «All projects»
motion  the order of the keyboard is the order of reading, the focus is seen; the first two cards rise and nobody is hidden meanwhile; without JS everything stands there
--selftest breaks the page on purpose and has to report each fault. All of it goes through one browser: tmp/pf7/build/slot.sh. 1920 = his window, 1920x907 with a scrollbar that takes its 15 px."""
import argparse, asyncio, functools, http.server, os, pathlib, re, sys, threading, time, urllib.request
from playwright.async_api import async_playwright

PORT, SIZES = int(os.environ.get("PORT15", 8801)), {390: (390, 844, 3), 768: (768, 1024, 2), 1440: (1440, 900, 1), 1920: (1920, 907, 1)}
TOP = {390: 430, 1440: 400, 1920: 400}
SPY = """window.G15 = { most: 0, seen: [], rose: [] }; addEventListener('animationstart', e => { if (e.target.matches('.pp-big > li')) G15.rose.push([e.target.dataset.slug, e.animationName, +getComputedStyle(e.target).opacity]); }, true); setInterval(() => { const now = [...document.querySelectorAll('.pp-card')].filter(l => { const s = (l.querySelector('.pp-in') || l).sc; return s && s.runs && !s.runs.back; }).map(l => l.dataset.slug); G15.now = now; G15.most = Math.max(G15.most, now.length); now.forEach(s => { if (G15.seen[G15.seen.length - 1] !== s) G15.seen.push(s); }); }, 40);"""
CARDS = """() => ({ wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, cards: [...document.querySelectorAll('.pp-card')].map(l => { const i = l.querySelector('img'), r = i.getBoundingClientRect(), m = /-(\\d+)\\.webp/.exec(i.currentSrc); return { slug: l.dataset.slug, name: l.querySelector('h2, h3').textContent.trim(), line: l.querySelector('.pp-what, .pp-line').textContent.trim(), href: l.querySelector('a').href, small: !!l.closest('.pp-small'), close: /-m\\.webp/.test(i.currentSrc), own: !i.complete || !i.naturalWidth ? 0 : m ? +m[1] : /-m\\.webp/.test(i.currentSrc) ? i.naturalWidth : 0, shown: r.width * devicePixelRatio }; }) })"""
LOOK = """() => { const vis = q => [...document.querySelectorAll(q)].filter(l => !l.hidden && l.getClientRects().length), R = e => e.getBoundingClientRect(), W = q => R(document.querySelector(q)), big = vis('.pp-big > li'), small = vis('.pp-small > li'), b = document.querySelector('.pp-filters [aria-pressed=true]');
  return { n: vis('.pp-card').length, says: +(/\\d+$/.exec(document.querySelector('[data-shown]').textContent) || [-1])[0], button: +b.querySelector('small').textContent, strip: W('.pp-filters').top, y: scrollY, big: big.length, small: small.length, holes: [W('.pp-big').right - Math.max(...big.slice(-1).map(l => R(l).right)), W('.pp-small').right - R(small[small.length - 1]).right].map(Math.round),
    pressed: R(b).left >= -1 && R(b).right <= innerWidth + 1, step: big.length > 1 ? Math.round(big[1].offsetTop - big[0].offsetTop) : 0, more: vis('.pp-more').length, shut: big.filter(l => R(l).top < innerHeight * .5 && R(l.querySelector('.pp-frame')).width < l.querySelector('.pp-frame').offsetWidth - 1).map(l => l.dataset.slug) }; }"""


class T:
    def __init__(self, base, browser, fault=None): self.base, self.browser, self.fault, self.bad, self.n, self.hit = base, browser, fault, [], 0, False
    async def new(self, path, w, wait=0, **more):
        W, H, dpr = SIZES[w]; touch = w < 1000
        ctx = await self.browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch, **more); init = more.get("java_script_enabled", True)
        if init: await ctx.add_init_script(SPY)
        if self.fault:
            async def spoil(route):
                try: r = await route.fetch(); b = await r.text(); self.hit = self.hit or self.fault[0] in b; await route.fulfill(response=r, body=b.replace(*self.fault[:2]))
                except Exception: pass          # the page is closed already
            await ctx.route(re.compile(r"/(projects/|js/.*|css/.*)(\?.*)?$"), spoil)
        pg = await ctx.new_page(); pg.set_default_timeout(15000); pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}"))
        await pg.goto(self.base + path, wait_until="load"); await pg.wait_for_timeout(wait); return pg
    def ok(self, good, what):
        self.n += 1
        if not good: self.bad.append(what)
        if not self.fault: print("  ok  " if good else "  BAD ", what[:330], flush=True)
        return good


async def cards(t, w, lang):
    pre = "/cs" if lang == "cs" else ""; pg = await t.new(f"{pre}/projects/", w, 1000); n = f"{w} {lang}"
    top = await pg.evaluate("Math.round(document.querySelector('.pp-big .pp-frame')?.getBoundingClientRect().top ?? 9999)"); t.ok(w not in TOP or top <= TOP[w], f"{n}: the first picture begins at {top} px")
    # 29.12.2026: from 601 px up the headline is one line, as wide as the pictures under it, on a phone two lines
    wide, lines = await pg.evaluate("() => { const r = document.createRange(), h = document.querySelector('.pp h1'); r.selectNodeContents(h); return [r.getBoundingClientRect().width / document.querySelector('.pp-big').getBoundingClientRect().width, new Set([...r.getClientRects()].map(q => Math.round(q.top))).size]; }")
    t.ok(lines == (1 if w > 600 else 2) and (w <= 600 or .975 < wide <= 1.001), f"{n}: the headline is {wide:.3f} of the pictures wide, {lines} lines")
    for y in range(0, 14000, 700): await pg.evaluate("y => window.scrollTo({ top: y, behavior: 'instant' })", y); await pg.wait_for_timeout(60)
    try: await pg.wait_for_function("[...document.querySelectorAll('.pp-card img')].every(i => i.complete)", timeout=6000)
    except Exception: pass
    v = await pg.evaluate(CARDS); c = v["cards"]; soft = [f"{x['slug']} {x['own']} for {x['shown']:.0f}" for x in c if x["own"] < x["shown"] * (2 / 3 if SIZES[w][2] == 3 else 1) - 1]
    if SIZES[w][2] == 2: soft = [x for x in soft if not x.split()[1] == "1280"]          # more than 1280 there is not
    t.ok(len(c) == 26 and len({x["href"] for x in c}) == 26 and all(x["name"] and x["line"] for x in c), f"{n}: {len(c)} projects, {len({x['href'] for x in c})} links, without a name or a line {[x['slug'] for x in c if not (x['name'] and x['line'])]}")
    t.ok(c and not soft, f"{n}: pictures with too few pixels: {soft[:4]}"); t.ok(v["wide"] <= 0, f"{n}: wider than the window by {v['wide']} px")
    near = [x["slug"] for x in c if x["small"] and not (x["close"] and x["own"] >= 3 * 168 * 2 / 3)] if w <= 600 else [x["slug"] for x in c if x["close"]]
    t.ok(c and not near, f"{n}: {len(near)} cards with the wrong picture for this width, close-up up to 600 px only: {near[:4]}")
    def answers(u):
        try: return urllib.request.urlopen(u, timeout=8).status == 200
        except Exception: return False
    dead = [x["href"] for x in c if f"{pre}/work/" not in x["href"] or not await asyncio.to_thread(answers, x["href"])]; t.ok(not dead, f"{n}: links that lead nowhere: {dead[:3]}"); await pg.context.close()


async def quiet(t, w, how):
    pg = await t.new("/projects/", w, **({"reduced_motion": "reduce"} if how == "reduced motion" else {}))
    if how == "saved data": await pg.context.add_init_script("Object.defineProperty(navigator, 'connection', { value: { saveData: true } })"); await pg.reload()
    if how == "Pause motion":
        try: await pg.wait_for_function("G15.now && G15.now.length", timeout=15000)
        except Exception: pass
        await pg.evaluate("document.querySelector('.ft-set .pause').click()"); await pg.wait_for_timeout(120); await pg.evaluate("G15.seen = []; G15.most = 0")
    if w > 1000 and how != "saved data": r = await pg.locator(".pp-big a").nth(1).bounding_box(); await pg.mouse.move(r["x"] + 200, r["y"] + 60, steps=4)
    await pg.wait_for_timeout(6500); s = await pg.evaluate("G15.seen"); t.ok(not s, f"{w}, {how}: nothing plays {s}"); await pg.context.close()


async def life(t, w, lang):
    async def watch():
        pg = await t.new(f"{'/cs' if lang == 'cs' else ''}/projects/", w); await pg.wait_for_timeout(25000); v = await pg.evaluate("G15"); want = {"nick", "subtitle-translator"} if w > 760 else {"nick"}
        t.ok(v["most"] == 1 and want <= set(v["seen"]), f"{w} {lang}: 25 s of the first screen: at most {v['most']} at once, {v['seen']}"); await pg.context.close()
    async def point():
        pg = await t.new("/projects/", w)
        async def plays(q, i, what):
            r = await pg.locator(q).nth(i).bounding_box(); s = await pg.locator(q).nth(i).evaluate("a => a.closest('li').dataset.slug"); await pg.mouse.move(r["x"] + r["width"] / 2, r["y"] + 90, steps=5); t0 = time.time()
            try: await pg.wait_for_function("s => G15.now && G15.now.length === 1 && G15.now[0] === s", arg=s, timeout=5000); good = True
            except Exception: good = False
            t.ok(good, f"{w}: {what} under the pointer plays at once ({s}, {time.time() - t0:.1f} s)")
        await pg.wait_for_function("G15.now && G15.now.length || performance.now() > 9000", timeout=15000); await plays(".pp-big a", 1, "a large one"); await pg.wait_for_timeout(400)
        t.ok(await pg.locator(".pp-go").nth(1).evaluate("e => getComputedStyle(e).opacity") == "1", f"{w}: the words «See how it works» come up under the pointer")
        await pg.evaluate("document.querySelector('.pp-small li:nth-child(4)').scrollIntoView({ block: 'center', behavior: 'instant' })"); await pg.wait_for_timeout(500); await plays(".pp-small a", 4, "a small one"); await pg.mouse.move(3, 3); await pg.wait_for_timeout(900)
        t.ok(not await pg.evaluate("G15.now.length") and await pg.evaluate("G15.most") <= 1, f"{w}: it stops without the pointer, never two at once"); await pg.context.close()
    async def thumb():
        pg = await t.new("/projects/", w, 300); await pg.evaluate("document.querySelector('.pp-small li:nth-child(5) .pp-frame').scrollIntoView({ block: 'center', behavior: 'instant' }); G15.seen = []"); two = await pg.evaluate("[4, 5].map(i => document.querySelectorAll('.pp-small li')[i].dataset.slug)")
        await pg.evaluate("""() => { G15.zoom = {}; setInterval(() => document.querySelectorAll('.pp-small .pic-sc.on').forEach(s => { const own = s.shadowRoot.querySelector('.pc > div[style*="--zc"]'); G15.zoom[s.closest('li').dataset.slug] = [s.getBoundingClientRect().width / s.parentElement.getBoundingClientRect().width, own ? getComputedStyle(own).display : 'window']; }), 100); }""")
        await pg.wait_for_timeout(11000); v = await pg.evaluate("G15"); s = [x for x in v["seen"] if x in two]; t.ok(s == two and v["most"] == 1, f"{w}: the small ones in the middle play once, left, then right: {v['seen']}")
        z = [v["zoom"].get(x) for x in two]; t.ok(all(z) and min(q[0] for q in z) > 1.7 and [q[1] for q in z] == ["window", "contents"], f"{w}: left, then right: each drawing plays as its close-up {z}"); await pg.context.close()
    jobs = {"of the first screen": watch, "nothing plays": lambda: quiet(t, w, "reduced motion"), "Pause motion": lambda: quiet(t, w, "Pause motion"), "saved data": lambda: quiet(t, w, "saved data"), "under the pointer" if w > 1000 else "left, then right": point if w > 1000 else thumb}
    await asyncio.gather(*[job() for what, job in jobs.items() if not t.fault or t.fault[4] == what])          # a planted fault is looked for by the part that has to see it


async def filters(t, w, lang):
    pg = await t.new(f"{'/cs' if lang == 'cs' else ''}/projects/", w, 1200); await pg.evaluate("window.scrollTo({ top: 120, behavior: 'instant' })"); await pg.wait_for_timeout(200); total = 0; n = f"{w} {lang}"
    for i in (1, 2, 3, 4, 0):
        a = await pg.evaluate(LOOK); await pg.evaluate("i => document.querySelectorAll('.pp-filters button')[i].click()", i); m = await pg.evaluate(LOOK); await pg.wait_for_timeout(1100); b = await pg.evaluate(LOOK); total += b["n"] if i else 0
        t.ok(b["n"] == b["button"] == b["says"] and b["more"] == (i == 0), f"{n}, filter {i}: {b['n']} shown, {b['button']} beside the word, {b['says']} said, the second heading {b['more']}")
        t.ok(a["y"] == m["y"] == b["y"] and abs(a["strip"] - m["strip"]) < 1 and abs(a["strip"] - b["strip"]) < 1, f"{n}, filter {i}: the line of filters {a['strip']:.0f} -> {b['strip']:.0f}, the page {a['y']:.0f} -> {b['y']:.0f}"); t.ok(b["pressed"], f"{n}, filter {i}: the pressed one is in the window")
        t.ok(max(map(abs, b["holes"])) <= 2, f"{n}, filter {i}: free at the end of the groups {b['holes']} px, {b['big']} large and {b['small']} small"); t.ok(w < 1001 or not b["step"], f"{n}, filter {i}: the second picture begins {b['step']} px beside the line of the first")
        t.ok(not b["shut"], f"{n}, filter {i}: large ones that stay smaller than their place {b['shut']}")
    t.ok(total == 26, f"{n}: the four filters show {total} projects together")
    await pg.evaluate("document.querySelectorAll('.pp-filters button')[1].click()"); await pg.wait_for_timeout(700); await pg.evaluate("document.querySelector('.pp-small li:not([hidden]) a').click()"); await pg.wait_for_url("**/work/**"); await pg.go_back(); await pg.wait_for_url("**/projects/"); await pg.wait_for_timeout(500)
    t.ok(await pg.evaluate("document.querySelectorAll('.pp-filters button')[1].getAttribute('aria-pressed') === 'true' && [...document.querySelectorAll('.pp-card')].filter(l => !l.hidden).length === 8"), f"{n}: a step back from a project keeps the filter")
    y = await pg.evaluate("() => { document.querySelector('.pp-small li:not([hidden]) a').scrollIntoView({ block: 'center', behavior: 'instant' }); return scrollY; }"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('.pp-small li:not([hidden]) a').click()"); await pg.wait_for_url("**/work/**"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('.c-back').click()"); await pg.wait_for_timeout(1500)
    v = await pg.evaluate("[location.pathname, Math.round(scrollY), document.querySelectorAll('.pp-filters button')[1] && document.querySelectorAll('.pp-filters button')[1].getAttribute('aria-pressed')]"); t.ok(v[0].endswith("/projects/") and abs(v[1] - y) < 40 and v[2] == "true", f"{n}: «All projects» leads back to the gallery, to the same place with the same filter: {v}, it was {y:.0f}"); await pg.context.close()


async def motion(t, w, lang):
    url = f"{'/cs' if lang == 'cs' else ''}/projects/"; n = f"{w} {lang}"; pg = await t.new(url, w)
    await pg.wait_for_timeout(1000); v = await pg.evaluate("G15.rose"); t.ok(v == [["nick", "pp-rise", 1], ["subtitle-translator", "pp-rise", 1]], f"{n}: the first two rise and are seen at once: {v}")
    await pg.evaluate("document.querySelector('.pp-filters button').focus()"); seen, dim = [], []
    for _ in range(40):
        await pg.keyboard.press("Tab"); await pg.wait_for_timeout(20); look = "() => { const e = document.activeElement, l = e.closest('.pp-card, .pp-yours'), c = getComputedStyle(e), g = e.querySelector('.pp-go'); return [l && (l.dataset.slug || 'yours'), c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 && (!g || +getComputedStyle(g).opacity > .95), !!e.closest('.pp-filters')]; }"; v = await pg.evaluate(look)
        for _ in range(15):
            if not v[0] or v[1]: break
            await pg.wait_for_timeout(100); v = await pg.evaluate(look)          # the words on the picture need .18 s
        if v[0]: seen.append(v[0]); dim += [] if v[1] else [v[0]]
        elif not v[2]: break
    order = await pg.evaluate("""() => { const at = l => { const a = l.offsetTop - (parseFloat(getComputedStyle(l).top) || 0); return [l.closest('.pp-small') ? 1 : 0, a, l.offsetLeft]; }; return [...document.querySelectorAll('.pp-card, .pp-yours')].map(l => [l.dataset.slug || 'yours', at(l)]).sort((x, y) => x[1][0] - y[1][0] || (Math.abs(x[1][1] - y[1][1]) > 2 ? x[1][1] - y[1][1] : x[1][2] - y[1][2])).map(x => x[0]); }""")
    t.ok(len(seen) == 27 and seen == order, f"{n}: {len(seen)} cards by keyboard in the order of reading" + ("" if seen == order else f": {seen[:8]} for {order[:8]}")); t.ok(not dim, f"{n}: the focus is not seen on {dim[:4]}"); await pg.context.close()
    pg = await t.new(url, w, 300, java_script_enabled=False); v = await pg.evaluate("[[...document.querySelectorAll('.pp-card')].filter(l => l.getClientRects().length && getComputedStyle(l).opacity === '1').length, document.querySelector('.pp-filters').getClientRects().length]"); t.ok(v == [26, 0], f"{n}: without JS {v[0]} cards, the filters {v[1]}"); await pg.context.close()


PARTS = {"cards": cards, "life": life, "filter": filters, "motion": motion}
CASES = {"cards": [(390, "cs"), (768, "en"), (1440, "en"), (1920, "cs")], "life": [(1440, "en"), (390, "cs")], "filter": [(390, "cs"), (768, "en"), (1440, "cs"), (1920, "en")], "motion": [(390, "en"), (1440, "cs")]}
FAULTS = [  # what is replaced, with what, the part, its width, what has to be said
    ('<source media="(max-width: 600px)"', '<source media="(max-width: 9px)"', "cards", 390, "wrong picture"), ("--m-zm:", "--m-no:", "life", 390, "left, then right"),
    ('(min-width: 761px) 52vw', '(min-width: 761px) 12vw', "cards", 1920, "too few pixels"), (".pp-top { padding-block: 26px 0;", ".pp-top { padding-block: 180px 0;", "cards", 1440, "begins at"), ("font-size: calc(100cqw / var(--em)); white-space: nowrap;", "font-size: calc(100cqw / 17);", "cards", 1440, "the headline is"), ('<li class="pp-card" data-group="quality"', '<li class="pp-gone" data-group="quality"', "cards", 1440, "projects,"), ('/work/nick/"', '/work/nobody/"', "cards", 1440, "lead nowhere"),
    ("YK.scene(c.box, c.tpl);", "large.slice(0, 2).forEach(function (c) { if (c.tpl) YK.scene(c.box, c.tpl); });", "life", 1440, "of the first screen"), ("function after(list) { return", "function after(list) { return list[1]; return", "life", 1440, "of the first screen"), ('return !reduce.matches && !d.classList.contains("motion-off") && !document.hidden;', "return true;", "life", 1440, "nothing plays"), ("if (at) return at.tpl ? at : null;", "", "life", 1440, "under the pointer"), ("navigator.connection.saveData", "false", "life", 1440, "saved data"), ("small[0].once = true;", "", "life", 390, "left, then right"),
    ("if (performance.now() < end) requestAnimationFrame(open);", "", "filter", 1440, "stay smaller"),
    ("back.href = all;", "return;", "filter", 1440, "leads back to the gallery"), ("e.preventDefault(); history.back();", "", "filter", 1440, "leads back to the gallery"),
    ("c.li.hidden = id !==", "c.li.hidden = c.i > 3 && id !==", "filter", 1440, "shown,"), (".pp-big > li:nth-child(odd of :not([hidden])):nth-last-child(1 of :not([hidden])) { grid-column: 1 / -1; }", "", "filter", 1440, "free at the end"), (".is-cut .pp-rest {", ".is-cut .pp-head { padding-bottom: 30px; } .is-cut .pp-rest {", "filter", 1440, "the line of filters"), (".pp-big > li { position: relative; }", ".pp-big > li { position: relative; } .pp-big > li:nth-child(even) { top: 60px; }", "filter", 1440, "beside the line"), ("strip.scrollTo(", "0 && strip.scrollTo(", "filter", 390, "in the window"), ("filter: id })", "other: id })", "filter", 1440, "step back"),
    (".pp-big > li { position: relative; }", ".pp-big > li { position: relative; } .pp-big > li:nth-child(4) { order: -1; }", "motion", 1440, "order of reading"), ("a:focus-visible .pp-go {", "a:focus-visible .pp-no {", "motion", 1440, "not seen"), ("@keyframes pp-rise { from {", "@keyframes pp-rise { from { opacity: 0;", "motion", 1440, "are seen at once"), ("html:not(.js) .pp-filters { display: none; }", ".js .pp-filters {}", "motion", 1440, "without JS")]


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("where"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", default="390,768,1440,1920"); ap.add_argument("--selftest", action="store_true"); a = ap.parse_args(); base = a.where.rstrip("/")
    if "://" not in base:
        class H(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *x): pass
            def copyfile(self, *x):
                try: super().copyfile(*x)
                except OSError: pass          # the page is closed already
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(H, directory=str(pathlib.Path(base).resolve()))); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f"http://127.0.0.1:{PORT}"
    only, widths = a.only.split(","), [int(x) for x in a.width.split(",")]; bad = 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(ignore_default_args=["--hide-scrollbars"])
        if a.selftest:
            gate = asyncio.Semaphore(3)
            async def one(f):
                async with gate:
                    t = T(base, b, f)
                    try: await PARTS[f[2]](t, f[3], "en")
                    except Exception as e: t.bad.append(f"the check stops: {str(e)[:90]}")
                    said = [x for x in t.bad if f[4] in x]; print("  found" if said and t.hit else "  MISSED" if t.hit else "  NOT PLANTED", f[2], f[0][:50], "|", (said or t.bad or [""])[0][:150], flush=True); return bool(said and t.hit)
            r = await asyncio.gather(*[one(f) for f in FAULTS if f[2] in only]); bad = r.count(False); print(f"check_g15 selftest: {r.count(True)} of {len(r)} faults found")
        else:
            for part in only:
                async def one(w, lang):
                    t = T(base, b)
                    try: await PARTS[part](t, w, lang)
                    except Exception as e: t.ok(False, f"{part} {w} {lang}: the check stops: {str(e)[:160]}")
                    return len(t.bad)
                bad += sum(await asyncio.gather(*[one(*c) for c in CASES[part] if c[0] in widths]))
            print(f"check_g15: {bad} failed" if bad else "check_g15: all good")
        await b.close()
    sys.exit(1 if bad else 0)

if __name__ == "__main__": asyncio.run(main())
