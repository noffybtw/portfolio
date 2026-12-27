"""check_p10.py <base-url> [--only line,scenes,panel,phone,all,all-cs,still] [--selftest]: the projects of the home page: the line, the scenes, the panel (version 11 has one scene per project and no steps).
  line    the line draws itself with the scroll and goes back, every disc lights up when it is reached, headings wait below the window and stand complete when they have come, at 1440 px the page has at most 16 screens
          (14 were meant for this part alone; experience, certificates, tools and languages stand in blocks of their own now, as he wished)
  scenes  every scene plays when it comes into sight and stands complete afterwards: the chat answers, the contract is filled and pressed, the exam has its two verdicts, the film stands there
  panel   a press opens the project out of its card, the address is right, Esc, the button, a press outside and back close it, the focus returns, forward and a shared address open it,
          a press during the way turns it round, ctrl + press is left to the browser
  phone   390 and 360 px with touch: a straight line at the left, nothing wider than the screen, the sheet is as high as the screen, a long pull closes it, a short one does not
  all     every project of the page opens with its name, sentence, route, picture and links; all-cs: in Czech
  still   with reduced motion and without JavaScript everything stands there complete, nothing moves, the links lead to the pages
--selftest breaks one thing per part in the browser: every part has to fail. Last line: P10 OK n checks or P10 PROBLEMS n."""
import argparse, asyncio, json, pathlib, re
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK = json.loads((ROOT / "content/site.json").read_text(encoding="utf8"))["work"]["items"]
BREAK = {"line": ('classList.toggle("on", y >=', 'classList.toggle("on", 0 * y >'), "scenes": ("if (on || set) plan.rest();", ""),
         "panel": ("from.focus({ preventScroll: true })", "0"), "phone": ("way > 120 ||", "way > 9999 ||"), "all": ("f.appendChild(flow)", "0"), "all-cs": ("f.appendChild(fig)", "0"), "still": ("goal = YK.reduce.matches ||", "goal = false &&")}
OPENED = "document.querySelector('.pj').open && !document.querySelector('.pj-in[aria-busy]') && !document.querySelector('.pj-fly')"
CLOSED = "!document.querySelector('.pj').open"


class Page:
    def __init__(self, base, browser, part, broken):
        self.base, self.browser, self.part, self.broken, self.n, self.bad = base, browser, part, broken, 0, []

    async def new(self, path="/", w=1440, h=900, **more):
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, has_touch=w < 700, is_mobile=w < 700, **more)
        if self.broken:
            async def spoil(route):
                r = await route.fetch(); t = await r.text(); a, b = BREAK[self.part]
                await route.fulfill(response=r, body=t.replace(a, b))
            await ctx.route(re.compile(r"\.js(\?|$)"), spoil)          # the address carries ?v=
        pg = await ctx.new_page(); pg.set_default_timeout(30000)
        pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}"))
        await pg.goto(self.base + path)
        return pg

    def ok(self, good, what):
        self.n += 1
        if not good:
            self.bad.append(f"{self.part}: {what}"); print("  FAIL", self.bad[-1], flush=True)

    async def until(self, pg, js, what, ms=12000):
        try:
            await pg.wait_for_function(js, timeout=ms); self.ok(True, what)
        except Exception:
            self.ok(False, what)


async def to(pg, sel, at=.4):
    await pg.evaluate("([s, a]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: r.top + scrollY - innerHeight * a, behavior: 'instant' }) }", [sel, at])


async def line(t):
    pg = await t.new()
    screens = await pg.evaluate("document.documentElement.scrollHeight / innerHeight")
    t.ok(screens <= 16, f"the page has {screens:.2f} screens, more than 16")
    t.ok(await pg.evaluate("document.querySelectorAll('.p.on').length") == 0, "a disc is lit before the line has come")
    t.ok(await pg.evaluate("document.querySelectorAll('.work h2 .wd.dim').length") > 0, "the words of the heading are bright before they come")
    for i, x in enumerate(WORK):
        await to(pg, f"#{x['slug']} .disc", .52)      # version 11: the number stands beside the name, under the picture; the light runs at .62 of the window
        await t.until(pg, f"document.querySelectorAll('.p.on').length === {i + 1}", f"disc {i + 1} is not the last one lit")
        a = await pg.evaluate("""() => { const c = document.querySelector('.rt-cut').getBoundingClientRect(), l = document.querySelector('.rt-light').getBoundingClientRect(), d = [...document.querySelectorAll('.p.on .disc')].pop().getBoundingClientRect();
          return [c.bottom - d.bottom, document.querySelector('.rt.inside') ? 1 : l.top - c.bottom] }""")          # version 12: the number is the door of the scene, behind it the light is inside
        t.ok(a[0] > -30 and 0 < a[1] < 60, f"the light is not just ahead of the line at {x['slug']}: {a}")
        card = await pg.evaluate("s => ({ one: document.querySelector(s + ' .one').innerText, v: document.querySelector(s + ' .proof b').innerText, now: document.querySelector(s + ' .proof').innerText })", f"#{x['slug']}")
        flat = lambda s: "".join(c for c in s if c.isalnum())
        t.ok(flat(card["one"]) == flat(x["one"]["en"]) and flat(card["v"]) == flat(x["v"]["en"]) and flat(card["now"]).endswith(flat(x["now"]["en"])), f"the card of {x['slug']} is not what content says: {card}")
    t.ok(await pg.evaluate("document.querySelectorAll('.work h2 .wd.dim').length") == 0, "the heading has passed and is not bright")
    await to(pg, "#nick .disc", .5)
    await t.until(pg, "document.querySelectorAll('.p.on').length === 1", "the line does not go back")
    # the line passes through every disc
    off = await pg.evaluate("""() => { const p = document.querySelector('.rt > svg path'), r = document.querySelector('.rt').getBoundingClientRect(), n = p.getTotalLength(), pts = []; for (let i = 0; i <= 2000; i++) { const q = p.getPointAtLength(n * i / 2000); pts.push([q.x + r.left, q.y + r.top]); }
      return Math.max(...[...document.querySelectorAll('.disc, .rt-dot')].map(d => { const b = d.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return Math.min(...pts.map(q => Math.hypot(q[0] - x, q[1] - y))); })) }""")
    t.ok(off < 3, f"the line misses a disc by {off:.1f} px")


PLAY = {"nick": ".tg .soon", "subtitle-translator": ".film .cur.on", "documents-agent": ".deal.plays", "agent-eval-harness": ".exam.plays", "video-pipeline": ".movie.plays"}
FULL = {"nick": "[...document.querySelectorAll('.tg-log li')].filter(l => !l.hidden && !l.classList.contains('tg-dots')).slice(-6).some(l => !l.classList.contains('soon') && /turned off your PC/.test(l.innerText))",
        "subtitle-translator": "document.querySelector('.tip.on b')?.innerText === 'zapeklitý'",
        "documents-agent": "[...document.querySelectorAll('.dl-r b, .dl-end')].every(b => getComputedStyle(b).opacity === '1') && getComputedStyle(document.querySelector('.dl-ok svg')).display !== 'none' && !document.querySelector('.dl-fly')",
        "agent-eval-harness": "document.querySelector('.xm-n b').innerText === '18' && document.querySelector('.xm-r .on') === document.querySelector('.xm-r :last-child') && [...document.querySelectorAll('.xm-r .on, .xm-d i')].every(b => getComputedStyle(b).opacity === '1')",
        "video-pipeline": "[...document.querySelectorAll('.mo-film, .mo-pics span')].every(b => getComputedStyle(b).opacity === '1')"}


async def scenes(t):
    pg = await t.new()
    for x in WORK:
        s = x["slug"]
        await to(pg, f"#{s} .p-scene", .2)
        await t.until(pg, f"document.querySelector('{PLAY[s]}')", f"{s}: the scene does not play", 6000)
        await t.until(pg, f"(s => !['subtitle-translator', 'video-pipeline'].includes(s) ? !document.querySelector('{PLAY[s]}') || s === 'nick' : true)('{s}') && {FULL[s]}", f"{s}: the scene does not end complete", 9000)


async def panel(t):
    pg = await t.new()
    await to(pg, "#nick", .15); await pg.wait_for_timeout(300)
    where = await pg.evaluate("scrollY")
    card = await pg.evaluate("(() => { const r = document.querySelector('#nick .p-copy').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()")
    await pg.evaluate("document.addEventListener('click', () => { const s = document.querySelector('.pj-skin').getBoundingClientRect(); window.begin = [s.left, s.top, s.width, s.height] })")
    await pg.mouse.click(card[0] + 60, card[1] + 60)          # on the sentence, not on the button: the whole card is pressed
    await t.until(pg, OPENED, "a press on the card does not open the project")
    got = await pg.evaluate("begin")
    t.ok(abs(got[0] - card[0] + 24) < 30 and abs(got[1] - card[1] + 24) < 30 and abs(got[2] - card[2] - 48) < 60, f"it does not grow out of its card: {got} {card}")
    t.ok("project=nick" in pg.url, "the address does not name the project")
    t.ok(await pg.evaluate("document.activeElement.matches('.pj-x')"), "the focus is not in the panel")
    t.ok(await pg.evaluate("document.querySelector('.route').classList.contains('stands-back')"), "the page behind does not step back")
    await pg.wait_for_timeout(300)
    for _ in range(8):
        await pg.keyboard.press("Tab")
    t.ok(await pg.evaluate("document.activeElement === document.body || !!document.activeElement.closest('.pj')"), "the Tab key leaves the panel")

    async def shut(how, act):
        await act()
        await t.until(pg, CLOSED, f"{how} does not close it")
        t.ok("project=" not in pg.url, f"{how}: the address still names the project")
        t.ok(await pg.evaluate("document.activeElement.dataset.open") == "nick", f"{how}: the focus does not return")
        t.ok(abs(await pg.evaluate("scrollY") - where) < 2, f"{how}: the page has moved")
        t.ok(await pg.evaluate("!document.querySelector('.out') && getComputedStyle(document.documentElement).overflowY !== 'hidden'"), f"{how}: the page is not back as it was")

    async def again():
        await pg.keyboard.press("Enter"); await t.until(pg, OPENED, "Enter on the link does not open the project")

    await shut("Esc", lambda: pg.keyboard.press("Escape"))
    await again(); await shut("the button", lambda: pg.click(".pj-x"))
    await again(); await shut("a press outside", lambda: pg.mouse.click(12, 500))
    await again(); await shut("back", lambda: pg.go_back())
    await pg.go_forward(); await t.until(pg, OPENED, "forward does not open it again")
    await shut("Esc after forward", lambda: pg.keyboard.press("Escape"))
    # the next press may come before the browser has told that the panel is closed or gone back: it opens all the same and stays open
    await pg.keyboard.press("Enter"); await t.until(pg, OPENED, "it does not open before the quick change")
    await pg.evaluate("() => { const d = document.querySelector('.pj'); new MutationObserver((m, o) => { if (!d.open) { o.disconnect(); document.querySelector('.p-open[data-open=\"documents-agent\"]').click(); } }).observe(d, { attributes: true, attributeFilter: ['open'] }); }")
    await pg.keyboard.press("Escape"); await t.until(pg, OPENED + " && location.search.includes('documents-agent')", "a press right after closing does not open the next project"); await pg.wait_for_timeout(700)
    t.ok(await pg.evaluate(OPENED) and "documents-agent" in pg.url, "the next project closes again by itself")
    await pg.keyboard.press("Escape"); await t.until(pg, CLOSED, "Esc after the quick change does not close it"); await pg.evaluate("document.querySelector('#nick .p-open').focus({ preventScroll: true })")
    # turned round halfway: it never lands open
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(120); await pg.keyboard.press("Escape")
    await t.until(pg, CLOSED + " && !document.querySelector('.pj-fly')", "Esc on the way does not turn it round", 4000)
    for _ in range(4):          # the browser tool now and then loses the address of a new tab and says about:blank for good, even on a bare page with one link (measured 24.12.2026 16:28): once more; a page that eats the press or leads elsewhere fails every time
        new = None
        try:                    # no tab at all within 9 s: once more as well (26.12: twice so at load 20, the page itself opened it in three states)
            async with pg.context.expect_page(timeout=9000) as other:
                await pg.click("#nick .p-open", modifiers=["Control"], timeout=8000)
            new = await other.value
        except Exception: continue
        try: await new.wait_for_url("**/nick/**", timeout=8000)
        except Exception: pass
        if new.url != "about:blank": break
        await new.close()
    t.ok(new is not None and "nick" in new.url, "ctrl + press does not open the page of the project")
    t.ok(await pg.evaluate(CLOSED), "ctrl + press opens the panel as well")
    await pg.click(".exam"); await t.until(pg, OPENED + " && location.search.includes('agent-eval-harness')", "a press on the test does not open its project")
    row = await t.new("/?project=igwatch&theme=light")
    await t.until(row, OPENED, "a shared address does not open the project")
    await row.keyboard.press("Escape"); await t.until(row, CLOSED, "Esc does not close a shared project")
    t.ok(row.url.endswith("/?theme=light"), f"the rest of the address is lost: {row.url}")


async def phone(t):
    for w in (390, 360):
        pg = await t.new(w=w, h=844)
        wide = await pg.evaluate("document.documentElement.scrollWidth")
        t.ok(wide <= w, f"{w}: the page is {wide} px wide")
        xs = await pg.evaluate("[...document.querySelectorAll('.disc, .rt-dot')].map(d => { const r = d.getBoundingClientRect(); return r.left + r.width / 2 })")
        t.ok(max(xs) - min(xs) < 1.5 and min(xs) - 14 >= 0, f"{w}: the line is not straight: {xs}")
        await to(pg, "#agent-eval-harness", .2); await pg.wait_for_timeout(300)
        await pg.tap("#agent-eval-harness .p-open"); await t.until(pg, OPENED, f"{w}: a tap does not open it")
        r = await pg.evaluate("(() => { const r = document.querySelector('.pj-box').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, document.querySelector('.pj-box').scrollWidth] })()")
        t.ok(r[0] == 0 and r[1] <= 12 and r[2] == w and r[3] == 844 and r[4] <= w, f"{w}: the sheet is not as large as the screen: {r}")
        cdp = await pg.context.new_cdp_session(pg)

        async def pull(way):
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 180, "y": 60}]})
            for k in range(1, 11):
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 180, "y": 60 + way * k / 10}]}); await pg.wait_for_timeout(25)
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        await pull(34); await t.until(pg, "document.querySelector('.pj-box').getBoundingClientRect().top <= 12", f"{w}: after a short pull it does not go back", 6000); await pg.wait_for_timeout(500)
        t.ok(not await pg.evaluate(CLOSED), f"{w}: a short pull closes it")
        await pull(300); await t.until(pg, CLOSED, f"{w}: a long pull does not close it", 4000)
        t.ok("project=" not in pg.url, f"{w}: the address still names the project")


async def every(t):
    for lang in ("/cs/",) if t.part == "all-cs" else ("/",):
        pg = await t.new(lang, reduced_motion="reduce")
        slugs = await pg.evaluate("[...new Set([...document.querySelectorAll('a[data-open]')].map(a => a.dataset.open))]")
        t.ok(len(slugs) >= 26, f"{lang}: only {len(slugs)} projects can be opened")
        for s in slugs:
            await pg.evaluate("s => document.querySelector(`a[data-open='${s}']`).click()", s)
            await t.until(pg, OPENED, f"{lang}{s} does not open", 30000)
            await t.until(pg, "!document.querySelector('.pj-fig') || document.querySelector('.pj-fig section')?.shadowRoot.querySelector('.ex, .ex-pics')", f"{lang}{s}: no output or picture of its page")
            r = await pg.evaluate("""() => { const q = s => document.querySelector('.pj ' + s), txt = e => e ? e.innerText.trim() : ''; const b = q('.pj-box');
              return { name: txt(q('h2')), one: txt(q('.pj-one')), task: txt(q('.pj-two p')), flow: document.querySelectorAll('.pj-flow li h4').length, fig: !!q('.pj-pic img')?.naturalWidth, links: [...document.querySelectorAll('.pj-links a')].map(a => a.getAttribute('href')), wide: b.scrollWidth - b.clientWidth } }""")
            t.ok(r["name"] and r["one"] and len(r["task"]) > 20 and r["flow"] >= 3 and r["fig"] and r["links"] and all(r["links"]) and r["wide"] <= 0, f"{lang}{s} is not complete: {r}")
            await pg.evaluate("document.querySelector('.pj-x').click()"); await t.until(pg, CLOSED, f"{lang}{s} does not close")


async def still(t):
    whole = """() => ({ dim: document.querySelectorAll('.wd.dim').length, faint: [...document.querySelectorAll('.work :is(h3, .one, .proof, .mark, .disc, .dl-r b, .dl-end, .xm-r .on, .xm-d i, .mo-film, .mo-pics span), .rows li a')].filter(e => { let o = 1; for (let x = e; x; x = x.parentElement) o *= getComputedStyle(x).opacity; return o < .99 && getComputedStyle(e.closest('li') || e).display !== 'none' }).length,
      links: [...document.querySelectorAll('.p-open')].every(a => /[a-z]/.test(a.getAttribute('href'))) })"""
    for name, more in (("reduced motion", {"reduced_motion": "reduce"}), ("no JavaScript", {"java_script_enabled": False})):
        for w in (1440, 390):
            pg = await t.new(w=w, h=900, **more)
            await pg.wait_for_timeout(400)
            r = await pg.evaluate(whole)
            t.ok(r["dim"] == 0 and r["faint"] == 0 and r["links"], f"{name} {w}: not complete: {r}")
            for _ in range(16 if name == "no JavaScript" else 1):      # without a script what comes in once may still be on its way on a slow machine; what moves for good never ends
                run = await pg.evaluate("[...document.querySelectorAll('.work, .list')].flatMap(e => e.getAnimations({ subtree: true })).filter(a => a.playState === 'running').length")
                if not run: break
                await pg.wait_for_timeout(400)
            t.ok(run == 0, f"{name} {w}: {run} things move")
            if name == "reduced motion":
                t.ok(await pg.evaluate("document.querySelectorAll('.p.on').length") == 5, f"{w}: not every disc is lit")
                await to(pg, "#nick", .15); await pg.click("#nick .p-open"); await t.until(pg, OPENED, f"{w}: it does not open without motion")
                await pg.keyboard.press("Escape"); await t.until(pg, CLOSED, f"{w}: it does not close without motion")
    pg = await t.new(); await to(pg, "#agent-eval-harness .p-scene", .15); await t.until(pg, "document.querySelector('.exam.plays')", "the exam does not play")
    await pg.evaluate("document.documentElement.classList.contains('motion-off') || document.querySelector('button.pause').click()")
    await t.until(pg, "!document.querySelector('.exam.plays') && !document.querySelector('.p:not(.on)') && !document.querySelector('.wd.dim')", "«Pause motion» does not leave everything complete", 3000)


PARTS = {"line": line, "scenes": scenes, "panel": panel, "phone": phone, "all": every, "all-cs": every, "still": still}


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--selftest", action="store_true"); o = ap.parse_args()
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--disable-3d-apis"])
        runs = [Page(o.base.rstrip("/"), br, k, o.selftest) for k in o.only.split(",")]

        async def go(t):
            try:
                await PARTS[t.part](t)
            except Exception as e:
                t.ok(False, f"stopped: {str(e).splitlines()[0]}")
        await asyncio.gather(*(go(t) for t in runs)); await br.close()
    if o.selftest:
        deaf = [t.part for t in runs if not [b for b in t.bad if "Page.goto" not in b]]            # a page that did not load is not a fault noticed
        print("SELFTEST OK, every broken part fails" if not deaf else f"SELFTEST PROBLEM, nothing noticed in: {', '.join(deaf)}"); raise SystemExit(bool(deaf))
    bad = sum((t.bad for t in runs), [])
    print(f"P10 OK {sum(t.n for t in runs)} checks" if not bad else f"P10 PROBLEMS {len(bad)}"); raise SystemExit(bool(bad))

asyncio.run(main())
