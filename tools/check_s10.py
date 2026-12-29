"""check_s10.py <base-url> [--only files,words,button,panel,places,phone,model,form,plain] [--selftest]: the assistant of version 10, kept in step with version 11 (the talk folds into a line: check_s11.py).
  files   site/assets/ask/ is fresh, every number of an answer stands in content/, no long dash, the first load is at most 3.5 KB more
  words   tools/ask_wordings.json: of the 60 wordings at least 54 find the right answer and none a wrong one, the same share of the wide set, and the questions without an answer get the honest line
  button  the disc never lies on words or on something to press, steps away for a field and at the foot; the bubble comes once per visit, over nothing, and can be closed
  panel   it opens by press and keyboard, the focus goes in and comes back, Esc, every answer stands there with its next questions, with motion the light arrives
  places  every place of every answer and of every project is on the page, comes into sight and is not covered by the panel (1440 and 1024 px; what is higher than the room above the panel: at most 45 % of its words)
  phone   390 px: after an answer with a place the talk is one line, at most 30 % high (version 11), without a place a sheet of at most 78 %; the place stands above it, the open rule too, a pull closes the sheet
  model   with data-ask: the question goes there as JSON; 503, broken JSON and 12 seconds of silence give the prepared answer; a foreign place is dropped; HTML stays text
  form    the question without an answer is written into the form, nothing is sent
  plain   reduced motion, «Pause motion», no JavaScript, a panel that does not load
--late: every picture is told the time of 120 ms ago, as on a phone that cannot keep up: everything has to work the same way.
--selftest breaks one thing per part: every part has to fail. Last line: S10 OK n checks or S10 PROBLEMS n."""
import argparse, asyncio, gzip, json, pathlib, re, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASK = json.loads((ROOT / "content/ask.json").read_text(encoding="utf8"))
WORDS = json.loads((ROOT / "tools/ask_wordings.json").read_text(encoding="utf8"))
CS = re.compile("[^\x00-\x7f]")
BREAK = {"words": ("new RegExp(T.never)", "/^$/"), "button": ("function free(all, l, t, r, b) { return", "function free(all, l, t, r, b) { return true ||"), "panel": ("btn.focus({ preventScroll: true })", "0"), "places": ("side(right > left)", "side(right < left)"),
         "phone": ("h * (hi ? .86 : .78)", "h * (hi ? .86 : .98) + 200"), "model": (".catch(function () { return own; })", ""), "form": ("set(text.length); mineText", "f.form && f.form.requestSubmit(); mineText"), "plain": ("function still() { return !YK.motionOn(); }", "function still() { return false; }")}
WANT = {"panel": "the focus does not come back", "places": "of the words under the panel", "phone": "a long answer: the sheet is"}                                                      # --selftest: the words a planted fault has to bring; without an entry any failure counts
OPEN = "document.querySelector('.ask.on') && YK.ask.open"
DONE = "document.querySelector('.ask-ex:last-child.done')"
TEXT_UNDER = """(sel) => { const b = document.querySelector(sel).getBoundingClientRect(), hits = [], w = document.createTreeWalker(document.body, 4); let t; const q = document.createRange();
  while ((t = w.nextNode())) { if (!t.data.trim()) continue; const e = t.parentElement; if (e.closest('.ask-at, .ask, .ask-line, script, style, noscript, .vh')) continue; if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; q.selectNodeContents(t); let top = 0, end = innerHeight; for (let a = e; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowY !== 'visible') { const c = a.getBoundingClientRect(); top = Math.max(top, c.top); end = Math.min(end, c.bottom) }      // a line scrolled out of the chat of nick! cannot be seen
    for (const r of q.getClientRects()) if (r.bottom > top + 2 && r.top < end - 2 && r.width > 2 && r.right > b.left + 1 && r.left < b.right - 1 && r.bottom > b.top + 1 && r.top < b.bottom - 1) { const x = (Math.max(r.left, b.left) + Math.min(r.right, b.right)) / 2, y = (Math.max(r.top, b.top) + Math.min(r.bottom, b.bottom)) / 2; if (getComputedStyle(e).pointerEvents === 'none' || document.elementsFromPoint(x, y).some(n => n === e || n.contains(e) && e.tagName === 'SPAN' && n !== document.body && n !== document.documentElement && n.tagName !== 'MAIN' && n.childElementCount < 4)) hits.push(t.data.trim().slice(0, 40)); } } return hits }"""

LATE = False


class Found(Exception):
    """--selftest: the planted fault has been noticed, the rest of the part has nothing more to say. Without this every place waited its 15 seconds for something that cannot come (25.12.2026: over 400 s)"""


class Part:
    def __init__(self, base, browser, name, broken):
        self.base, self.browser, self.name, self.broken, self.n, self.bad = base, browser, name, broken, 0, []

    def note(self, what):
        self.bad.append(f"{self.name}: {what}"); print("  FAIL", self.bad[-1], flush=True)

    def ok(self, good, what):
        self.n += 1
        if not good:
            self.note(what)
            if self.broken and WANT.get(self.name, "") in what: raise Found

    async def new(self, path="/", w=1440, h=900, api=None, motion=False, **more):
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, has_touch=w < 700, is_mobile=w < 700, reduced_motion="no-preference" if motion else "reduce", **more)
        if LATE: await ctx.add_init_script("(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => f(t - 120)); })()")
        if self.broken and self.name in BREAK:
            async def spoil(route):
                r = await route.fetch(); t = await r.text()
                await route.fulfill(response=r, body=t.replace(*BREAK[self.name]))
            await ctx.route(re.compile(r"/(home|panel)\.js(\?|$)"), spoil)
        if api:
            async def told(route):
                r = await route.fetch(); await route.fulfill(response=r, body=re.sub(r'(class="ask-at" data-ask=)"[^"]*"', r'\1"/api/ask"', await r.text()))
            await ctx.route(re.compile(r"^[^?]*/(cs/)?(\?.*)?$"), told); await ctx.route("**/api/ask", api)
        pg = await ctx.new_page(); pg.set_default_timeout(30000); pg.on("pageerror", lambda e: self.note(f"error in the page: {e}"))
        await pg.goto(self.base + path); return pg

    async def until(self, pg, js, what, ms=15000):
        try:
            await pg.wait_for_function(js, timeout=ms); self.ok(True, what); return True
        except Exception:
            self.ok(False, what); return False

    async def settle(self, pg, js, arg, right):
        """what has to come to rest first is looked at again every quarter of a second, at most 12 times: what is wrong stays wrong, a server that stood still does not (25.12.2026). It says when the first look was not enough"""
        for i in range(12):
            v = await pg.evaluate(js, arg)
            if right(v): break
            await pg.wait_for_timeout(250)
        if 0 < i < 11: print(f"  {self.name}: right at look {i + 1}: {str(arg or '')[:40]}", flush=True)
        return v


FOLDED = "document.querySelector('.ask-line.on') && document.querySelector('.ask').hidden"


async def ask(pg, words):
    if await pg.evaluate(FOLDED): await pg.evaluate("document.querySelector('.ask-tab').click()")
    await pg.fill(".ask-form input", words); await pg.press(".ask-form input", "Enter")
    await pg.wait_for_function(f"[...document.querySelectorAll('.ask-q')].pop()?.textContent === {json.dumps(words)} && {DONE}", timeout=25000)
    return await pg.evaluate("[...document.querySelectorAll('.ask-ex:last-child .ask-a .vh')].map(e => e.textContent).join('\\n')")


clean = lambda s: re.sub("[⁠ ]", lambda m: " " if m[0] == " " else "", s)
said = lambda a, lang: "\n".join(x[lang] for x in a["text"])


async def files(t):
    r = subprocess.run([sys.executable, str(ROOT / "tools/ask.py"), "--check"], capture_output=True, text=True); t.ok(r.returncode == 0, r.stdout.strip())
    all_text = " ".join(f.read_text(encoding="utf8") for f in (ROOT / "content").rglob("*.json") if f.name != "ask.json").replace(" ", " ")
    texts = [x[l] for a in ASK["answers"] for x in a["text"] for l in ("en", "cs")] + ([] if not t.broken else ["7391 agents"])
    for s in texts:
        for n in re.findall(r"\d[\d ,./-]*\d|\d", s):
            t.ok(any(re.search(rf"(?<!\d){re.escape(m)}(?!\d)", all_text) for m in (n, n.replace(" ", ","))), f"the number {n} is nowhere in content/: {s[:60]}")
    t.ok(not re.search("[–—]", (ROOT / "content/ask.json").read_text(encoding="utf8")), "a long dash in ask.json")
    get = lambda u: urllib.request.urlopen(t.base + u, timeout=30).read().decode(); z = lambda s: len(gzip.compress(s.encode(), 9))
    h, js, css = get("/"), get("/js/home.js"), get("/css/home.css")
    a = js.index('document.querySelector(".ask-at")'); a = max(js.rfind("YK.task", 0, a), js.rfind("(function", 0, a)); b = css.index(":root { --ask-room")
    size = z(h) - z(re.sub(r'<aside class="ask-at".*?</aside>', "", h, flags=re.S)) + z(js) - z(js[:a]) + z(css) - z(css[:b])
    t.ok(size <= 3584, f"the first load is {size} bytes more"); print(f"  first load: {size} bytes more (gzip)")          # 3072 before version 12: 0.2 KB more for the list of boxes that asks for free ground in 1 ms instead of 50 to 500


async def words(t):
    for path, lang in (("/?ask=1", "en"), ("/cs/?ask=1", "cs")):
        pg = await t.new(path); await t.until(pg, OPEN, "the panel does not open by ?ask=1")
        for name in ("sixty", "more"):
            got = await pg.evaluate("(l) => l.map(q => { const m = YK.ask.match(q); return m.id || (m.slug ? 'slug:' + m.slug : '') })", [q for q, _ in WORDS[name]])
            right = sum(g == w for g, (_, w) in zip(got, WORDS[name])); wrong = [(q, g) for g, (q, w) in zip(got, WORDS[name]) if g and g != w]
            t.ok(right >= .9 * len(got), f"{lang} {name}: only {right} of {len(got)} find their answer"); t.ok(not wrong, f"{lang} {name}: a wrong answer: {wrong[:4]}")
            print(f"  {lang} {name}: {right} of {len(got)} right, {len(wrong)} wrong, {len(got) - right - len(wrong)} honest line")
        got = await pg.evaluate("(l) => l.filter(q => { const m = YK.ask.match(q); return m.id || m.slug })", WORDS["nothing"])
        t.ok(not got, f"{lang}: answered although there is no answer: {got[:4]}"); print(f"  {lang} without an answer: {len(WORDS['nothing']) - len(got)} of {len(WORDS['nothing'])} honest line")
        q = "Kolik je mu let?" if lang == "cs" else "How old is he?"
        t.ok(clean(await ask(pg, q)) == ASK["unknown"][lang], f"{lang}: not the honest line"); await pg.context.close()


async def button(t):
    for w, h, path in ((1440, 900, "/"), (1024, 768, "/cs/"), (390, 844, "/"), (1920, 1080, "/cs/")):
        pg = await t.new(path, w, h); states = {}
        for i in range(15):
            await pg.evaluate("(p) => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * p, behavior: 'instant' })", i / 14); await pg.wait_for_timeout(1300)
            s = await pg.evaluate("document.querySelector('.ask-at').dataset.at"); states[s] = states.get(s, 0) + 1
            if s == "out":
                hit = await pg.evaluate(TEXT_UNDER, ".ask-btn canvas"); t.ok(not hit, f"{w}: the button lies on words at {i}/14: {hit}")
                if await pg.evaluate("document.querySelector('.ask-at').matches('.has-word')"):
                    hit = await pg.evaluate(TEXT_UNDER, ".ask-word"); t.ok(not hit, f"{w}: the word beside the button lies on words at {i}/14: {hit}")
        await pg.evaluate("scrollTo({ top: 0, behavior: 'instant' })"); await pg.click(".meet button"); await pg.wait_for_timeout(1800); s = await pg.evaluate("document.querySelector('.ask-at').dataset.at")
        hit = s == "out" and await pg.evaluate(TEXT_UNDER, ".ask-btn canvas"); t.ok(not hit, f"{w}: the button lies on the name of an agent: {hit}")
        print(f"  {w}: {states}, with the agents: {s}"); t.ok(states.get("out", 0) >= 4, f"{w}: it is hardly ever there: {states}")
        await pg.evaluate("document.querySelector('#f-message').focus()"); await t.until(pg, "document.querySelector('.ask-at').dataset.at === 'away'", f"{w}: it does not leave for a field", 4000); await pg.context.close()
    for w, h in ((1440, 900), (390, 844)):
        pg = await t.new("/", w, h, motion=True); await pg.evaluate("(document.querySelector('.lang-card button, .hint button') || document.body).dispatchEvent(new Event('x'))")
        if await t.until(pg, "document.querySelector('.ask-tip.on')", f"{w}: no bubble", 40000):
            await pg.wait_for_timeout(700); hit = await pg.evaluate(TEXT_UNDER, ".ask-tip"); t.ok(not hit, f"{w}: the bubble lies on words: {hit}")
            await pg.click(".ask-tip-x"); await t.until(pg, "document.querySelector('.ask-tip').hidden", f"{w}: the bubble cannot be closed", 4000)
            if w == 390:
                await pg.reload(); await pg.wait_for_timeout(8000); t.ok(await pg.evaluate("document.querySelector('.ask-tip').hidden"), "the bubble comes twice in a visit")
        await pg.context.close()


async def panel(t):
    pg = await t.new(); await pg.focus(".ask-btn"); await pg.keyboard.press("Enter"); await t.until(pg, OPEN, "Enter does not open it")
    t.ok(await pg.evaluate("document.activeElement === document.querySelector('.ask-form input')"), "the focus does not go into the line")
    t.ok(await pg.evaluate("document.querySelectorAll('.ask-hi .ask-next button').length") == 5, "not five questions at the start")
    await pg.keyboard.press("Escape"); await t.until(pg, "document.querySelector('.ask').hidden", "Esc does not close it")
    t.ok(await pg.evaluate("document.activeElement === document.querySelector('.ask-btn') && document.querySelector('.ask-btn').getAttribute('aria-expanded') === 'false'"), "the focus does not come back to the button"); await pg.context.close()
    for path, lang in (("/?ask=1", "en"), ("/cs/?ask=1", "cs")):
        pg = await t.new(path); await t.until(pg, OPEN, "?ask=1")
        for a in ASK["answers"]:
            got = clean(await ask(pg, a["q"][lang])); t.ok(got == said(a, lang), f"{lang} {a['id']}: another text: {got[:60]}")
            n = await pg.evaluate("document.querySelectorAll('.ask-ex:last-child .ask-next button').length"); t.ok(n >= 2 or a["id"] == "write", f"{lang} {a['id']}: {n} next questions")
        t.ok(await pg.evaluate("document.querySelector('.ask-form button').textContent") == ASK["ui"]["put"][lang], f"{lang}: after «write» the line is not for the message"); await pg.context.close()
    pg = await t.new(motion=True); await pg.click(".ask-btn"); await t.until(pg, OPEN, "a press does not open it"); await pg.wait_for_timeout(200); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(60); await pg.evaluate("YK.ask.show()")
    stands = f"!!({OPEN}) && !document.querySelector('.ask').hidden && !document.querySelector('.ask').getAnimations().length"; await t.until(pg, stands, "turned round halfway it does not open"); await pg.wait_for_timeout(500); t.ok(await pg.evaluate(stands), "turned round halfway it does not stand open")
    await pg.click(".ask-next button"); await t.until(pg, DONE, "with motion the answer does not end", 45000)
    t.ok(await pg.evaluate("(() => { const m = document.querySelector('.ask-map'), x = m.getContext('2d').getImageData(0, 0, m.width, m.height).data; return !m.hidden && x[3] > 60 })()"), "the page is not in the dusk")
    await pg.mouse.move(400, 500); await pg.mouse.wheel(0, 300); await t.until(pg, "document.querySelector('.ask-map').hidden", "the visitor scrolls and the light stays"); await pg.context.close()


SEEN = """async (p) => { const e = YK.ask.find(p); if (!e.length) return 'not on the page'; const b = (document.querySelector('.ask').hidden ? document.querySelector('.ask-line') : document.querySelector('.ask')).getBoundingClientRect(), q = document.createRange(), H = innerHeight; let all = 0, hid = 0, out = 0;
  e.forEach(x => { const w = document.createTreeWalker(x, 4); let t; while ((t = w.nextNode())) { if (!t.data.trim() || t.parentElement.closest('.vh')) continue; q.selectNodeContents(t); for (const r of q.getClientRects()) { if (r.width < 2) continue; const a = r.width * r.height; all += a; if (r.bottom < 60 || r.top > H - 4) out += a; else hid += Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)); } } });
  const t = Math.min(...e.map(x => x.getBoundingClientRect().top)), h = Math.max(...e.map(x => x.getBoundingClientRect().bottom)) - t, wide = b.width < innerWidth - 1;
  return [all ? Math.round(100 * hid / all) : 0, all ? Math.round(100 * out / all) : 0, h > b.top - 110, t < b.top - 60 || wide] }"""
PLACES = sorted({p for a in ASK["answers"] for p in a["place"]}) + ["project:" + s for s in ASK["projects"]]


async def look(t, pg, w, most, places):
    for p in places:
        a = {"text": "x", "place": p}; await pg.evaluate("(p) => { window.__place = p }", p)
        q = f"place {p}"; await ask(pg, q); await pg.wait_for_timeout(80); right = lambda got: isinstance(got, list) and got[0] <= (45 if got[2] else most) and got[1] <= 60 and got[3]; got = await t.settle(pg, SEEN, p, right)
        t.ok(right(got), f"{w}: {p}: {got if isinstance(got, str) else f'{got[0]} % of the words under the panel, {got[1]} % out of sight'}")


async def answers(route):
    q = route.request.post_data_json["q"]; await route.fulfill(json={"text": "Look there.", "place": q.replace("place ", ""), "next": ["job"]} if q != "a long one" else {"text": "This answer goes on for a while. " * 40, "place": "", "next": ["job"]})


async def places(t):
    for w, h in ((1440, 900), (1024, 768)):
        pg = await t.new("/?ask=1", w, h, api=answers); await t.until(pg, OPEN, "?ask=1"); await look(t, pg, w, 12, PLACES if w == 1440 else PLACES[:20]); await pg.context.close()


async def phone(t):
    pg = await t.new("/cs/?ask=1", 390, 844, api=answers); await t.until(pg, OPEN, "?ask=1")
    t.ok(await pg.evaluate("document.activeElement !== document.querySelector('.ask-form input')"), "the keyboard would open over the questions")
    await ask(pg, "a long one"); limit = lambda r: .75 < r[0] <= .785 and r[1] == 0 and r[2] == 390; r = await t.settle(pg, "(b => [b.height / innerHeight, Math.round(innerHeight - b.bottom), document.documentElement.scrollWidth])(document.querySelector('.ask').getBoundingClientRect())", None, limit)
    t.ok(limit(r), f"a long answer: the sheet is {r[0]:.0%} high, {r[1]} px off the bottom, the page {r[2]} px wide")      # none of the prepared answers without a place is long enough to reach the limit, one of a model can be (25.12.2026: the planted fault went by unnoticed)
    await look(t, pg, 390, 4, PLACES[:20]); await pg.context.close()
    pg = await t.new("/?ask=1", 390, 844); await t.until(pg, OPEN, "?ask=1")
    for a in ASK["answers"]:
        low = bool(a["place"]) and a["id"] != "write"; right = lambda r: r[0] <= (.3 if low else .785) and r[1] == (14 if low else 0) and r[2] == 390
        await ask(pg, a["q"]["en"]); r = await t.settle(pg, "(() => { const s = document.querySelector('.ask'), b = (s.hidden ? document.querySelector('.ask-line') : s).getBoundingClientRect(); return [b.height / innerHeight, Math.round(innerHeight - b.bottom), document.documentElement.scrollWidth, !!(%s)] })()" % FOLDED, None, lambda r: right(r) and r[3] == low)
        t.ok(r[3] == low, f"{a['id']}: {'not' if low else ''} folded")
        t.ok(right(r), f"{a['id']}: the {'line' if low else 'sheet'} is {r[0]:.0%} high, {r[1]} px off the bottom, the page {r[2]} px wide")
    await ask(pg, "How old is he?"); c = await pg.context.new_cdp_session(pg); y = await pg.evaluate("document.querySelector('.ask-head').getBoundingClientRect().top + 30")
    for kind, dy in (("touchStart", 0), ("touchMove", 30), ("touchMove", 90), ("touchMove", 160), ("touchEnd", None)):
        await c.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if dy is None else [{"x": 150, "y": y + dy}]})
    await t.until(pg, "document.querySelector('.ask').hidden", "a pull down does not close the sheet"); await pg.context.close()


async def model(t):
    log, how = [], {"v": "good"}

    async def api(route):
        log.append(route.request.post_data_json); v = how["v"]
        if v == "good": await route.fulfill(json={"text": "First line.\n<img src=x onerror=alert(1)>", "place": ["tools", "javascript:evil"], "next": ["job", "nonsense", "job"]})
        elif v == "503": await route.fulfill(status=503, body="")
        elif v == "broken": await route.fulfill(body="{oops", content_type="application/json")
        elif v == "empty": await route.fulfill(json={"text": "", "place": "tools"})
        elif v == "silent": await asyncio.sleep(16); await route.abort()
    pg = await t.new("/?ask=1", api=api); await t.until(pg, OPEN, "?ask=1"); own = next(a for a in ASK["answers"] if a["id"] == "certs")
    t.ok(await pg.inner_text(".ask-true") == ASK["ui"]["live"]["en"], "the honest line at the start")
    got = await ask(pg, "What certificates are there?"); t.ok(got == "First line.\n<img src=x onerror=alert(1)>" and await pg.evaluate("!document.querySelector('.ask img')"), f"the answer of the model: {got[:80]}")
    t.ok(await pg.inner_text(".ask-true") == ASK["ui"]["live"]["en"], "the honest line does not say that a model answers")
    t.ok(await pg.evaluate("[document.querySelectorAll('.ask-ex:last-child .ask-next button').length, document.querySelectorAll('.ask-ex:last-child .ask-did button').length].join()") == "1,1", "a foreign place or question is not dropped")
    t.ok(log and log[0] == {"q": "What certificates are there?", "lang": "en", "history": []}, f"what is sent: {log[:1]}")
    for v in ("503", "broken", "empty", "silent"):
        how["v"] = v; t0 = time.time(); got = ""
        try:
            got = await ask(pg, "What certificates are there?" + "?" * len(log))
        except Exception:
            pass
        t.ok(got == said(own, "en"), f"{v}: no prepared answer: {got[:60]}"); took = time.time() - t0
        if v == "silent": t.ok(11 < took < 16, f"after {took:.0f} s instead of 12")
    t.ok(await pg.inner_text(".ask-true") == ASK["ui"]["prepared"]["en"], "the honest line does not go back"); t.ok(len(log[-1]["history"]) == 4 and set(log[-1]["history"][0]) == {"q", "text"}, "the history"); await pg.context.close()


async def form(t):
    for w, h, motion in ((1440, 900, False), (390, 844, True)):
        pg = await t.new("/?ask=1", w, h, motion=motion); sent = []; pg.on("request", lambda r: sent.append(r.url) if r.method == "POST" else None); await t.until(pg, OPEN, "?ask=1")
        await ask(pg, "Does he like football?"); await pg.click(".ask-put")
        await t.until(pg, "document.querySelector('#f-message').value === 'Does he like football?' && document.activeElement === document.querySelector('#f-email')", f"{w}: the question is not in the form", 25000)
        await pg.wait_for_timeout(500); t.ok(len(sent) == 1 and sent[0].endswith("/api/ask"), f"{w}: something else than the question to the assistant was sent: {sent}"); t.ok(not await pg.evaluate("!!document.querySelector('.ct-form.is-sent')"), "the form went off")
        t.ok(await pg.evaluate(f"!document.querySelector('.ask').hidden || !!({FOLDED}) && document.querySelector('.ask-says').textContent.length > 20"), f"{w}: the panel is gone before it has said what to do"); await pg.context.close()


async def plain(t):
    pg = await t.new("/?ask=build"); await t.until(pg, DONE, "?ask=build does not show the answer")
    for name in ("reduced motion", "Pause motion"):
        if name == "Pause motion":
            await pg.context.close(); pg = await t.new("/", motion=True); await pg.evaluate("document.querySelector('button.pause').click()"); await pg.evaluate("YK.ask.show ? 0 : document.querySelector('.ask-btn').click()"); await t.until(pg, OPEN, name)
        at_once = await pg.evaluate("(done) => { document.querySelector('.ask-form input').value = 'Which certificates does he have?'; document.querySelector('.ask-form').requestSubmit(); return new Promise(ok => { const t0 = performance.now(), look = () => { const e = document.querySelector('.ask-ex:last-child'); if (e && e.querySelector('.ask-q')?.textContent.includes('certificates') && e.querySelector('.ask-a:not(.ask-wait)')) setTimeout(() => ok(!!eval(done)), 80); else if (performance.now() - t0 > 9000) ok(false); else requestAnimationFrame(look); }; look(); }) }", DONE)
        t.ok(at_once, f"{name}: the answer comes word by word")
        await pg.wait_for_timeout(300); n = await pg.evaluate("[...document.querySelectorAll('.ask, .ask-at')].flatMap(e => e.getAnimations({ subtree: true })).filter(a => a.playState === 'running').length"); t.ok(n == 0, f"{name}: {n} things move")
    await pg.context.close()
    pg = await t.new("/", java_script_enabled=False); t.ok(not await pg.is_visible(".ask-btn"), "without JavaScript there is a button that does nothing"); await pg.context.close()
    pg = await t.new(); await pg.route("**/ask/panel.js*", lambda r: r.abort()); await pg.click(".ask-btn"); await t.until(pg, "location.hash === '#contact'", "the panel does not load and nothing happens"); await pg.context.close()


PARTS = {"files": files, "words": words, "button": button, "panel": panel, "places": places, "phone": phone, "model": model, "form": form, "plain": plain}


async def main(name="S10", doc=__doc__):
    ap = argparse.ArgumentParser(description=doc, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("base"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--selftest", action="store_true"); ap.add_argument("--late", action="store_true"); o = ap.parse_args(); runs = []; global LATE; LATE = o.late
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--disable-3d-apis"])
        names = o.only.split(",")
        if o.selftest: names = [b for k in names for b in [x for x in BREAK if x.split()[0] == k] or [k]]      # a part may have several planted faults: «button», «button away»
        for k in names:                                        # one after the other: the machine is shared
            t = Part(o.base.rstrip("/"), br, k, o.selftest); runs.append(t); t0 = time.time()
            try:
                await PARTS[k.split()[0]](t)
            except Found:
                pass
            except Exception as e:
                t.n += 1; t.note(f"stopped: {str(e).splitlines()[0]}")
            print(f"{k}: {t.n - len(t.bad)} of {t.n} right, {time.time() - t0:.0f} s", flush=True)
        await br.close()
    if o.selftest:
        deaf = [t.name for t in runs if not [b for b in t.bad if "Page.goto" not in b and WANT.get(t.name, "") in b]]
        print("SELFTEST OK, every broken part fails" if not deaf else f"SELFTEST PROBLEM, nothing noticed in: {', '.join(deaf)}"); raise SystemExit(bool(deaf))
    bad, n = sum((t.bad for t in runs), []), sum(t.n for t in runs)
    print(f"{name} OK {n} checks" if not bad else f"{name} PROBLEMS {len(bad)} of {n}"); raise SystemExit(bool(bad))

if __name__ == "__main__":
    asyncio.run(main())
