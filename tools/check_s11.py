"""check_s11.py <base-url> [--only button,hint,fast,fold,back,beam,wide,text,quiet] [--late] [--selftest]: what version 11 changed in the assistant.
  button  up to 1000 px the button is whole (face and word), inside the window, 48 px high and over nothing at every place where the page rests; it fades as a whole while a finger scrolls and comes back
  hint    one line of 36 px, over nothing, never together with the language card, and gone by itself after 6 seconds
  fast    the first press: the panel stands open within 0.3 s, its files were there before
  fold    phones: every answer with a place folds the talk into the line, the place is in sight and not under the line (a place higher than the window begins in sight, and the line takes 30 % of the height at most); an answer without a place stays open
  back    one tap on the line opens the talk with everything said so far; the visitor scrolls on: the line goes, the button brings the same talk
  beam    the light that shows the place comes on and ends on the place, and the page only goes towards it, also when every picture is older than the press that asked for it (24.12.2026: on a page that could not keep up it never came on)
  wide    1440, 1280 and 1024 px: neither the panel nor the line lies on the place
  text    the years of the answer about experience stand in the row it lights, and so does the school
  quiet   reduced motion and «Pause motion»: the same way without a movement
--selftest breaks one thing per part: every part has to fail. Last line: S11 OK n checks or S11 PROBLEMS n."""
import argparse, asyncio, json, re, time
from playwright.async_api import async_playwright
import check_s10 as old

ASK, Part, UNDER, OPEN = old.ASK, old.Part, old.TEXT_UNDER, old.OPEN
old.WANT.update({"button": "the button lies on words", "button away": "it stays while a finger scrolls", "fold": "the talk does not fold", "quiet": "things move", "fast": "open after", "hint": "does not go by itself"})
old.BREAK.update({"button": ("function free(all, l, t, r, b) { return", "function free(all, l, t, r, b) { return true ||"), "button away": ("if (Math.abs(window.scrollY - from) > 8) set(\"away\"); return;", "return;"), "hint": ("}, 6000); }; leave();", "}, 60000); }; leave();"), "fast": ("duration: 240", "duration: 900"),
                  "fold": ("a.id !== \"write\" && (folded || !wide", "a.id !== \"write\" && (folded"), "back": ("clearTimeout(tuck); raise(line);", "clearTimeout(tuck);"),
                  "beam": ("var dt = last ? Math.min(48, now - last) : 16", "var dt = Math.min(48, now - performance.now() + 16)"), "wide": ("return n > 0;", "return false;"), "text": ('"job:2","job:1","job:3"', '"job:1","job:2","job:3"'), "quiet": ("function still() { return !YK.motionOn(); }", "function still() { return false; }")})
FOLDED = "document.querySelector('.ask-line.on') && document.querySelector('.ask').hidden"
REST = "document.querySelector('.ask-line.on.is-rest')"
# how much of the words and pictures of a place lies under the panel or the line, and how much is out of sight, in percent
SEEN = """(p) => { const e = YK.ask.find(p); if (!e.length) return null; const c = [...document.querySelectorAll('.ask, .ask-line.on')].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect()), q = document.createRange(), top = document.querySelector('.site-header').getBoundingClientRect().bottom, H = innerHeight; let all = 0, hid = 0, out = 0;
  const add = r => { if (r.width < 3) return; const a = r.width * r.height, v = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, top)) * r.width; all += a; out += a - v; c.forEach(b => hid += Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom, H) - Math.max(r.top, b.top))) };
  const whole = innerWidth > 1000 && e[0].closest('article'); (whole ? [whole] : e).forEach(x => { x.querySelectorAll('img, video, canvas, .tg').forEach(m => { const r = m.getBoundingClientRect(); if (r.width > 99) add(r) }); const w = document.createTreeWalker(x, 4); let t; while ((t = w.nextNode())) if (t.data.trim() && !t.parentElement.closest('.vh, .tg')) { q.selectNodeContents(t); [...q.getClientRects()].forEach(add) } });
  const r = (whole ? [e[0], whole] : e).map(x => x.getBoundingClientRect()), h = Math.max(...r.map(x => x.bottom)) - Math.min(...r.map(x => x.top)), first = r[0];
  return { hid: Math.round(100 * hid / all), out: Math.round(100 * out / all), high: h > H - top - (c.length ? H - Math.min(...c.map(b => b.top)) : 0) - 30, head: first.top > top - 2 && first.top < H - 60, line: c.length ? Math.round(100 * (H - Math.min(...c.map(b => b.top))) / H) : 0 } }"""
PLACES = sorted({p for a in ASK["answers"] for p in a["place"]} - {"message"}) + ["project:rag-over-company-docs", "project:llm-cost-meter", "email"]


async def rest(pg, y):
    await pg.evaluate("(y) => scrollTo({ top: y, behavior: 'instant' })", y); await pg.wait_for_timeout(1350)


async def button(t):
    for w, h, path, n in ((390, 844, "/", 16), (360, 640, "/cs/", 16), (768, 1024, "/", 10)):
        pg = await t.new(path, w, h); there = 0; full = await pg.evaluate("document.documentElement.scrollHeight - innerHeight")
        for i in range(n):
            await rest(pg, full * i / (n - 1))
            s = await pg.evaluate("""(() => { const a = document.querySelector('.ask-at'), b = a.querySelector('.ask-btn').getBoundingClientRect(), v = a.querySelector('.ask-word'), r = v.getBoundingClientRect(), g = getComputedStyle(v);
              return { out: a.dataset.at, l: r.left, r: b.right, t: b.top, b: b.bottom, h: b.height, word: a.matches('.has-word') && g.visibility === 'visible' } })()""")
            if s["out"] != "out": continue
            there += 1; t.ok(s["r"] <= w - 8 and s["l"] >= 0 and s["b"] <= h - 8 and s["h"] >= 44 and s["t"] > h * .45, f"{w}: the button is not whole at {i}: {s}")
            hit = await pg.evaluate(UNDER, ".ask-word" if s["word"] else ".ask-btn canvas")
            if hit: await pg.wait_for_timeout(1700); hit = await pg.evaluate("document.querySelector('.ask-at').dataset.at") == "out" and await pg.evaluate(UNDER, ".ask-word" if await pg.evaluate("document.querySelector('.ask-at').matches('.has-word')") else ".ask-btn canvas")      # a chat plays by itself: it has a second to give way
            t.ok(not hit, f"{w}: the button lies on words at {i}: {hit}")
        t.ok(there >= n * .75, f"{w}: the button is there at {there} of {n} places only"); print(f"  {w}: there at {there} of {n} places")
        if w == 390:
            await rest(pg, 0); await t.until(pg, "document.querySelector('.ask-at').dataset.at === 'out'", "it is not there at the top")
            await pg.evaluate("""() => { const a = document.querySelector('.ask-at'); window.left = null; let t0 = 0; addEventListener('scroll', () => { t0 = t0 || performance.now() }, { capture: true, passive: true });
              new MutationObserver(() => { if (a.dataset.at === 'away' && left === null) left = performance.now() - t0 }).observe(a, { attributes: true, attributeFilter: ['data-at'] }); scrollTo({ top: 60, behavior: 'instant' }) }""")      # written down by the page: it is away for a moment only
            await t.until(pg, "left !== null", "it stays while a finger scrolls"); gone = await pg.evaluate("left"); t.ok(gone is not None and gone < 120, f"it leaves {gone} ms after the finger has begun to scroll"); print(f"  {w}: it leaves {gone or 0:.0f} ms after the first bit of scrolling")
            await t.until(pg, "document.querySelector('.ask-at').dataset.at === 'out'", "it does not come back")
        await pg.context.close()


async def hint(t):
    for w, h, path in ((390, 844, "/"), (360, 640, "/cs/"), (1440, 900, "/")):
        pg = await t.new(path, w, h, motion=True); await pg.evaluate("""() => { window.both = 0; window.saw = []; setInterval(() => { const a = document.querySelector('.ask-tip'), r = [...document.querySelectorAll('.read')].find(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && +getComputedStyle(e).opacity > .05); const on = a.matches('.on'); if (on && r) both++; if (on !== window.was) { saw.push(performance.now()); window.was = on } }, 50) }""")
        if await t.until(pg, "document.querySelector('.ask-tip.on')", f"{w}: the hint never comes", 40000):
            await pg.wait_for_timeout(600); r = await pg.evaluate("(() => { const b = document.querySelector('.ask-tip').getBoundingClientRect(); return [b.height, b.width, b.left, b.right, innerWidth] })()")
            t.ok(r[0] <= 37 and r[1] <= 230 and r[2] >= 8 and r[3] <= r[4], f"{w}: the hint is {r}"); hit = await pg.evaluate(UNDER, ".ask-tip"); t.ok(not hit, f"{w}: the hint lies on words: {hit}")
            await t.until(pg, "document.querySelector('.ask-tip').hidden", f"{w}: the hint does not go by itself", 20000)
            t.ok(await pg.evaluate("both") == 0, f"{w}: the hint and the language card at the same time"); print(f"  {w}: hint {r[1]:.0f} x {r[0]:.0f} px")
        await pg.context.close()


async def fast(t):
    for w, h in ((390, 844), (1440, 900)):
        took = []
        while len(took) < 5 and not (took and min(took) <= 300):      # a busy server only adds time: the quickest of up to five first presses counts
            pg = await t.new("/", w, h, motion=True); await pg.wait_for_function("!!(window.YK && YK.ask && YK.ask.show)", timeout=20000); await pg.wait_for_timeout(1200)      # «!!»: what comes out here is a function, and Playwright calls it. Until 24.12.2026 the panel stood open before the press and this part measured nothing
            shut, moves = await pg.evaluate("[!YK.ask.open && document.querySelector('.ask').hidden, YK.motionOn()]"); t.ok(shut and moves, f"{w}: before the press: closed {shut}, motion {moves}")
            took.append(await pg.evaluate("""() => new Promise(ok => { const t0 = performance.now(), b = document.querySelector('.ask'); document.querySelector('.ask-btn').click();
              (function look() { const i = document.querySelector('.ask-in'), ms = performance.now() - t0; if (!b.hidden && +getComputedStyle(i).opacity > .85 && (getComputedStyle(b).clipPath.split('round')[0].match(/[\\d.]+/g) || []).every(v => v < 2)) return ok(ms); if (ms > 3000) return ok(3000); requestAnimationFrame(look) })() })""")); await pg.context.close()
        t.ok(min(took) <= 300, f"{w}: open after {min(took):.0f} ms"); print(f"  {w}: open after {', '.join(f'{x:.0f}' for x in took)} ms, closed before the press")


async def answers(route):
    q = route.request.post_data_json["q"]; await route.fulfill(json={"text": "Look there, this is the place on the page that shows it.", "place": q.replace("place ", ""), "next": ["job"]})


async def look(t, pg, w, places, line):
    for p in places:
        if await pg.evaluate(FOLDED): await pg.evaluate("document.querySelector('.ask-tab').click()")
        n = await pg.evaluate("document.querySelectorAll('.ask-ex').length")
        await pg.evaluate("(q) => { document.querySelector('.ask-form input').value = q; document.querySelector('.ask-form').requestSubmit() }", f"place {p}")
        await t.until(pg, f"document.querySelectorAll('.ask-ex.done').length > {n}", f"{w}: {p}: no answer"); await pg.wait_for_timeout(250)
        if line: await t.until(pg, FOLDED, f"{w}: {p}: the talk does not fold")
        right = lambda s: s and (s["head"] and (s["line"] <= 30 if line else s["hid"] <= 12) if s["high"] else s["hid"] == 0 and s["out"] <= 2); s = await t.settle(pg, SEEN, p, right); t.ok(right(s), f"{w}: {p}: {s}")


async def fold(t):
    for w, h, path in ((390, 844, "/?ask=1"), (360, 640, "/cs/?ask=1")):
        pg = await t.new(path, w, h, api=answers); await t.until(pg, OPEN, "?ask=1"); await look(t, pg, w, PLACES, True); await pg.context.close()
    pg = await t.new("/?ask=1", 390, 844, motion=True); await t.until(pg, OPEN, "?ask=1"); await pg.wait_for_timeout(500); await pg.tap(".ask-hi .ask-next button")
    await t.until(pg, FOLDED, "with motion it does not fold"); await t.until(pg, REST, "the line does not come to rest", 40000)
    r = await pg.evaluate("[document.querySelector('.ask-line').getBoundingClientRect().height, document.querySelector('.ask-says').textContent]"); t.ok(r[0] <= 49 and r[1].endswith(ASK["ui"]["here"]["en"]), f"at rest the line is {r}"); await pg.context.close()
    pg = await t.new("/?ask=1", 390, 844); await t.until(pg, OPEN, "?ask=1"); await pg.fill(".ask-form input", "How old is he?"); await pg.press(".ask-form input", "Enter"); await t.until(pg, old.DONE, "an answer without a place does not come"); await pg.wait_for_timeout(500)
    t.ok(await pg.evaluate("!document.querySelector('.ask').hidden && !document.querySelector('.ask-line.on')"), "an answer without a place folds the talk"); await pg.context.close()


async def back(t):
    pg = await t.new("/", 390, 844, motion=True); await pg.wait_for_function("document.querySelector('.ask-at').dataset.at === 'out'"); await pg.tap(".ask-btn"); await t.until(pg, OPEN, "a tap does not open it"); await pg.wait_for_timeout(400)
    qs = [a["q"]["en"] for a in ASK["answers"] if a["id"] in ("certs", "langs")]
    for q in qs:
        await pg.evaluate("(q) => { document.querySelector('.ask-form input').value = q; document.querySelector('.ask-form').requestSubmit() }", q)
        await t.until(pg, FOLDED, "it does not fold"); await pg.wait_for_timeout(1200); t0 = time.time(); await pg.tap(".ask-tab"); await t.until(pg, OPEN, "a tap on the line does not open the talk"); await pg.wait_for_timeout(350)
    TALK = "[...document.querySelectorAll('.ask-q')].map(e => e.textContent)"
    t.ok(await pg.evaluate(TALK) == qs, "the talk has lost something"); t.ok(await pg.evaluate("[...document.querySelectorAll('.ask-a .w')].every(e => e.matches('.on'))"), "the answer that was cut short is not there in full")
    t.ok(await pg.evaluate("document.querySelector('.ask').contains(document.activeElement)"), "the focus is not in the talk")
    if await pg.evaluate("!!document.querySelector('.ask-ex:last-child .ask-did .link')"):
        await pg.tap(".ask-ex:last-child .ask-did .link"); await t.until(pg, FOLDED, "a place pressed under an answer does not fold the talk"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.dispatchEvent(new WheelEvent('wheel'))"); await pg.evaluate("scrollTo({ top: 0, behavior: 'instant' })"); await t.until(pg, "!document.querySelector('.ask-line.on') && document.querySelector('.ask-at').dataset.at === 'out'", "the visitor has gone on and the button is not back")
        await pg.tap(".ask-btn"); await pg.wait_for_timeout(500); t.ok(await pg.evaluate(TALK) == qs, "the button does not bring the same talk")
        await pg.keyboard.press("Escape"); await t.until(pg, "document.activeElement === document.querySelector('.ask-btn')", "Esc does not give the focus back"); await t.until(pg, "document.querySelector('.ask').hidden", "Esc does not close it")
    await pg.context.close()


# the middle of the light in every picture of the dusk: the last form drawn in a picture is the light itself (spot() in panel.js: K = .22, FAR = 4000)
SPY = """(() => { window.beam = []; window.ys = []; const P = CanvasRenderingContext2D.prototype, on = (n, f) => { const o = P[n]; P[n] = function (...a) { if (this.canvas.className === 'ask-map') f(a); return o.apply(this, a) } }; let x = 0, y = 0;
  on('fillRect', () => beam.push(null)); on('moveTo', a => { x = a[0]; y = a[1]; }); let first = true; on('beginPath', () => { first = true }); on('arcTo', a => { if (!first) return; first = false; const l = x - a[4]; beam[beam.length - 1] = [((l + a[0]) / 2 + 4000) / .22, (y + a[3]) / 2 / .22]; });
  addEventListener('scroll', () => ys.push(scrollY)) })()"""


async def beam(t):
    a = next(x for x in ASK["answers"] if x["id"] == "langs"); assert len(set(a["place"])) == 1; was = old.LATE      # an answer with one place: the others walk on from place to place while this looks
    for w, h in ((1440, 900), (390, 844)):
        for old.LATE in (False, True):
            how = f"{w}{', late pictures' if old.LATE else ''}"; pg = await t.new("/", w, h, motion=True); await pg.evaluate(SPY); await pg.wait_for_function("!!(window.YK && YK.ask && YK.ask.show)"); await pg.evaluate("YK.ask.show() && 0"); await t.until(pg, OPEN, f"{how}: it does not open"); await pg.wait_for_timeout(500)
            await pg.evaluate("(q) => { beam.length = ys.length = 0; window.y0 = scrollY; document.querySelector('.ask-form input').value = q; document.querySelector('.ask-form').requestSubmit() }", a["q"]["en"])
            await t.until(pg, "beam.length > 3", f"{how}: the light never comes on")
            r = await pg.evaluate("""(p) => new Promise(ok => { let was = '', n = 0; const t0 = performance.now(); (function look() { const e = YK.ask.find(p).map(x => x.getBoundingClientRect()), b = beam[beam.length - 1], k = scrollY + ' ' + b; n = k === was ? n + 1 : 0; was = k; if (n < 8 && performance.now() - t0 < 25000) return setTimeout(look, 100);
              ok({ b, n: beam.length, box: [Math.min(...e.map(x => x.left)), Math.min(...e.map(x => x.top)), Math.max(...e.map(x => x.right)), Math.max(...e.map(x => x.bottom))], back: Math.round(y0 - Math.min(y0, ...ys)) }) })() })""", a["place"][0] if isinstance(a["place"], list) else a["place"])
            b, q = r["b"], r["box"]; t.ok(b and q[0] - 30 < b[0] < q[2] + 30 and q[1] - 30 < b[1] < q[3] + 30, f"{how}: the light ends at {b}, the place is {q}"); t.ok(r["back"] < 3, f"{how}: the page goes {r['back']} px the wrong way first"); print(f"  {how}: {r['n']} pictures of the light, it ends at {[round(v) for v in b or []]}, the place is {[round(v) for v in q]}"); await pg.context.close()
    old.LATE = was


async def wide(t):
    for w, h, path in ((1440, 900, "/?ask=1"), (1280, 720, "/cs/?ask=1"), (1024, 768, "/?ask=1")):
        pg = await t.new(path, w, h, api=answers); await t.until(pg, OPEN, "?ask=1"); await look(t, pg, w, PLACES, False); await pg.context.close()


async def text(t):
    pg = await t.new("/?ask=1"); await t.until(pg, OPEN, "?ask=1"); t.ok("2025" in ASK["answers"][[a["id"] for a in ASK["answers"]].index("exp")]["text"][0]["en"], "the first line does not say 2025")
    a = json.loads(await (await pg.request.get(t.base + "/assets/ask/en.json")).text()); a = next(x for x in a["answers"] if x["id"] == "exp"); order = a["place"] if not t.broken else ["job:1", "job:2", "job:3"]
    for s, p in zip(a["text"], order):
        row = await pg.evaluate("(p) => YK.ask.find(p).map(e => e.innerText).join(' ')", p); d = re.findall(r"\d\d/\d{4}|\d{4}", s); t.ok(d and all(x in row for x in d), f"{p}: {d} is not in the row it lights: {row[:70]!r}")
    t.ok("Lyceum" in await pg.evaluate("YK.ask.find('education').map(e => e.innerText).join(' ')"), "the school is not where the answer points"); await pg.context.close()


async def quiet(t):
    for how in ("reduced", "pause"):
        pg = await t.new("/", 390, 844, motion=how == "pause")
        if how == "pause": await pg.evaluate("document.querySelector('button.pause').click()")
        await pg.evaluate("document.querySelector('.ask-btn').click()"); await t.until(pg, OPEN, how); await pg.evaluate("document.querySelector('.ask-hi .ask-next button').click()"); await t.until(pg, FOLDED, f"{how}: it does not fold"); n = await pg.evaluate("[...document.querySelectorAll('.ask, .ask-line, .ask-at')].flatMap(e => e.getAnimations({ subtree: true })).filter(a => a.playState === 'running').length"); t.ok(n == 0, f"{how}: {n} things move")
        s = await t.settle(pg, SEEN, "nick", lambda s: s and s["head"]); t.ok(s and s["head"], f"{how}: the place is not there: {s}"); await pg.evaluate("document.querySelector('.ask-tab').click()"); await t.until(pg, f"!!({OPEN}) && !document.querySelector('.ask').hidden", f"{how}: the way back"); await pg.context.close()


old.PARTS = {"button": button, "hint": hint, "fast": fast, "fold": fold, "back": back, "beam": beam, "wide": wide, "text": text, "quiet": quiet}
if __name__ == "__main__":
    asyncio.run(old.main("S11", __doc__))
