#!/usr/bin/env python3
"""check_s12.py URL [--break] [--walk]: the line «Any questions?» beside the button of the assistant never stands on words (version 12, 26.12.2026: on a phone and a tablet it came at the moment in which a rule of How I work was only fading in, and then lay on its sentence for 6 s).

  coming  a sentence begins to show at the very place of the line .3 s after the page has looked for free ground there: the line has to wait or go somewhere else
  later   the line stands, a sentence comes under it: .9 s later it is gone
  still   nothing comes: the line is there within 12 s, whole inside the window, on no word
  art     on a computer a picture of a project fills the corner: the line lies neither on it nor on its words (30.12.2026: it lay on four of five), and comes where the ground is free
--walk  the real thing: the visitor scrolls from the first rule to the second at sixteen moments round the time at which the line comes (390 and 768 px). It hit 3 of 32 before the repair, so green proves little by itself, red is always real.
--break gives the page the old line back: «coming», «later» and «art» have to fail then. Last line: S12 OK n checks or S12 PROBLEMS n. Exit 1 on problems."""
import argparse, asyncio, sys
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser(); ap.add_argument("url"); ap.add_argument("--break", dest="broken", action="store_true"); ap.add_argument("--walk", action="store_true"); a = ap.parse_args(); URL = a.url.rstrip("/"); bad, done = [], 0
SIZES = ((390, 844), (768, 1024), (1440, 900))
OLD = (("if (!ok || here !== seen)", "if (!ok)"), ("else if (!A.clear(r.left, r.top, r.right, r.bottom)) drop();", ""), ("!onArt(r) && ", ""))
# every 100 ms: is the line there, and what words lie under it
WATCH = """() => { const b = window.__b = { on: 0, first: 0, over: 0, long: 0, what: '', out: 0, art: 0 }, t0 = performance.now(); let run = 0; (function look() { const tip = document.querySelector('.ask-tip');
  if (tip && tip.classList.contains('on') && !tip.hidden && +getComputedStyle(tip).opacity > .3) { const q = tip.getBoundingClientRect(); b.on++; b.first = b.first || Math.round(performance.now() - t0); if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) b.out++; let hit = '';
    if (innerWidth > 900 && [...document.querySelectorAll('.sce, .p-copy')].some(e => { const c = e.getBoundingClientRect(); return c.width && Math.min(c.right, q.right) - Math.max(c.left, q.left) > 1 && Math.min(c.bottom, q.bottom) - Math.max(c.top, q.top) > 1; })) b.art++;
    for (const e of document.querySelectorAll('main h2, main h3, main p, main li, main label, main button, main a, .planted')) { if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; for (const n of e.childNodes) { if (n.nodeType !== 3 || !n.data.trim()) continue; const g = document.createRange(), k = [0, 0, innerWidth, innerHeight]; g.selectNodeContents(n); for (let x = e; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflow !== 'visible') { const c = x.getBoundingClientRect(); k[0] = Math.max(k[0], c.left); k[1] = Math.max(k[1], c.top); k[2] = Math.min(k[2], c.right); k[3] = Math.min(k[3], c.bottom); }
        for (const r of g.getClientRects()) { const l = Math.max(r.left, k[0]), t = Math.max(r.top, k[1]), m = Math.min(r.right, k[2]), u = Math.min(r.bottom, k[3]); if (m - l > 3 && u - t > 3 && l < q.right - 1 && m > q.left + 1 && t < q.bottom - 1 && u > q.top + 1) hit = n.data.trim().slice(0, 30); } } }
    if (hit) { b.over++; b.what = hit; run = run || performance.now(); b.long = Math.max(b.long, Math.round(performance.now() - run)); } else run = 0; } else run = 0; setTimeout(look, 100); })(); }"""
# a sentence at the place of the line: `when` ms after the first question for free ground there, or after the line has come
PLANT = """([kind, when]) => { const tip = document.querySelector('.ask-tip'); let set = false; const put = () => { const q = tip.getBoundingClientRect(), e = document.createElement('p'); e.className = 'planted'; e.textContent = 'A sentence that is only coming in'; e.style.cssText = `position: fixed; margin: 0; left: ${q.left}px; top: ${q.top + 8}px; width: ${q.width}px; font-size: 14px; line-height: 20px; overflow: hidden; height: 20px; opacity: 0; transition: opacity .3s; z-index: 5`; document.querySelector('main').append(e); setTimeout(() => { e.style.opacity = 1; }, when); };
  if (kind === 'coming') { const real = YK.ask.clear; YK.ask.clear = function (l, t, r, b) { const ok = real(l, t, r, b); if (!set && ok && !tip.hidden) { set = true; put(); } return ok; }; }
  else (function wait() { tip.classList.contains('on') ? put() : setTimeout(wait, 50); })(); }"""
FREE = "document.querySelector('#work, #projects, main > section:nth-of-type(2)').scrollIntoView({ behavior: 'instant' })"      # a place with free ground beside the button at every size
GO = "f => { const s = document.getElementById('rules'), t = s.querySelector('.stage'), y = parseFloat(getComputedStyle(t).top) || 0; scrollTo({ top: scrollY + s.getBoundingClientRect().top - y + (s.offsetHeight - t.offsetHeight) * f, behavior: 'instant' }); }"


def ok(good, what):
    global done
    done += 1; print(f"{'ok ' if good else 'BAD'} {what}", flush=True)
    if not good: bad.append(what)


async def new(b, w, h, path=""):
    c = await b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 900, has_touch=w < 900, device_scale_factor=1); await c.add_init_script("try { localStorage.setItem('yk-lang-seen', '1') } catch (e) {}"); p = await c.new_page()
    if a.broken:
        async def old(route):
            r = await route.fetch(); s = await r.text()
            for x, y in OLD:
                if x not in s: ok(False, f"--break finds «{x}» no more in panel.js"); print("S12: the planted fault does not fit the page any more"); sys.exit(2)
                s = s.replace(x, y)
            await route.fulfill(response=r, body=s)
        await c.route("**/panel.js*", old)
    await p.goto(f"{URL}/{path}?theme=dark", wait_until="load", timeout=60000); await p.add_style_tag(content="html, * { scroll-behavior: auto !important; }"); return p


async def scene(b, w, h, kind):
    p = await new(b, w, h); await p.evaluate(FREE); await p.evaluate(WATCH)
    if kind != "still": await p.wait_for_function("!!(window.YK && YK.ask) && typeof YK.ask.show === 'function'", timeout=20000); await p.evaluate(PLANT, [kind, 300])
    try: await p.wait_for_function("window.__b.on > 0", timeout=14000); came = True
    except Exception: came = False
    await p.wait_for_timeout(2600); r = await p.evaluate("window.__b"); planted = await p.evaluate("!!document.querySelector('.planted')"); await p.context.close(); say = f"{kind} {w}: the line {'came after ' + str(r['first']) + ' ms' if came else 'did not come'}, on words for {r['long']} ms{' («' + r['what'] + '»)' if r['what'] else ''}"
    if kind == "still": ok(came and not r["over"] and not r["out"] and not r["art"], say + (", outside the window" if r["out"] else "") + (", on a picture" if r["art"] else ""))
    else: ok(planted and r["long"] <= (0 if kind == "coming" else 950), say + ("" if planted else ", the sentence was never planted"))


async def art(b, i):
    p = await new(b, 1440, 900); await p.evaluate(WATCH); what = await p.evaluate("i => { const e = document.querySelectorAll('.sce')[i], r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight * .72, behavior: 'instant' }); return e.classList[1]; }", i)
    await p.wait_for_function("!!(window.YK && YK.ask) && typeof YK.ask.show === 'function'", timeout=20000); await p.wait_for_timeout(5000); early = await p.evaluate("window.__b.on > 0"); await p.evaluate(FREE)
    try: await p.wait_for_function("window.__b.on > 0", timeout=14000); came = True
    except Exception: came = False
    r = await p.evaluate("window.__b"); await p.context.close(); ok(came and not r["art"], f"art 1440, {what} in the corner: the line {'came there' if early else 'came further on' if came else 'never came'}{', it lay on the picture' if r['art'] else ''}")


async def walk(b, w, h, path, ms):
    p = await new(b, w, h, path); await p.evaluate(WATCH); await p.evaluate(GO, .1); await p.wait_for_timeout(ms); await p.evaluate(GO, .5); await p.wait_for_timeout(3200); r = await p.evaluate("window.__b"); await p.context.close(); return r


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"]); gate = asyncio.Semaphore(3)
        async def run(f, *x):
            async with gate:
                try: return await f(b, *x)
                except Exception as e: ok(False, f"{x}: {str(e).splitlines()[0][:160]}")
        if a.walk:
            for w, h in SIZES[:2]:
                got = await asyncio.gather(*(run(walk, w, h, l, ms) for l in ("", "cs/") for ms in range(3400, 6600, 400))); got = [g for g in got if g]; hit = [g["what"] for g in got if g["long"] > 700]; ok(not hit and sum(g["on"] > 0 for g in got) >= 4, f"walk {w}: {len(got)} visitors, {sum(g['on'] > 0 for g in got)} saw the line, on words {hit or 'never'}")
        else:
            await asyncio.gather(*(run(scene, w, h, k) for w, h in SIZES for k in ("coming", "later", "still")), *(run(art, i) for i in range(5)))
        await b.close()
    if a.broken:
        found = [k for k in ("coming", "later", "art") if any(x.startswith(k) for x in bad)]; print(f"S12: the old line is {'noticed in ' + ' and '.join(found) if len(found) == 3 else 'NOT NOTICED'}"); return 0 if len(found) == 3 else 3
    print(f"S12 PROBLEMS {len(bad)}" if bad else f"S12 OK {done} checks"); return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
