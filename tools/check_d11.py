"""check_d11.py <base-url> [--only files,rows,scene,smooth,more,phone,case,still] [--selftest] [--shots DIR]: the list of projects and its pictures, version 11.
  files   26 projects, a picture of its own for each in two sizes, neighbours in the list never on the same colour, no address of a picture fails
  rows    at 1440 px, English and Czech: the row fills from the side the pointer comes from and empties to the side it leaves, the large picture is the one of the row, stands
          wholly on the screen and never jumps; the Tab key does the same; the words on the filled row keep a contrast of 4.5
  scene   the drawing laid over the photograph looks the same at its first moment (26 pages), every movement ends within 3 s and leaves the photograph
  smooth  the page of the ETF project glides: measured with a trace while it runs, under 1 % of the pictures come later than 20 ms, no step stands still or jumps
  more    See all opens without moving a row, the filters show their group, Show fewer closes, the address ?list= lands on its row
  phone   390 and 360 px: the picture stands in the row, plays once when it rests in the middle, nothing is wider than the screen
  case    the page of a project shows the same picture large, the drawing plays by itself and again under the pointer
  still   reduced motion, Pause motion and no JavaScript: every row and picture there, nothing moves
--selftest breaks one thing per part in the browser: every part has to fail. Last line: D11 OK n checks or D11 PROBLEMS n."""
import argparse, asyncio, colorsys, io, os, pathlib, re
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SLUGS = sorted(f.stem for f in (ROOT / "content/projects").glob("*.json"))
BREAK = {"files": (r"\.html|/$", re.compile(r"list/(\S+?)-640\."), "list/none-640."), "rows": (r"\.js", 'a.classList.add("fill")', "0"), "scene": (r"/work/.*", "animation:pc-m 1.7s", "animation:pc-m 7s"),
         "smooth": (r"/work/.*", "@keyframes pc-glide{", "@keyframes pc-glide{0%{animation-timing-function:steps(12)}"), "more": (r"\.js", "window.scrollBy({ top: rows[0]", "0 && window.scrollBy({ top: rows[0]"),
         "phone": (r"\.css", ".rows a { display: block;", ".rows a { display: block; width: 460px;"), "case": (r"\.js", "setTimeout(YK.scene, 700", "setTimeout(String, 700"), "still": (r"\.js", "!YK.motionOn() || !box.animate", "!box.animate")}
LIST = "document.querySelector('.later')?.classList.remove('later')"
PIC = "(() => { const d = [...document.querySelectorAll('.lk > div')], b = document.querySelector('.lk').getBoundingClientRect(); return { n: d.length, src: d.map(e => e.querySelector('img').currentSrc.split('/').pop()), top: b.top, bottom: innerHeight - b.bottom } })()"


class Part:
    def __init__(self, base, browser, name, broken, shots):
        self.base, self.browser, self.name, self.broken, self.shots, self.n, self.bad = base, browser, name, broken, shots, 0, []

    async def new(self, path="/", w=1440, h=900, **more):
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, has_touch=w < 900, is_mobile=w < 900, **more)
        if self.broken:
            where, a, b = BREAK[self.name]

            async def spoil(route):
                r = await route.fetch(); t = await r.text(); t = a.sub(b, t) if hasattr(a, "sub") else t.replace(a, b)
                await route.fulfill(response=r, body=t, headers={**r.headers, "content-security-policy": ""})
            await ctx.route(re.compile(rf"^[^?]*({where})(\?|$)"), spoil)
        pg = await ctx.new_page(); pg.set_default_timeout(30000)
        pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}"))
        pg.on("response", lambda r: r.status >= 400 and "/list/" in r.url and self.ok(False, f"{r.status} {r.url}"))
        await pg.goto(self.base + path); await pg.evaluate("document.fonts.ready.then(() => 1)")
        return pg

    async def to(self, pg, sel, at=.2):
        await pg.evaluate(LIST); await pg.evaluate("([s, a]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * a, behavior: 'instant' })", [sel, at]); await pg.wait_for_timeout(900)

    def ok(self, good, what):
        self.n += 1
        if not good: self.bad.append(what); print(f"  FAIL {self.name}: {what}", flush=True)

    async def until(self, pg, js, what, ms=8000):
        try: await pg.wait_for_function(js, timeout=ms); self.ok(True, what)
        except Exception: self.ok(False, what)

    async def shot(self, pg, name):
        if self.shots: await pg.screenshot(path=f"{self.shots}/{name}.jpg", type="jpeg", quality=80)


def hue(path):
    """the hue of the ground, read at the upper right where the light stands and at the lower left"""
    a = np.asarray(Image.open(path).convert("RGB"), float) / 255
    return colorsys.rgb_to_hsv(*a[4:12, 8:40].mean((0, 1)))[0] * 360


async def files(t):
    pg = await t.new()
    rows = await pg.evaluate("[...document.querySelectorAll('.rows li')].map(li => ({ s: li.dataset.slug, set: li.querySelector('img').srcset, say: li.querySelector('.say').textContent.trim() }))")
    t.ok(sorted(r["s"] for r in rows) == SLUGS, f"{len(rows)} rows for {len(SLUGS)} projects")
    seen, hues = set(), []
    for r in rows:
        t.ok(len(r["say"]) > 10 and len(r["say"]) < 72, f"{r['s']}: its line has {len(r['say'])} letters")
        for w, h in ((640, 400), (1280, 800)):
            f = ROOT / f"site/assets/list/{r['s']}-{w}.webp"; t.ok(f"/{r['s']}-{w}." in r["set"], f"{r['s']}: the row does not name its {w} px picture")
            t.ok(f.is_file() and Image.open(f).size == (w, h) and f.stat().st_size < (134e3 if w == 1280 else 47e3), f"{f.name} is missing, too heavy or has another size")
        seen.add(f.read_bytes()); hues.append((r["s"], hue(f)))
    t.ok(len(seen) == len(SLUGS), "two projects share a picture")
    for (a, x), (b, y) in zip(hues, hues[1:]):
        d = abs(x - y); t.ok(min(d, 360 - d) >= 18, f"{a} and {b} stand on the same colour, {x:.0f} and {y:.0f}")


async def rows(t):
    fill = "n => { const a = document.querySelectorAll('.rows a')[n], m = new DOMMatrix(getComputedStyle(a, '::before').transform); return m.f / a.offsetHeight }"
    for lang in ("/", "/cs/"):
        pg = await t.new(lang); await t.to(pg, ".rows"); await pg.mouse.move(10, 880)
        await t.until(pg, "document.querySelectorAll('.lk > div').length === 1", "no picture beside the list at first")
        box = await pg.evaluate("[...document.querySelectorAll('.rows li')].slice(0, 5).map(li => { const r = li.getBoundingClientRect(); return [r.left + 260, r.top, r.bottom, li.dataset.slug] })")
        for n, side in ((1, -1), (2, -1), (3, -1), (2, 1), (1, 1)):
            x, top, bottom, slug = box[n]; y0, y1 = (top - 1, top + 12) if side < 0 else (bottom + 1, bottom - 12)
            await pg.mouse.move(x - 250 if n == 1 and side < 0 else x, y0); await pg.mouse.move(x, y1)
            part = await pg.evaluate(f"new Promise(ok => {{ const f = {fill}, all = []; (function on() {{ const v = f({n}); if (Math.abs(v) > .01 && Math.abs(v) < 1) return ok(v); if (all.push(v) > 40) return ok(v); requestAnimationFrame(on) }})() }})")
            t.ok(part * side > 0 or abs(part) < .01 and t.name == "", f"{lang} row {n + 1} fills from the wrong side: {part:.2f}, the pointer came from {side}")
            await t.until(pg, f"Math.abs(({fill})({n})) < .01", f"row {n + 1} does not fill")
            await t.until(pg, f"(p => p.n === 1 && p.src[0].startsWith('{slug}-') && p.src[0].includes('1280'))({PIC})", f"{lang} the picture beside row {n + 1} is not its own")
            if (n, side) in ((1, -1), (2, -1)): await t.until(pg, "(e => e && e.sc && e.sc.classList.contains('on'))(document.querySelector('.lk > div'))", f"{lang} the large picture of row {n + 1} does not move")
            await pg.wait_for_timeout(500); p = await pg.evaluate(PIC)
            t.ok(p["top"] > 70 and p["bottom"] >= 12, f"the picture of row {n + 1} leaves the screen: {p}")
            c = await pg.evaluate("n => { const a = document.querySelectorAll('.rows a')[n], l = s => { const v = s.match(/[\\d.]+/g).slice(0, 3).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] }, g = l(getComputedStyle(a, '::before').backgroundColor); return Math.min(...['b', '.say'].map(s => { const f = l(getComputedStyle(a.querySelector(s)).color); return (Math.max(f, g) + .05) / (Math.min(f, g) + .05) })) }", n)
            t.ok(c >= 4.5, f"the words of the filled row have a contrast of {c:.1f}")
        await t.shot(pg, "rows-" + ("cs" if "cs" in lang else "en"))
        x, top, _, slug = await pg.evaluate("(li => { const r = li.getBoundingClientRect(); return [r.left + 260, r.top, r.bottom, li.dataset.slug] })(document.querySelector('.rows [data-slug=etf-landing]'))")
        await pg.mouse.move(x, 300); await pg.mouse.wheel(0, top - 400); await pg.wait_for_timeout(700); await pg.hover(".rows [data-slug=etf-landing] a")
        glide = "(g => g ? new DOMMatrix(getComputedStyle(g).transform).f : 0)(document.querySelector('.lk > div:last-child').sc?.shadowRoot.querySelector('.glide'))"
        await t.until(pg, f"{glide} < -200", f"{lang} the page of the ETF row does not glide", 9000); await t.shot(pg, "glide-" + ("cs" if "cs" in lang else "en"))
        await pg.mouse.move(700, 20); await t.until(pg, "!document.querySelector('.lk .pic-sc.on')", f"{lang} the page of the ETF row does not come back")
        await t.to(pg, ".rows"); box = await pg.evaluate("[...document.querySelectorAll('.rows li')].slice(0, 5).map(li => { const r = li.getBoundingClientRect(); return [r.left + 260, r.top, r.bottom, li.dataset.slug] })")
        x, top, bottom, _ = box[1]; await pg.mouse.move(x, top + 8); await pg.mouse.move(x, top - 10); await t.until(pg, f"(v => v < -.95)(({fill})(1))", "the row does not empty to the side the pointer leaves")
        await pg.mouse.move(700, 20); await pg.wait_for_timeout(200)      # a resting pointer would answer for the row under it as soon as the Tab key scrolls
        await pg.evaluate("document.querySelectorAll('.rows a')[1].focus({ preventScroll: true })"); await pg.keyboard.press("Tab")
        await t.until(pg, f"(p => p.n === 1 && p.src[0].startsWith('{box[2][3]}-'))({PIC})", "the Tab key does not bring the picture"); await t.until(pg, f"Math.abs(({fill})(2)) < .01", "the Tab key does not fill the row")


async def scene(t):
    from_ = "s => fetch('/work/' + s + '/').then(r => r.text()).then(h => { window.tpl = new DOMParser().parseFromString(h, 'text/html').querySelector('template[data-scene]'); return !!tpl })"
    pg = await t.new("/work/igwatch/", w=1280, h=900)
    await pg.evaluate("document.body.innerHTML = '<div id=box style=\"position:fixed;inset:0 0 auto;width:1280px;height:800px;overflow:hidden;z-index:9999\"></div>'")
    for s in SLUGS:
        t.ok(await pg.evaluate(from_, s), f"{s}: its page carries no drawing")
        await pg.evaluate("s => { box.sc = null; box.innerHTML = '<img width=1280 height=800 style=\"width:100%;height:100%\" src=\"/assets/list/' + s + '-1280.webp\">'; return box.firstChild.decode() }", s)
        a = await pg.screenshot(clip={"x": 0, "y": 0, "width": 1280, "height": 800})
        await pg.evaluate("YK.scene(box, tpl)"); await t.until(pg, "box.sc && box.sc.classList.contains('on')", f"{s}: the drawing does not start")
        long = await pg.evaluate("Math.max(...box.sc.shadowRoot.querySelector('.pc').getAnimations({ subtree: true }).map(a => { const e = a.effect.getComputedTiming().endTime; a.pause(); a.currentTime = 400; return e === Infinity ? 0 : e }))"); await pg.evaluate("new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => { box.sc.shadowRoot.querySelector('.pc').getAnimations({ subtree: true }).forEach(a => { a.currentTime = 0 }); setTimeout(ok, 450) })))")      # by way of a moved moment: a movement paused right at its start leaves the browser with the old frame; the fade ends too
        t.ok(long <= 3000, f"{s}: the movement lasts {long} ms")
        b = await pg.screenshot(clip={"x": 0, "y": 0, "width": 1280, "height": 800})
        x, y = (np.asarray(Image.open(io.BytesIO(i)).convert("L").resize((320, 200), Image.BOX), float) for i in (a, b)); d = np.abs(x - y)
        t.ok(d.mean() < 2 and (d > 24).mean() < .012, f"{s}: the drawing does not begin as its photograph, {d.mean():.2f} and {(d > 24).mean() * 100:.2f} % of the picture")
        if t.shots and (d > 24).mean() >= .012: Image.open(io.BytesIO(b)).convert("RGB").save(f"{t.shots}/scene-{s}.jpg")
        if s != "etf-landing":
            await pg.evaluate("box.sc.shadowRoot.querySelector('.pc').getAnimations({ subtree: true }).forEach(a => a.finish())"); await t.until(pg, "!box.sc.classList.contains('on')", f"{s}: the drawing does not leave", 3000)


async def trace(t, pg, js, name="the page"):
    """runs js for its five seconds under a trace: its answer, the share of pictures later than 20 ms, the number of paints and layouts"""
    c = await t.browser.new_browser_cdp_session(); got, done = [], asyncio.Event()
    c.on("Tracing.dataCollected", lambda e: got.extend(e["value"])); c.on("Tracing.tracingComplete", lambda e: done.set())
    await pg.bring_to_front()
    await c.send("Tracing.start", {"traceConfig": {"includedCategories": ["disabled-by-default-devtools.timeline.frame", "devtools.timeline.frame", "devtools.timeline"]}, "transferMode": "ReportEvents"})
    out = await pg.evaluate(js); await c.send("Tracing.end"); await done.wait(); draws = {}
    for e in got:
        if e["name"] == "DrawFrame": draws.setdefault((e["pid"], e["args"].get("layerTreeId")), []).append(e["ts"] / 1000)
    ts = np.diff(sorted(max(draws.values(), key=len))) if draws else np.array([999.]); late = (ts > 20).mean() * 100
    print(f"  trace of {name}: {len(ts) + 1} pictures in 5 s, {late:.2f} % later than 20 ms, longest {ts.max():.1f} ms, load {os.getloadavg()[0]:.1f}", flush=True)
    return out, late, sum(e["name"] in ("Paint", "Layout") for e in got)


async def smooth(t):
    pg = await t.new("/work/etf-landing/"); await pg.evaluate("document.querySelector('.c-pic > div').scrollIntoView({ block: 'center', behavior: 'instant' })")
    await t.until(pg, "(b => b.sc && b.sc.classList.contains('on'))(document.querySelector('.c-pic > div'))", "the page does not begin to glide"); await pg.wait_for_timeout(1500)
    glide = """new Promise(ok => { const g = document.querySelector('.c-pic > div').sc.shadowRoot.querySelector('.glide'), v = [], t0 = performance.now();
      (function on(t) { v.push([t, new DOMMatrix(getComputedStyle(g).transform).f]); t - t0 < 5000 ? requestAnimationFrame(on) : ok(v) })(t0) })"""
    ys, late, paint = await trace(t, pg, glide)
    # the same five seconds with nothing but one small moving box: what this machine can do at this moment
    bare = await t.browser.new_page(viewport={"width": 1440, "height": 900}); await bare.set_content("<style>i{position:fixed;width:40px;height:40px;background:#07f;animation:a 2s linear infinite}@keyframes a{to{transform:translateX(600px)}}</style><i></i>")
    _, floor, _ = await trace(t, bare, "new Promise(ok => { const t0 = performance.now(); (function on(t) { t - t0 < 5000 ? requestAnimationFrame(on) : ok(0) })(t0) })", "one bare box"); await bare.close()
    if floor >= 1: print("  this machine is too busy for a verdict in numbers: a bare box is late as well, so the page is only held against the box", flush=True)
    a = np.array(ys[2:]); v = np.abs(np.diff(a[:, 1]) / np.maximum(np.diff(a[:, 0]), 1)); mid = v[len(v) // 8: -len(v) // 8]
    t.ok(late < max(1, floor * 1.15 + 1), f"{late:.2f} % of the pictures come later than 20 ms, {floor:.2f} % with a bare box")
    jump = np.abs(np.diff(v)).max(); t.ok(jump < .06, f"the page does not move evenly: the speed changes by {jump:.3f} px per ms from one picture to the next")
    t.ok(paint < 40, f"the page is painted {paint} times while it glides")


async def more(t):
    see = "[...document.querySelectorAll('.rows li')].filter(e => e.offsetHeight > 0)"
    for w, h in ((1440, 900), (390, 844)):
        pg = await t.new(w=w, h=h); first = await pg.evaluate(see + ".length"); await t.to(pg, ".more", .8)
        n = first - 1; was = await pg.evaluate(f"document.querySelectorAll('.rows li')[{n}].getBoundingClientRect().top")
        await pg.evaluate("document.querySelector('.more').click()"); now = await pg.evaluate(f"document.querySelectorAll('.rows li')[{n}].getBoundingClientRect().top")
        t.ok(abs(now - was) < 2, f"{w}: See all moves the rows by {now - was:.0f} px"); t.ok(await pg.evaluate(see + ".length") == len(SLUGS), f"{w}: not every row is open"); await pg.wait_for_timeout(900)
        for f in await pg.evaluate("[...document.querySelectorAll('.filters button')].map(b => b.dataset.filter)"):
            await pg.evaluate("f => document.querySelector(`.filters [data-filter='${f}']`).click()", f); await pg.wait_for_timeout(700)
            r = await pg.evaluate(f"f => {{ const s = {see}; return [s.length, s.every(li => f === 'all' || li.dataset.group === f), document.querySelector('.lk > div img') && document.querySelector('.lk > div:last-child img').currentSrc.includes('/' + s[0].dataset.slug + '-')] }}", f)
            t.ok(r[0] and r[1] and (w < 1000 or r[2]), f"{w}: the filter {f} shows {r}")
        await pg.evaluate("document.querySelector('.more').click()"); await pg.wait_for_timeout(300)
        t.ok(await pg.evaluate(see + ".length") == first and await pg.evaluate("(r => r.top > -60 && r.top < innerHeight / 2)(document.querySelector('.list h2').getBoundingClientRect())"), f"{w}: Show fewer does not bring the first {first} rows back")
        pg = await t.new("/?list=logram", w=w, h=h); await pg.wait_for_timeout(900)
        t.ok(await pg.evaluate("(r => r.top > 40 && r.bottom < innerHeight + 40)(document.querySelector('.rows [data-slug=logram]').getBoundingClientRect())"), f"{w}: ?list=logram does not show its row")


async def phone(t):
    for w in (390, 360):
        pg = await t.new(w=w, h=800); await t.to(pg, ".rows .mini", .3)
        r = await pg.evaluate("({ wide: document.documentElement.scrollWidth - innerWidth, out: Math.max(...[...document.querySelectorAll('.rows a')].map(a => a.getBoundingClientRect().right)) - innerWidth, look: document.querySelector('.look').offsetHeight, pic: (b => b.width / innerWidth)(document.querySelector('.mini').getBoundingClientRect()), img: document.querySelector('.mini img').naturalWidth })")
        t.ok(r["wide"] <= 0 and r["out"] <= -14, f"{w}: something is wider than the screen {r}"); t.ok(r["look"] == 0 and r["pic"] > .85 and r["img"] > 0, f"{w}: the picture does not stand in the row {r}")
        await t.until(pg, "(m => m.sc && m.sc.classList.contains('on'))(document.querySelector('.mini'))", f"{w}: the picture in the middle does not move"); await t.until(pg, "!document.querySelector('.mini').sc.classList.contains('on')", f"{w}: it does not come to rest")
        await pg.wait_for_timeout(1500); t.ok(not await pg.evaluate("document.querySelector('.mini').sc.classList.contains('on')"), f"{w}: it moves a second time"); await t.shot(pg, f"phone-{w}")


async def case(t):
    for path in ("/work/mcp-server-toolkit/", "/cs/work/telegram-human-handoff/"):
        pg = await t.new(path); await t.until(pg, "(b => b && b.sc && b.sc.classList.contains('on'))(document.querySelector('.c-pic > div'))", f"{path}: the picture does not move by itself")
        await t.until(pg, "!document.querySelector('.c-pic > div').sc.classList.contains('on')", f"{path}: it does not come to rest")
        t.ok(await pg.evaluate("(i => i.currentSrc.includes('-1280.') && i.getBoundingClientRect().width > 600)(document.querySelector('.c-pic img'))"), f"{path}: the picture is not the large one")
        t.ok(len(await pg.evaluate("document.querySelector('.c-pic img').alt")) > 20, f"{path}: the picture has no words for a screen reader")
        t.ok(("-cs-" in await pg.evaluate("document.querySelector('.c-pic img').currentSrc")) == ("/cs/" in path), f"{path}: the picture speaks the other language")
        await pg.hover(".c-pic > div"); await t.until(pg, "document.querySelector('.c-pic > div').sc.classList.contains('on')", f"{path}: nothing moves under the pointer")


async def still(t):
    run = "[...document.querySelectorAll('.list, .c-pic')].flatMap(e => e.getAnimations({ subtree: true })).filter(a => a.playState === 'running').length + document.querySelectorAll('.pic-sc.on').length"
    for name, w, extra in (("reduced motion", 1440, {"reduced_motion": "reduce"}), ("reduced motion", 390, {"reduced_motion": "reduce"}), ("Pause motion", 1440, {})):
        pg = await t.new(w=w, **extra)
        if not extra: await pg.evaluate("document.querySelector('button.pause').click()")
        await t.to(pg, ".rows")
        if w > 1000: await pg.hover(".rows li:nth-child(2) a"); await pg.wait_for_timeout(700); p = await pg.evaluate(PIC); t.ok(p["n"] == 1 and p["src"][0].startswith("mcp-"), f"{name}: the picture does not follow {p}")
        else: await pg.wait_for_timeout(1500)
        t.ok(await pg.evaluate(run) == 0, f"{name} {w}: something moves")
        if extra: pg = await t.new("/work/etf-landing/", w=w, **extra)
        else: await pg.goto(t.base + "/work/etf-landing/")                 # Pause motion is kept from page to page
        await pg.wait_for_timeout(1500); t.ok(await pg.evaluate(run) == 0, f"{name} {w}: the page of a project moves")
        if w > 1000: await pg.hover(".c-pic > div"); await pg.wait_for_timeout(600); t.ok(await pg.evaluate(run) == 0, f"{name}: the picture moves under the pointer")
    for w in (1440, 390):
        pg = await t.new(w=w, java_script_enabled=False)
        r = await pg.evaluate("[...document.querySelectorAll('.rows li')].filter(li => li.offsetHeight > 200 && li.querySelector('img').offsetHeight > 100 && getComputedStyle(li).opacity === '1').length"); t.ok(r == len(SLUGS), f"no JavaScript {w}: {r} rows are there")

PARTS = {"files": files, "rows": rows, "scene": scene, "smooth": smooth, "more": more, "phone": phone, "case": case, "still": still}


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--selftest", action="store_true"); ap.add_argument("--shots"); o = ap.parse_args()
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--disable-3d-apis"]); parts = [Part(o.base.rstrip("/"), br, k, o.selftest, o.shots) for k in o.only.split(",")]
        for t in parts:                                         # one after the other: the trace and the movements want the machine for themselves
            try: await asyncio.wait_for(PARTS[t.name](t), 100)
            except Exception as e: t.ok(False, f"stopped: {type(e).__name__} {str(e).splitlines()[0] if str(e) else ''}")
            for c in br.contexts: await c.close()
        await br.close()
    if o.selftest:
        deaf = [t.name for t in parts if not [b for b in t.bad if "Page.goto" not in b]]
        print("SELFTEST OK, every broken part fails" if not deaf else f"SELFTEST PROBLEM, nothing noticed in: {', '.join(deaf)}"); raise SystemExit(bool(deaf))
    bad = sum(len(t.bad) for t in parts); print(f"D11 OK {sum(t.n for t in parts)} checks" if not bad else f"D11 PROBLEMS {bad}"); raise SystemExit(bool(bad))

asyncio.run(main())
