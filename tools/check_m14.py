"""check_m14.py <built folder> [--only wide,phone,ways,plays,his,pages,pages-phone] [--selftest] [--strips <folder>]: the picture of a project grows into the project and goes back (route.js, core.js).
  wide    1440x900, the five main projects and three rows: at 25, 50 and 75 % of the way exactly one picture is seen, between start and end; it lands within 1 px of the picture of the window
  phone   the same at 390x844
  ways    no frame with both or none; turned round halfway and once more, Esc, back, scrolled down, resized, ?project=, reduced motion, «Pause motion»
  pages   /projects/ -> page -> back from a small one, a large one and a small one further down, the window -> page -> window, the page -> its row of the home page; no name stays, the theme still changes; pages-phone: the first three at 390x844
  plays   closed while the drawing on the picture plays; his: his window, 1920x907 with a classic scrollbar
--selftest plants faults and has to find each one. --strips writes m-open.jpg and m-page.jpg. All of it goes through one browser: tmp/pf7/build/slot.sh"""
import argparse, asyncio, functools, http.server, io, os, sys, threading, time
from playwright.async_api import async_playwright

PORT, FIVE, ROWS = int(os.environ.get("PORT14", 8799)), ("nick", "subtitle-translator", "documents-agent", "agent-eval-harness", "video-pipeline"), 3
OPEN = "document.querySelector('.pj').open && !document.querySelector('.pj-shot, .pj-fly')"
SHUT = "!document.querySelector('.pj').open && !document.querySelector('.pj-shot, .pj-fly, .went, .out')"
HELP = r"""(() => { const q = s => document.querySelector(s), W = window.M = {};
W.link = slug => q('.p-open[data-open="' + slug + '"]') || q('.list li[data-slug="' + slug + '"] a');
W.start = slug => { const c = W.link(slug).closest('[data-card]'), lk = q('.lk'); return !c.matches('li') ? c.closest('.p').querySelector('.sce') : lk.offsetParent ? lk : c.querySelector('.mini'); };
W.op = e => { let o = 1; for (; e; e = e.parentElement) { const c = getComputedStyle(e); o *= c.visibility === 'hidden' || c.display === 'none' ? 0 : +c.opacity; } return o; };
W.rect = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
W.seen = s => { const r = W.rect(s), k = (r[2] - r[0]) / s.offsetWidth, m = /inset\(([^)]*?)(?: round ([^)]*))?\)/.exec(getComputedStyle(s).clipPath), c = m[1].split(' ').map(parseFloat); const t = c[0], ri = c[1] ?? t, b = c[2] ?? t, l = c[3] ?? ri; return { r: [r[0] + l * k, r[1] + t * k, r[2] - ri * k, r[3] - b * k], full: r, c: m[2] ? parseFloat(m[2]) * k : 0 }; };
W.runs = () => document.getAnimations().filter(a => a.effect && a.effect.target && !a.effect.target.closest('.pj-in') && (a.effect.target.closest('.pj') || a.effect.target.matches('.went, .stands-back, .stood-back')) && a.effect.getTiming().duration <= 700 && !(a instanceof CSSAnimation));
W.hold = () => { W.held = W.runs(); W.held.forEach(a => a.pause()); };
W.seek = k => { const m = Math.max(0, ...W.held.map(a => a.effect.getComputedTiming().endTime)); W.held.forEach(a => { a.currentTime = Math.min(a.effect.getComputedTiming().endTime, k * m) - (k === 1 ? .01 : 0); }); };
W.go = () => { W.held.forEach(a => a.play()); };
W.look = slug => { const s = q('.pj-shot'), p = q('.pj-pic'), b = q('.pj-box').getBoundingClientRect(), a = s && W.seen(s); return { shot: s ? W.op(s) : 0, start: W.op(W.start(slug)), pic: q('.pj').open ? W.op(p) : 0, at: a && a.r, full: a && a.full, c: a && a.c, goal: W.rect(p), low: b.bottom, from: W.rect(W.start(slug)) }; };
W.film = slug => { W.frames = []; W.on = true; (function f() { if (!W.on) return; W.frames.push(W.look(slug)); requestAnimationFrame(f); })(); };
})()"""
SPY = r"""window.addEventListener('pagereveal', e => { const R = window.R = { vt: !!e.viewTransition, names: [], left: null }; if (!e.viewTransition) { R.left = []; return; }
e.viewTransition.ready.then(() => { const a = document.getAnimations(); R.names = a.map(x => x.effect.pseudoElement).filter(Boolean); a.filter(x => x.effect.pseudoElement === '::view-transition-group(p-pic)').forEach(x => { R.ms = x.effect.getTiming().duration; const f = x.effect.getKeyframes(); if (f[0].width) R.from = [f[0].width, f[0].transform]; });
  R.high = R.names.includes('::view-transition-group(p-pic)') && [getComputedStyle(document.documentElement, '::view-transition-old(p-pic)').opacity, getComputedStyle(document.documentElement, '::view-transition-new(p-pic)').opacity];
  if (window.HOLD || sessionStorage.HOLD) { R.held = a; a.forEach(x => x.pause()); } }).catch(x => R.err = '' + x);
e.viewTransition.finished.then(() => setTimeout(() => { R.left = [...document.querySelectorAll('*')].filter(x => /^p-(pic|head)$/.test(getComputedStyle(x).viewTransitionName)).map(x => x.className).concat(['pic-goes', 'pic-old', 'pic-mix'].filter(c => document.documentElement.classList.contains(c))); }, 30)); });"""


class T:
    def __init__(self, base, browser, broken=None): self.base, self.browser, self.broken, self.bad, self.n, self.ctx, self.hit = base, browser, broken, [], 0, [], False
    async def new(self, path="/", w=1440, h=900, **more):
        touch = w < 600
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch, **more); self.ctx.append(ctx)
        await ctx.add_init_script(SPY); await ctx.add_init_script("document.addEventListener('DOMContentLoaded', () => " + HELP + ")")
        if self.broken:
            async def spoil(route):
                try: r = await route.fetch(); b = await r.text(); self.hit = self.hit or self.broken[0] in b; await route.fulfill(response=r, body=b.replace(*self.broken))
                except Exception: pass          # the page is closed already
            await ctx.route("**/*.js*", spoil); await ctx.route("**/*.css*", spoil)
        pg = await ctx.new_page(); pg.set_default_timeout(12000); pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}"))
        await pg.goto(self.base + path, wait_until="load"); return pg
    def ok(self, good, what):
        self.n += 1
        if not good: self.bad.append(what); print("  -", what[:300], flush=True)
        return good
    async def until(self, pg, js, what, ms=6000):
        try: await pg.wait_for_function("() => " + js, timeout=ms); return True
        except Exception: return self.ok(False, what)
    async def close(self):
        for c in self.ctx: await c.close()
        self.ctx = []


async def ready(t, pg, slug):                                   # the project stands in the middle of the window and its picture is here
    await pg.evaluate("s => { const l = M.link(s), c = l.closest('[data-card]'); (c.matches('li') ? c : c.closest('.p').querySelector('.sce')).scrollIntoView({ block: 'center', behavior: 'instant' }); l.dispatchEvent(new Event('focusin', { bubbles: true })); }", slug)
    await pg.wait_for_timeout(450)
    await pg.evaluate("async s => { const c = M.link(s).closest('[data-card]'), i = c.querySelector('img'); if (c.matches('li') && i) { i.loading = 'eager'; await i.decode().catch(() => 0); } }", slug)
    if slug in FIVE:                                            # its cover is fetched when the scene comes into sight
        await t.until(pg, f"performance.getEntriesByType('resource').some(e => /\\/{slug}[-\\w]*\\.webp/.test(e.name) && e.responseEnd)", f"{slug}: its picture is not fetched before the press"); await pg.wait_for_timeout(120)


def between(v, a, b, pad=2): return all(min(x, y) - pad <= z <= max(x, y) + pad for z, x, y in zip(v, a, b))


async def there_and_back(t, pg, slug, soft, name):
    await ready(t, pg, slug)
    got = await pg.evaluate("s => { const f = M.look(s).from; M.link(s).click(); M.hold(); const o = [0, .25, .5, .75, 1].map(k => { M.seek(k); return M.look(s); }); M.go(); return [f, o]; }", slug)
    frm, o = got; hd = 80
    if not t.ok(o[0]["at"], f"{name}: no picture flies"): await pg.keyboard.press("Escape"); await t.until(pg, SHUT, f"{name}: does not close"); return
    t.ok(between(o[0]["at"], frm, frm) or o[0]["at"][1] > frm[1] or soft, f"{name}: it does not start where it is seen: {o[0]['at']} {frm}")
    for k, s in zip((25, 50, 75), o[1:4]):
        t.ok(s["shot"] > .95 and s["start"] < .25 and s["pic"] < .05, f"{name} in, {k} %: not one picture: {s['shot']:.2f} start {s['start']:.2f} window {s['pic']:.2f}")
        t.ok(between(s["at"], o[0]["at"], o[4]["at"]), f"{name} in, {k} %: not between start and end: {s['at']}")
    e = o[4]; g = e["goal"][:3] + [min(e["goal"][3], e["low"])]
    t.ok(max(abs(a - b) for a, b in zip(e["at"], g)) < 1 and max(abs(a - b) for a, b in zip(e["full"], e["goal"])) < 1, f"{name}: it lands beside the picture: {e['at']} {g}")
    if not await t.until(pg, OPEN, f"{name}: it never lands"): return
    s = await pg.evaluate("s => M.look(s)", slug); t.ok(s["pic"] > .99 and s["start"] < .01, f"{name}: open: window {s['pic']} start {s['start']}")
    o = await pg.evaluate("s => { document.querySelector('.pj-x').click(); M.hold(); const o = [0, .25, .5, .75, 1].map(k => { M.seek(k); return M.look(s); }); M.go(); return o; }", slug)
    if t.ok(o[0]["at"], f"{name}: no picture flies back"):
        for k, s in zip((25, 50, 75), o[1:4]):
            if k < 75 or not soft: t.ok(s["shot"] > .95 and s["start"] < .05 and s["pic"] < .05, f"{name} back, {k} %: not one picture: {s['shot']:.2f} start {s['start']:.2f} window {s['pic']:.2f}")
            t.ok(between(s["at"], o[0]["at"], o[4]["at"]), f"{name} back, {k} %: not between: {s['at']}")
        t.ok(between(o[4]["full"] if not soft else o[4]["at"], frm, frm, 3) or soft or o[4]["at"][1] > frm[1], f"{name}: it goes back beside its place: {o[4]['at']} {frm}")
    await t.until(pg, SHUT, f"{name}: it does not close or something stays"); t.ok(await pg.evaluate("s => M.op(M.start(s))", slug) > .99, f"{name}: the start is still empty after closing")


async def size(t, w, h):
    pg = await t.new("/", w, h); slugs = await pg.evaluate("[...document.querySelectorAll('.list li[data-slug]')].filter(l => l.offsetParent).slice(0, %d).map(l => l.dataset.slug)" % ROWS)
    for s in slugs: await there_and_back(t, pg, s, False, f"{w} row {s}")
    for s in FIVE: await there_and_back(t, pg, s, True, f"{w} {s}")


async def ways(t, film=False):
    pg = await t.new(); s = await pg.evaluate("document.querySelector('.list li[data-slug]').dataset.slug"); await ready(t, pg, s)
    async def full(name): await t.until(pg, SHUT, f"{name}: it does not close or something stays"); t.ok(await pg.evaluate("s => M.op(M.start(s))", s) > .99 and "project=" not in pg.url, f"{name}: start or address wrong afterwards")
    async def opened(name): await pg.evaluate("s => M.link(s).click()", s); await t.until(pg, OPEN, f"{name}: does not open")
    # every frame there and back
    await pg.evaluate("s => { M.film(s); M.link(s).click(); }", s); await t.until(pg, OPEN, "film: does not open"); await pg.wait_for_timeout(80)
    await pg.keyboard.press("Escape"); await full("Esc"); await pg.wait_for_timeout(60)
    fr = await pg.evaluate("(M.on = false, M.frames)"); shot = [f for f in fr if f["shot"]]
    t.ok(len(shot) > 5, f"film: only {len(shot)} frames of the way")
    bad = [f for f in fr if sum(f[k] > .5 for k in ("shot", "start", "pic")) != 1]; t.ok(not bad, f"film: {len(bad)} of {len(fr)} frames with both or none: {[(round(f['shot'], 2), round(f['start'], 2), round(f['pic'], 2)) for f in bad[:4]]}")
    if film: return
    await opened("back"); await pg.go_back(); await full("back")
    await opened("beside"); await pg.mouse.click(12, 500); await full("beside")
    # turned round halfway, and once more
    await pg.evaluate("s => M.link(s).click()", s); await pg.wait_for_timeout(90); y = await pg.evaluate("(document.querySelector('.pj-x').click(), !!document.querySelector('.pj-shot'))"); await full("halfway"); t.ok(y, "halfway: the picture is gone at once")
    await opened("again")
    r = await pg.evaluate("s => { document.querySelector('.pj-x').click(); M.hold(); M.seek(.12); const a = M.look(s).at, l = M.start(s).getBoundingClientRect(); M.go(); document.querySelector('.pj-back').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: l.left + 40, clientY: l.top + 40 })); return a; }", s)
    await pg.wait_for_timeout(900); t.ok(await pg.evaluate(OPEN) and "project=" in pg.url, f"pressed again on the way back: it is not open ({pg.url[-30:]})"); await pg.keyboard.press("Escape"); await full("after the second turn")
    # scrolled down: no picture; resized: measured anew
    await opened("scrolled"); await t.until(pg, "!document.querySelector('.pj-in[aria-busy]')", "scrolled: no text"); f = await pg.evaluate("(document.querySelector('.pj-box').scrollTop = 500, document.querySelector('.pj-x').click(), !!document.querySelector('.pj-shot'))"); t.ok(not f, "scrolled down: a picture flies"); await full("scrolled")
    await opened("resized"); await pg.set_viewport_size({"width": 1180, "height": 800}); await pg.wait_for_timeout(300)
    r = await pg.evaluate("s => { document.querySelector('.pj-x').click(); if (!document.querySelector('.pj-shot')) return null; M.hold(); M.seek(1); const o = M.look(s); M.go(); return o; }", s)
    t.ok(r is None or r["at"][2] <= 1181 and abs(r["at"][0] - r["from"][0]) < 3, f"resized: it goes back to the old place: {r and (r['at'], r['from'])}"); await full("resized"); await t.close()
    for name, more, path in (("?project=", {}, f"/?project={s}"), ("reduced motion", {"reduced_motion": "reduce"}, "/"), ("Pause motion", {}, "/")):
        pg = await t.new(path, **more)
        if name[0] == "?": f = await pg.evaluate("M.runs().length || document.querySelectorAll('.pj-shot').length")
        else:
            if name[0] == "P": await pg.evaluate("document.querySelector('.pause').click()")
            await ready(t, pg, s); f = await pg.evaluate("s => { M.link(s).click(); return document.querySelectorAll('.pj-shot, .went').length; }", s)
        t.ok(not f, f"{name}: something flies"); t.ok(await pg.evaluate(OPEN), f"{name}: it is not open at once"); await pg.keyboard.press("Escape"); await full(name); await t.close()


async def flew(t, pg, name, ms=480):
    if not await t.until(pg, "window.R && R.left", f"{name}: no end of the change"): return
    r = await pg.evaluate("({ vt: R.vt, names: R.names, ms: R.ms, left: R.left, err: R.err, high: R.high, from: R.from })")
    t.ok("::view-transition-group(p-pic)" in r["names"] and r["ms"] == ms, f"{name}: the picture does not fly: {r}"); t.ok(not r["left"], f"{name}: left behind: {r['left']}")
    if r["high"] and not r.get("mix"): t.ok(sorted(r["high"]) in (["0", "1"],) or "mix" in name, f"{name}: seen twice: {r['high']}")


async def pages(t, only=None, w=1440, h=900):
    pg = await t.new("/projects/", w, h); home = pg.url
    row = await pg.evaluate("document.querySelectorAll('.pp-small li')[9].dataset.slug")
    for name, sel in (("small", ".pp-small a"), ("large", ".pp-big a"), ("small, further down", f'.pp-small li[data-slug="{row}"] a'))[:only]:
        await pg.evaluate("s => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' })", sel); await pg.wait_for_timeout(500)
        b = await pg.locator(sel).first.bounding_box(); await pg.mouse.move(b["x"] + b["width"] / 2 - 5, b["y"] + b["height"] / 2); await pg.wait_for_timeout(500); await pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        await pg.wait_for_url("**/work/**"); await flew(t, pg, f"{name} -> page"); y = pg.url
        await pg.go_back(); await pg.wait_for_url("**/projects/"); await flew(t, pg, f"{name} <- page")
    if only: return
    r = await pg.evaluate("""() => new Promise(done => { const d = document.documentElement, was = YK.theme(), t0 = performance.now(); let turned = 0, on = false; document.querySelector('.site-header .theme').click();
      (function f() { const t = performance.now() - t0, c = d.classList.contains('theme-fade'); on = on || c; if (!turned && YK.theme() !== was) turned = t; if (t > 2500 || turned && !c) done({ on, turned: Math.round(turned), end: Math.round(t), stays: c }); else setTimeout(f, 20); })(); })""")
    print("  theme:", r); t.ok(r["on"] and r["turned"] and not r["stays"], f"the theme does not change any more: {r}")
    await pg.goto(t.base + f"/work/{row}/", wait_until="load"); await pg.click(".c-back a, a.c-back"); await pg.wait_for_url("**/?list=**"); await flew(t, pg, "page -> row of the home page")
    await pg.goto(t.base + f"/?project={row}", wait_until="load"); await t.until(pg, OPEN + " && document.querySelector('.pj-links a')", "window: not open"); await pg.evaluate("[...document.querySelectorAll('.pj-links a')].find(a => a.pathname.includes('/work/')).click()"); await pg.wait_for_url("**/work/**"); await flew(t, pg, "window -> page")
    await pg.go_back(); await pg.wait_for_url("**project=**"); await flew(t, pg, "window <- page")


async def his(t):                                                # his window: 1920x907 with a classic scrollbar
    b = await t.browser.browser_type.launch(ignore_default_args=["--hide-scrollbars"]); was, t.browser = t.browser, b
    try:
        pg = await t.new("/", 1920, 907); s = await pg.evaluate("document.querySelectorAll('.list li[data-slug]')[1].dataset.slug")
        await there_and_back(t, pg, s, False, f"1920 row {s}"); await there_and_back(t, pg, "documents-agent", True, "1920 documents-agent"); await t.close()
    finally: t.browser = was; await b.close()


async def plays(t):                                              # closed while the drawing on the picture plays
    pg = await t.new(); s = await pg.evaluate("document.querySelector('.list li[data-slug]').dataset.slug"); await ready(t, pg, s); await pg.evaluate("s => M.link(s).click()", s)
    if not await t.until(pg, "document.querySelector('.pj-pic .pic-sc.on')", "the drawing never plays on the picture"): return
    t.ok(await pg.evaluate("!document.querySelector('.pj-shot')"), "the drawing starts before the picture has landed")
    o = await pg.evaluate("s => { document.querySelector('.pj-x').click(); M.hold(); const o = [.25, .5, .75].map(k => { M.seek(k); return M.look(s); }); M.go(); return o; }", s)
    for f in o: t.ok(f["shot"] > .95 and f["pic"] < .05 and f["start"] < .05, f"closed while it plays: not one picture: {f['shot']} {f['pic']} {f['start']}")
    await t.until(pg, SHUT, "closed while it plays: something stays")


FAULTS = [("film1", 'gone.classList.add("went")', 'gone.classList.add("wnt")', "both or none"), ("film1", "if (shot) shot.remove();", "", "stays"),
          ("wide1", '"px) scale(" + s.toFixed(5)', '"px) scale(" + (s * .99).toFixed(5)', "lands beside"), ("wide1", "return { el: e, soft:", "return null; return { el: e, soft:", "no picture flies"),
          ("pages1", 'YK.vt(p.el, "p-pic")', 'YK.vt(null, "p-pic")', "does not fly"), ("pages1", "function end() { unname();", "function end() {", "left behind"),
          ("pages1", "::view-transition-old(p-pic), html.pic-old::view-transition-new(p-pic) { opacity: 0; }", "", "seen twice")]


async def strips(t, out, swap=False):
    from PIL import Image, ImageDraw
    import pathlib; at = [0, .06, .12, .2, .32, .5, .75, 1]
    def sheet(rows, file):
        W, y, ims = 1000, 0, []
        for label, fr in rows:
            k = [f.resize((122, round(122 * f.height / f.width)), Image.LANCZOS) for f in fr]; ims.append((label, k)); y += k[0].height + 16
        s = Image.new("RGB", (W, y), "#777"); d = ImageDraw.Draw(s); y = 0
        for label, k in ims:
            d.text((3, y + 2), label, fill="#fff"); y += 14
            for i, f in enumerate(k): s.paste(f, (2 + i * 125, y))
            y += k[0].height + 2
        s.save(pathlib.Path(out) / file, quality=88)
    async def snap(pg): return Image.open(io.BytesIO(await pg.screenshot(type="jpeg", quality=85, animations="allow"))).convert("RGB")
    async def way(pg, js, arg):
        await pg.evaluate("s => { const st = setTimeout; window.setTimeout = (f, ms) => ms === 1200 ? 0 : st(f, ms); " + js + "; window.setTimeout = st; M.hold(); }", arg); fr = []      # without the 1.2 s that end a movement nobody hears of
        for k in at: await pg.evaluate("k => M.seek(k)", k); fr.append(await snap(pg))
        await pg.evaluate("M.go()"); return fr
    big = []
    for w, h, path, jobs in ((1440, 900, "/cs/?theme=light" if swap else "/", (("list", "in out"), ("nick", "in out"))), (390, 844, "/" if swap else "/cs/?theme=light", (("list", "in"), ("subtitle-translator", "in")))):
        pg = await t.new(path, w, h)
        for slug, what in jobs:
            if slug == "list": slug = await pg.evaluate("document.querySelectorAll('.list li[data-slug]')[2].dataset.slug")
            await ready(t, pg, slug); big.append((f"{w} {slug} in", await way(pg, "M.link(s).click()", slug))); await t.until(pg, OPEN, "strip"); await pg.wait_for_timeout(100)
            if "out" in what: big.append((f"{w} {slug} out", await way(pg, "document.querySelector('.pj-x').click()", slug)))
            else: await pg.keyboard.press("Escape")
            await t.until(pg, SHUT, "strip")
    sheet(big, "m-open-2.jpg" if swap else "m-open.jpg"); await t.close()
    if swap: return
    pg = await t.new("/projects/"); rows = []; await pg.evaluate("sessionStorage.HOLD = 1")
    async def film(label):
        await t.until(pg, "window.R && (R.held || R.left)", label); fr = []
        for k in at: await pg.evaluate("k => { (R.held || []).forEach(a => { a.currentTime = Math.min(a.effect.getComputedTiming().endTime - .1, k * 480); }); }", k); fr.append(await snap(pg))
        rows.append((label, fr)); await pg.evaluate("(R.held || []).forEach(a => a.play())"); await t.until(pg, "R.left", label)
    row = await pg.evaluate("document.querySelectorAll('.pp-small li')[9].dataset.slug")
    for name, sel in (("small", ".pp-small a"), ("large", ".pp-big a"), ("small, further down", f'.pp-small li[data-slug="{row}"] a')):
        await pg.evaluate("s => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' })", sel); await pg.wait_for_timeout(500)
        b = await pg.locator(sel).first.bounding_box(); await pg.mouse.move(b["x"] + b["width"] / 2 - 5, b["y"] + b["height"] / 2); await pg.wait_for_timeout(600); await pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        await pg.wait_for_url("**/work/**"); await film(name + " -> page"); await pg.go_back(); await pg.wait_for_url("**/projects/"); await film(name + " <- page")
    sheet(rows, "m-page.jpg")


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("folder"); ap.add_argument("--only", default="wide,phone,ways,plays,his,pages,pages-phone"); ap.add_argument("--selftest", action="store_true"); ap.add_argument("--strips"); ap.add_argument("--swap", action="store_true", help="the strips of the window in the other theme and language"); ap.add_argument("--fault", default="", help="only the planted faults with this in them"); ap.add_argument("--webkit", default="", help="the start script of a WebKit build: the same parts in the engine of Safari"); a = ap.parse_args()
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(H, directory=a.folder)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{PORT}"; bad = 0; t0 = time.time()
    async def one_row(t): pg = await t.new(); s = await pg.evaluate("document.querySelector('.list li[data-slug]').dataset.slug"); await there_and_back(t, pg, s, False, "row")
    async def one_phone(t):                                    # one row and one main project on a phone: short, for the second engine
        pg = await t.new("/", 390, 844); s = await pg.evaluate("[...document.querySelectorAll('.list li[data-slug]')].filter(l => l.offsetParent)[0].dataset.slug")
        await there_and_back(t, pg, s, False, f"390 row {s}"); await there_and_back(t, pg, "subtitle-translator", True, "390 subtitle-translator")
    parts = {"wide": lambda t: size(t, 1440, 900), "phone": lambda t: size(t, 390, 844), "ways": ways, "pages": pages, "wide1": one_row, "film1": lambda t: ways(t, True), "pages1": lambda t: pages(t, 1), "pages-phone": lambda t: pages(t, 3, 390, 844), "phone1": lambda t: one_phone(t), "his": his, "plays": plays}
    async with async_playwright() as p:
        b = await (p.webkit.launch(executable_path=a.webkit) if a.webkit else p.chromium.launch())
        async def go(part, broken=None):
            t = T(base, b, broken)
            try: await parts[part](t)
            except Exception as e: t.ok(False, f"{part}: {str(e)[:260]}")
            await t.close(); return t
        if a.strips: t = T(base, b); await strips(t, a.strips, a.swap); bad += len(t.bad); await t.close()
        elif a.selftest:
            for part, x, y, want in [f for f in FAULTS if a.fault in f[1]]:
                print(f"planted in {part}: {x[:50]!r}", flush=True); t = await go(part, (x, y)); good = t.hit and any(want in w for w in t.bad); bad += not good; print("  found" if good else f"  NOT FOUND (planted: {t.hit})", flush=True)
        else:
            for part in a.only.split(","): t = await go(part); bad += len(t.bad); print(f"{part}: {t.n - len(t.bad)} of {t.n} good, {time.time() - t0:.0f} s", flush=True)
        await b.close()
    print("OK" if not bad else f"{bad} BAD"); sys.exit(bool(bad))

if __name__ == "__main__": asyncio.run(main())
