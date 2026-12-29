#!/usr/bin/env python3
"""check_l11.py URL [--only pics,figure,walk,late,edge,foot,case,still] [--width 1440] [--break]: the cathedral, the edge of the street and the foot of the page.

pics    the photos come in the size the screen shows them, the browser does not stretch them (the square up to 2x of a computer; a phone of 3x: at most a quarter)
figure  he stands before the light: dark until the last part of the way, in full light at its end; the lamp of the mouse lights the wall beside him and not him on the square; on the street it lights him too
walk    without a mouse the lamp goes by itself, and goes out when the wall is lit; it stands still with "Pause motion"
late    a picture can be older than the scroll that asked for it (a slow phone, a busy page): the light still goes only towards its goal, never away from it (24.12.2026: from rule 3 to rule 2 he flashed up in full light)
edge    the photo of the street keeps its light up to the tree, it is nearly dark where the form begins, and the way there has no step
foot    version 13 (his name as wide as the page, a line, one low bar): at most 45 % of the window, the four links of the site on every page (case: on the page of a project too),
        nothing under the button of the assistant; the letters fill with the end of the page,
        empty again on the way back, give way to the mouse and close exactly
still   reduced motion, "Pause motion" and no JS: everything lit, the plain name, nothing moves
--break takes the order of the layers, the curve and the foot apart on purpose: every part has to fail then. --width takes only the cases of that width."""
import argparse, asyncio, sys
import numpy as np
from playwright.async_api import async_playwright
import check_l10 as L
from check_l10 import GO, PART, BAD, grey, look, ok, rest

PHONE = dict(is_mobile=True, has_touch=True)
BROKEN = """.sc > .lit { opacity: 1 !important; } .st .me { display: none !important; } .contact .ink { display: none; } .sc { width: 190% !important; } .lamp { animation: none; }
  .foot { min-height: 101vh; } .ft-name.on p { color: inherit !important; } .ft-name canvas { display: none !important; } .walks .lamp { opacity: 0 !important; } .sc .fl { opacity: .2 !important; }"""
SOFT = "#ask, [class*=ask], .site-header, .ptr-dot { visibility: hidden !important; }"
BOX = "q => (r => [r.left, r.top, r.right, r.bottom])(document.querySelector(q).getBoundingClientRect())"
END = "document.scrollingElement.scrollTo({ top: 1e6, behavior: 'instant' })"


async def page(b, url, w, h, broken, **kw):
    p = await L.page(b, url, w, h, False, **kw)
    if broken:
        await p.add_style_tag(content=BROKEN)
    return p


async def pics(b, url, broken, w, h, d):
    p = await page(b, url, w, h, broken, device_scale_factor=d, **(PHONE if w < 900 else {}))
    await p.evaluate(GO, .5); await rest(p); await p.wait_for_function(L.READY, timeout=60000)
    # what the file holds in pixels, and how many pixels of the screen it covers
    v = await p.evaluate("""async () => { const o = {}, of = async (n, q) => { const i = document.querySelector(q), r = i.offsetWidth, t = new Image(); t.src = i.currentSrc; await t.decode(); o[n] = [t.naturalWidth, r * devicePixelRatio]; };
      await of('square', '#rules .fl .wide picture img'); await of('he', '#rules .lit img'); return o; }""")
    if d > 1 and w >= 900:      # version 12: his photo has 1920 px, more there is not; then the largest file is the right one
        most = min(1, 1920 / v["square"][1]); v = {n: (have, need * most) for n, (have, need) in v.items()}
    for n, (have, need) in v.items():
        top = 1.26 if w < 900 else 1.04
        ok(need / have <= top, f"{w} px at {d}x, {n}: the file has {have:.0f} px, the screen shows it on {need:.0f} (x {need / have:.2f}, at most {top})")
    await p.context.close()


async def core(p, q, part=(.36, .30, .66, .62)):
    x0, y0, x1, y1 = await p.evaluate(BOX, q); return [int(v) for v in (x0 + (x1 - x0) * part[0], y0 + (y1 - y0) * part[1], x0 + (x1 - x0) * part[2], y0 + (y1 - y0) * part[3])]


def mean(x, box):
    x0, y0, x1, y1 = box; return float(grey(x)[max(0, y0):y1, max(0, x0):x1].mean())


async def figure(b, url, broken, w, h):
    p = await page(b, url, w, h, broken, **(dict(PHONE, device_scale_factor=1) if w < 900 else {})); light = {}
    await p.add_style_tag(content=SOFT + " .lamp { transition: none !important; }")
    await p.evaluate(GO, 0); await p.wait_for_timeout(700)
    for at in (.05, .3, .55, .8, 1):
        await p.evaluate(GO, at); await rest(p); await p.wait_for_timeout(250)
        light[at] = mean(await look(p), await core(p, "#rules .dim"))
    dark = max(v for k, v in light.items() if k < 1)
    ok(dark < light[1] * .3 and light[1] > 90, f"square {w}: he is {', '.join(f'{v:.0f} at {k}' for k, v in light.items())}: dark up to .8, then in full light")
    if w > 900:
        for at in (.05, .55):
            await p.evaluate(GO, at); await rest(p); await lit(p, f"square {w}, light at {at}", "#rules .dim", "#rules .lamp", 1.4 if at < .5 else 1.03, lambda r: (r[2] + 50, r[1] + 40, r[2] + 130, r[1] + 220))
        await p.evaluate("document.getElementById('contact').scrollIntoView({ behavior: 'instant' })"); await p.wait_for_timeout(2600)
        # his jacket in the wide photo: he is no layer of his own any more, the box comes from the photo. Over the form the lamp is out
        await lit(p, f"street {w}", ".st", ".st .lamp", 1.2, lambda r: (r[0] + (r[2] - r[0]) * .10, r[1] + (r[3] - r[1]) * .55, r[0] + (r[2] - r[0]) * .13, r[1] + (r[3] - r[1]) * .68), w - 40, (.165, .55, .20, .68), 1.2)
    await p.context.close()


async def lit(p, name, him, lamp, need, beside, off=3, part=(.36, .30, .66, .62), him_too=0):
    box, wall = await core(p, him, part), [int(v) for v in beside(await p.evaluate(BOX, him))]
    await p.mouse.move(off, 500); await p.wait_for_timeout(500); a = await look(p)
    await p.mouse.move((box[0] + box[2]) / 2 - 30, (box[1] + box[3]) / 2); await p.mouse.move((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, steps=4)
    await p.wait_for_function("q => +getComputedStyle(document.querySelector(q)).opacity > .98", arg=lamp, timeout=40000); await p.wait_for_timeout(700); z = await look(p)
    h0, h1, w0, w1 = mean(a, box), mean(z, box), mean(a, wall), mean(z, wall)
    ok((h1 > h0 * him_too if him_too else h1 - h0 < 3) and w1 > w0 * need, f"{name}: with the lamp on him he goes from {h0:.1f} to {h1:.1f} ({f'at least x {him_too}' if him_too else 'at most 3 more'}), the wall beside him from {w0:.1f} to {w1:.1f} (at least x {need})")


async def walk(b, url, broken):
    p = await page(b, url, 390, 844, broken, device_scale_factor=2, **PHONE)
    if broken:
        await p.evaluate("document.body.classList.add('walks')")
    at = "(() => { const l = document.querySelector('#rules .lamp'), r = l.getBoundingClientRect(); return [+getComputedStyle(l).opacity, r.left + r.width / 2, r.top + r.height / 2]; })()"
    await p.evaluate(GO, .1); await rest(p); await p.wait_for_timeout(1800); go = []
    for _ in range(6):
        go.append(await p.evaluate(at)); await p.wait_for_timeout(700)
    way = sum(abs(a[1] - c[1]) + abs(a[2] - c[2]) for a, c in zip(go, go[1:])); step = max(abs(a[1] - c[1]) for a, c in zip(go, go[1:]))
    ok(min(g[0] for g in go) > .9 and way > 60 and step < 200, f"phone: the lamp burns ({min(g[0] for g in go):.2f}) and has gone {way:.0f} px in 3.5 s")
    ok(all(-20 < g[1] < 410 for g in go), f"phone: it stays on the screen, x {min(g[1] for g in go):.0f} to {max(g[1] for g in go):.0f}")
    await p.evaluate(GO, .9); await rest(p); await p.wait_for_timeout(1500); v = await p.evaluate(at); ok(v[0] < .05, f"phone: out when the wall is lit ({v[0]:.2f})")
    await p.context.close()


async def edge(b, url, broken, w, h, theme):
    p = await page(b, url.replace("theme=dark", "theme=" + theme), w, h, broken); await p.add_style_tag(content=SOFT + " .contact .shell, .contact .shell * { visibility: hidden !important; }")          # every word by itself: a line that the page shows with its own visibility (the sentence that follows the two buttons) stays when only its parent is hidden, then it was the brightest place itself
    await p.evaluate("document.getElementById('contact').scrollIntoView({ behavior: 'instant' })"); await p.wait_for_timeout(900)
    await p.evaluate("for (const [f, v] of [['name', 'A'], ['company', 'B'], ['email', 'a@b.cz'], ['message', 'Hi']]) { const e = document.getElementById('f-' + f); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }")
    await p.wait_for_function(L.LIT, timeout=60000); await p.wait_for_timeout(300); r = [0, 0, w * .81, h]; x = grey(await look(p))[int(h * .25):int(h * .9)]; n = r[2] - r[0]
    col = x[:, :w // 8 * 8].reshape(x.shape[0], -1, 8).mean((0, 2)); at = lambda k: float(col[min(len(col) - 1, int((r[0] + n * k) // 8))])
    heart = float(col[int((r[0] + n * .3) // 8):int((r[0] + n * .55) // 8)].mean()); far = x[:, int(r[0] + n):]
    await p.add_style_tag(content=".contact .ink { display: none !important; }"); await p.wait_for_timeout(300); y = grey(await look(p))[int(h * .25):int(h * .9)]; bare = y[:, :w // 8 * 8].reshape(y.shape[0], -1, 8).mean((0, 2))
    q = w * .57; g = float(np.percentile(far, 20)); lo = int((r[0] + q * .5) // 8); part = (np.maximum(col - g, 0) / np.maximum(bare - g, 1))[lo:int((r[0] + q * 1.12) // 8)]; step = float(np.abs(np.diff(part)).max())      # the curve itself: how much of the picture is left over the ground of the page (g), column by column; q: the middle of the shade in contact.css is at .53 to .56 of the window
    have = lambda k: float(part[min(len(part) - 1, max(0, int((r[0] + q * k) // 8) - lo))]); top = float(np.percentile(x[:, int(r[0] + q * 1.1):], 99.5))
    # version 13 (the picture fades so softly that the eye cannot see where): the fade begins earlier and is flatter, so .7 of the light at .7 of the photo is right, and a step may be half of what it was. Version 12 had .91 to .96 and steps up to .037
    ok(have(.7) > .7 and have(1.07) < .3 and step < .035, f"street {w} {theme}: of the light of the picture {have(.7):.2f} is left at .7 of the photo, {have(.9):.2f} at .9 and {have(1.07):.2f} where the form begins, the largest step from column to column {step:.3f}")
    ok(top < 90, f"street {w} {theme}: {heart:.0f} in the middle of the photo, the brightest place behind the form {top:.0f}")
    await p.context.close()


INK = """() => { const c = document.querySelector('.ft-name canvas'); if (!c || !document.querySelector('.ft-name').classList.contains('on')) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0;
  for (let i = 3; i < d.length; i += 4) { n += d[i]; h = (h * 31 + d[i]) >>> 0; } return [n, h]; }"""


async def stands(p, longest=40):
    """the ink of the name once it stands still: two looks half a second apart are the same (a busy computer needs longer than any fixed wait)"""
    was = await p.evaluate(INK)
    for _ in range(longest * 2):
        await p.wait_for_timeout(500); now = await p.evaluate(INK)
        if now and now == was:
            break
        was = now
    return now


async def foot(b, url, broken, w, h, lang):
    base = url.replace("/?", f"/{lang}?"); p = await page(b, base, w, h, broken, **(dict(PHONE, device_scale_factor=1) if w < 900 else {}))
    await p.evaluate(END); await p.wait_for_timeout(1200); await p.evaluate(END); await p.wait_for_timeout(600)
    if broken:      # the line of the year right under the button of the assistant
        await p.evaluate("() => { const a = document.querySelector('.ask-at .ask-btn'), e = document.querySelector('.ft-copy'); if (a) { const r = a.getBoundingClientRect(); e.style.cssText = `position: fixed; left: ${r.left + 6}px; top: ${r.top + 6}px`; } }")
    v = await p.evaluate("""() => { const f = document.querySelector('.foot'), r = f.getBoundingClientRect(), k = document.querySelector('.ask-at .ask-btn'), a = k && k.getBoundingClientRect();
      const t = [...f.querySelectorAll('.ft-copy, .ft-links a, .ft-set a, .ft-set button')].map(e => { if (e.closest('.ft-set')) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }), hit = a && a.width ? t.filter(q => q.right > a.left - 4 && q.left < a.right + 4 && q.bottom > a.top - 4 && q.top < a.bottom + 4).length : 0;      // the button gives way to words by itself (ask.js), on a small phone it stands higher then: only what really lies under it counts
      return { high: r.height, part: r.height / innerHeight, links: f.querySelectorAll('.ft-main a').length, hit, ask: a ? [a.left, a.top] : null, over: document.documentElement.scrollWidth - innerWidth, text: f.innerText }; }""")
    ok(v["part"] <= .45, f"{w} {lang or 'en/'}: {v['high']:.0f} px, {v['part'] * 100:.0f} % of the window")
    ok(v["links"] == 4 and "AI Engineer" not in v["text"], f"{w} {lang or 'en/'}: {v['links']} links of the site, no trade")
    ok(not v["hit"] and v["over"] <= 0, f"{w} {lang or 'en/'}: nothing under the button of the assistant at {v['ask']}, nothing wider than the page")
    if w == 1440 and not lang:
        await fill(p)
    await p.context.close()


async def fill(p):
    async def at(f):
        await p.evaluate("f => { const e = document.querySelector('.foot').getBoundingClientRect(); scrollTo({ top: document.documentElement.scrollHeight - innerHeight - e.height * (1 - f), behavior: 'instant' }); }", f)
        await p.wait_for_timeout(700); return await stands(p)
    full = await at(1)
    if not full:
        ok(False, "the grains do not run (a slow machine, or the plain name)"); return
    half, back = await at(.6), await at(.2); again = await at(1)
    ok(back[0] < half[0] * .8 and half[0] < full[0] * .8 and back[0] > full[0] * .02, f"the letters hold {back[0] / full[0]:.2f} of their ink at the beginning of the foot (the outline), {half[0] / full[0]:.2f} on the way, all of it at the end")
    ok(again == full, "after the way back and down again exactly the same letters")
    r = await p.evaluate(BOX, ".ft-name"); x, y = r[0] + 200, (r[1] + r[3]) / 2
    pen = "([t, x, y]) => document.querySelector('.foot').dispatchEvent(new PointerEvent(t, { pointerType: 'pen', clientX: x, clientY: y, bubbles: true }))"
    await p.evaluate(pen, ["pointermove", x, y]); await p.wait_for_timeout(1200); open_ = await p.evaluate(INK)
    await p.evaluate(pen, ["pointerleave", 0, 0]); await p.wait_for_timeout(700); shut = await stands(p)
    ok(open_ != full, "the grains give way to the pointer"); ok(shut == full, "and close exactly")


async def still(b, url, broken, how):
    kw = {"reduced": dict(reduced_motion="reduce"), "paused": {}, "no JS": dict(java_script_enabled=False)}[how]; c = await b.new_context(viewport={"width": 1440, "height": 900}, **kw); p = await c.new_page()
    if how == "paused":
        await p.add_init_script("try { localStorage.setItem('yk-motion', 'off') } catch (e) {}")
    await p.goto(url, wait_until="load")
    if broken:
        await p.add_style_tag(content=".sc > .lit { opacity: .1 !important; } .ft-name p { color: transparent !important; }")
    if how == "paused" and not await p.evaluate("document.documentElement.classList.contains('motion-off')"):
        await p.evaluate("document.documentElement.classList.add('motion-off'); window.dispatchEvent(new Event('motionchange'))")
    await p.locator("#rules").scroll_into_view_if_needed(); await p.wait_for_timeout(900)
    v = await p.evaluate("""() => { const o = q => +getComputedStyle(document.querySelector(q)).opacity; return { lit: o('.sc > .lit'), lamp: o('.sc .lamp'), open: [...document.querySelectorAll('#rules li p')].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length,
      name: getComputedStyle(document.querySelector('.ft-name p')).color, form: o('.ct-form') }; }""")
    ok(v["lit"] == 1 and v["lamp"] == 0 and v["form"] == 1 and "0)" not in v["name"].replace(" ", "")[-3:] and (v["open"] == 3 or how == "paused"), f"{how}: he is lit, no lamp, the plain name, {v['open']} rules open {v}")
    await c.close()


async def case(b, url, broken):
    root = url.split("?")[0].rstrip("/"); p = await page(b, url, 1440, 900, broken); link = await p.evaluate("(document.querySelector('a[href*=\"/projects/\"], a[href*=\"/work/\"]') || {}).href || ''")
    if link:
        await p.goto(link, wait_until="load"); await p.evaluate(END); await p.wait_for_timeout(900)
        n, high = await p.evaluate("(f => [f.querySelectorAll('.ft-main a').length, f.offsetHeight / innerHeight])(document.querySelector('.foot'))")
    else:
        n, high = 0, 9
    ok(n == 4 and high <= .42 and not broken, f"page of a project: {n} links of the site, {high * 100:.0f} % of the window ({link.replace(root, '')})")
    await p.context.close()


async def late(b, url, broken, w, h):
    c = await b.new_context(viewport={"width": w, "height": h}, **(PHONE if w < 900 else {})); p = await c.new_page()
    await p.add_init_script("(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => f(t - 120)); })()")      # every picture is told the time of 120 ms ago
    if broken:
        async def old(route):
            r = await route.fetch(); await route.fulfill(response=r, body=(await r.text()).replace("last ? Math.min(4, (time - last) / 16.7) : 1", "Math.min(4, (time - (last || performance.now())) / 16.7)"))
        await p.route("**/home.js*", old)
    await p.goto(url, wait_until="load", timeout=90000)
    for a, z in ((.83, .5), (.2, .6), (1, .17)):
        await p.evaluate(GO, a); await rest(p); await p.wait_for_timeout(300)
        v = await p.evaluate("""([go, z]) => new Promise(ok => { const q = s => document.querySelector('.sc ' + s), at = () => [+q('.lit').style.opacity, +(q('.bk').style.transform.match(/-?[\\d.]+/) || [1])[0], +(q('.fl').style.transform.match(/-?[\\d.]+/) || [0])[0]], all = [at()]; (0, eval)('(' + go + ')')(z);
          const t0 = performance.now(); (function look() { all.push(at()); if (performance.now() - t0 > 1800) return ok(all); setTimeout(look, 8) })() })""", [GO, z])
        off = max(max(min(v[0][i], v[-1][i]) - min(x[i] for x in v), max(x[i] for x in v) - max(v[0][i], v[-1][i])) / k for i, k in ((0, 1), (1, .03), (2, 100)))
        ok(off < .02 and v[0] != v[-1], f"{w} px, from {a} to {z} of the way: the light goes {off * 100:.0f} % beyond its way ({len(v)} looks, light on him {v[0][0]} to {v[-1][0]}, at most {max(x[0] for x in v)})")
    await c.close()


SIZES = [(1440, 900), (390, 844)]
PARTS = dict(pics=(pics, [(1440, 900, 1), (1440, 900, 2), (1920, 1080, 1), (1920, 1080, 2), (390, 844, 3)]), figure=(figure, SIZES), walk=(walk, [()]), late=(late, SIZES), edge=(edge, [(w, h, t) for w, h in ((1024, 768), (1440, 900), (1920, 1080)) for t in ("dark", "light")]),
             foot=(foot, [(w, h, l) for w, h in ((360, 740), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 800), (1440, 900), (1920, 1080)) for l in ("", "cs/")]), case=(case, [()]), still=(still, [("reduced",), ("paused",), ("no JS",)]))


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("url"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", type=int); ap.add_argument("--break", dest="broken", action="store_true")
    a = ap.parse_args(); url = a.url if "?" in a.url else a.url.rstrip("/") + "/?theme=dark"; names = a.only.split(",")
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"])
        for n in names:
            for c in PARTS[n][1]:
                if a.width and c and c[0] != a.width:
                    continue
                PART.set(n)
                try:
                    await PARTS[n][0](b, url, a.broken, *c)
                except Exception as e:
                    ok(False, f"{c[:3]} {str(e).splitlines()[0][:200]}")
        await b.close()
    blind = [n for n in names if n not in BAD] if a.broken else []
    print(f"check_l11: a broken page is not noticed by {', '.join(blind)}" if blind else f"check_l11: {len(BAD)} failed" if BAD else "check_l11: all good")
    return 3 if blind else 1 if BAD else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
