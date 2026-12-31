"""check_ui.py <base-url> [--shots DIR] [--only part,part]: presses everything on the home page that can be pressed.

At 390 px (touch) and 1440 px, in the night and the day theme, in English and Czech:
  menu    opens; closes by scrolling (not by a shake of 8 px), a tap outside, a link, Esc and its own button, focus returns; it leaves with the header room
  theme   dark at the first visit; the button changes it; it is kept after a reload, on a project page and through the language link; ?theme= wins and is not kept
  list    the filters stand there from the start and open the closed list, See all opens every row and Show fewer closes them, every filter shows its own group, /?list=<slug> opens the list at that row
  agents  he is there after the grains; ten names stand around him (phone: five on each side, all on one Safari screen, nothing on him, no overlap), the light goes from name
          to name by itself and stops at the first touch, the job line says the right job; they close by the button, Esc, a press outside, on a phone by scrolling away
  form    empty, bad address, success, failure and a dead network; the answers are faked in the browser, nothing is really sent
  anchors a jump to a section leaves its heading visible under the header
  light   How I work: each rule opens by scrolling and by a press on its title, the light follows, a fast scroll leaves nothing behind, no text on his face (360, 390, 430 px);
          contact: the lamps of the street follow the filled fields, a failure changes nothing, a success lights everything
  live    the chat: day 1 plays by itself, every button plays its day and ends with it (days above complete, later ones not there), a second press drops the first;
          the agreement: every phrase finds its places and back; the subtitle: a word shows its box and is saved, Play / Pause stops it; the picture beside the list follows
          the mouse and the Tab key; with reduced motion and without JavaScript everything stands there complete
Every part runs in its own browser window, 4 at the same time. --shots saves one picture per state.
--selftest breaks one behaviour per part in the browser, every broken part has to fail.
Last line: UI OK n checks or UI PROBLEMS n. Exit 1 on problems."""
import asyncio, os, pathlib, sys, time
from urllib.parse import parse_qs
from playwright.async_api import async_playwright, Error as PWError

WORKERS = 2        # drawn by the processor: the light of «How I work» needs the same 13 pictures whether one page is open or eight, but two pages at once have them in 3.5 s and four in 8 to 11 s (measured 25.12.2026). Until then it were four, and the checks were red for their own load
SIZES = {"phone": {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True}, "computer": {"viewport": {"width": 1440, "height": 900}}}
ONLY_SIZE = sys.argv[sys.argv.index("--size") + 1] if "--size" in sys.argv else ""        # --size phone: after a change that only a phone sees
HOME = {"en": "/", "cs": "/cs/"}
DRAW = "const ask = WebGLRenderingContext.prototype.getExtension; WebGLRenderingContext.prototype.getExtension = function (n) { return n === 'WEBGL_debug_renderer_info' ? null : ask.call(this, n); };"


class Found(Exception):
    """--selftest: the planted fault has been noticed by the words that belong to it, the rest of the part has nothing more to say"""


class Part:
    """one browser window with its own storage: a page, a list of results, screenshots"""
    def __init__(self, base, ctx, name, size, theme, lang, shots):
        self.base, self.ctx, self.name, self.size, self.theme, self.lang, self.shots = base, ctx, name, size, theme, lang, shots
        self.phone, self.done, self.bad, self.pg = size == "phone", 0, [], None
        self.want = None                                       # --selftest: the words the planted fault has to bring

    async def open(self, path=None, stored=True):
        if self.pg:
            await self.pg.close()
        if stored:                                             # the theme as a visitor has it after choosing it, not by the address
            await self.ctx.add_init_script(f"if(!sessionStorage.seen){{sessionStorage.seen=1;localStorage.setItem('yk-theme','{self.theme}')}}")
        self.pg = await self.ctx.new_page()
        self.pg.set_default_timeout(20000)
        self.pg.on("pageerror", lambda e: self.bad.append(f"script error {e}"))
        await self.pg.goto(self.base + (path or HOME[self.lang]), wait_until="load")
        await self.pg.evaluate("document.fonts.ready.then(() => 1)")

    def ok(self, good, what):
        self.done += 1
        if not good:
            self.bad.append(what)
            if self.want and self.want in what:
                raise Found

    async def wait(self, js, what, ms=20000):                  # a state that never comes is red after 20 s too; one that comes late because the server stood still is no fault of the site
        try:
            await self.pg.wait_for_function(js, timeout=ms)
            self.ok(True, what)
            return True
        except PWError:
            self.ok(False, what)
            return False

    async def record(self, sel, name):
        """a class that is there for a moment only (the run of light, the toast): the page itself writes down when it comes and what the element says then. Looked for from outside, the moment can be over before the next look (25.12.2026)"""
        await self.js("""([sel, name]) => { const e = document.querySelector(sel), list = (window.saw = window.saw || {})[sel + ' ' + name] = []; let was = e.classList.contains(name), said = e.textContent;
            new MutationObserver(() => { const is = e.classList.contains(name), t = e.textContent; if (is && (!was || t !== said)) list.push(t); was = is; said = t; }).observe(e, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true }); }""", [sel, name])

    async def press(self, sel):
        if self.phone and sel.startswith((".burger", "#menu")):      # by its place: tap() of the library may scroll the page first, a finger does not
            await self.pg.wait_for_function("document.getElementById('menu').getAnimations().length === 0")
            r = await self.pg.locator(sel).bounding_box()
            return await self.pg.touchscreen.tap(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
        if not self.phone: return await self.pg.click(sel)
        # 24.12.2026: tap() of the library scrolls again while it waits, the page glides (scroll-behavior: smooth) and the tap lands on what has come under it by then: 2 of 18 first presses on Send went to the link below it. A person presses when the page stands still, and what lies under the finger has to be the button
        e = self.pg.locator(sel).first; await e.scroll_into_view_if_needed()
        try: await self.pg.wait_for_function("s => { const r = document.querySelector(s).getBoundingClientRect(), k = Math.round(r.top) + ' ' + Math.round(r.left), t = performance.now(); if (window.pressAt !== k) { window.pressAt = k; window.pressT = t; } return t - window.pressT > 250; }", arg=sel, timeout=5000)
        except Exception: return await self.pg.tap(sel)          # something that never stands still (the agents float)
        r = await e.bounding_box(); x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
        over = await self.js("([s, x, y]) => { const e = document.querySelector(s), h = document.elementFromPoint(x, y); return h && (e === h || e.contains(h) || h.contains(e) && h.matches('a, button, label, summary, [role=button]')) ? '' : h ? h.tagName + '.' + h.className : 'nothing'; }", [sel, x, y])
        self.ok(not over, f"{over} lies over {sel}"); await self.pg.touchscreen.tap(x, y)

    async def shot(self, state):
        if self.shots:
            await self.pg.wait_for_timeout(320)
            await self.pg.screenshot(path=str(self.shots / f"{self.name}-{state}-{self.size}-{self.theme}-{self.lang}.jpg"), type="jpeg", quality=80)

    async def js(self, code, arg=None):
        return await self.pg.evaluate(code, arg)


SHUT, OPEN = "document.getElementById('menu').hidden", "!document.getElementById('menu').hidden"
FOCUS = "document.activeElement === document.querySelector('.burger')"


async def menu(p):
    await p.open()
    if not p.phone:
        p.ok(not await p.pg.is_visible(".burger"), "the menu button shows on a wide screen")
        p.ok(await p.pg.locator(".nav a:visible").count() == 4, "the header has not four links")
        return
    async def opened():
        await p.press(".burger")
        await p.wait(OPEN, "the button does not open the menu")
    await p.js("scrollTo({ top: 600, behavior: 'instant' })")
    await p.pg.wait_for_timeout(150)
    await opened()
    await p.shot("open")
    box = await p.js("(() => { const m = document.getElementById('menu'), r = m.getBoundingClientRect(); return { h: r.height, need: [...m.children].reduce((s, e) => s + e.offsetHeight, 0), low: Math.min(...[...m.querySelectorAll('a')].map(a => a.offsetHeight)), size: parseFloat(getComputedStyle(m.querySelector('a')).fontSize) }; })()")
    p.ok(box["h"] <= box["need"] + 40, f"the menu covers {box['h']:.0f} px and needs {box['need']}")
    p.ok(box["low"] >= 48 and box["size"] >= 18,      # version 11: smaller type everywhere, his word
         f"menu links are {box['low']} px high, {box['size']} px text")
    p.ok(await p.pg.get_attribute(".burger", "aria-expanded") == "true", "aria-expanded is not true")
    y = await p.js("scrollY")
    p.ok(abs(y - 600) < 2, f"opening moved the page to {y}")
    await p.js("scrollBy({ top: 8, behavior: 'instant' })")
    await p.pg.wait_for_timeout(200)
    p.ok(await p.js(OPEN), "a shake of 8 px closes the menu")
    await p.js("scrollBy({ top: 60, behavior: 'instant' })")
    await p.wait(SHUT, "scrolling does not close the menu")
    if not await p.js(SHUT):
        return
    await opened()
    href = await p.js("location.href")
    await p.pg.touchscreen.tap(195, 780)
    await p.wait(SHUT, "a tap outside does not close the menu")
    p.ok(await p.js(FOCUS), "focus is not on the button after a tap outside")
    p.ok(await p.js("location.href") == href, "the tap that closes the menu pressed something under it")
    await opened()
    await p.pg.keyboard.press("Escape")
    await p.wait(SHUT, "Esc does not close the menu")
    p.ok(await p.js(FOCUS), "focus is not on the button after Esc")
    await opened()
    await p.press(".burger")
    await p.wait(SHUT, "its button does not close the menu")
    await opened()
    await p.press('#menu a[href$="#experience"]')
    await p.wait(SHUT, "a link does not close the menu")
    await p.wait("location.hash === '#experience'", "the menu link does not lead to its section")


async def theme(p):
    get = "document.documentElement.dataset.theme"
    await p.open(stored=False)
    p.ok(await p.js(get) == "dark", "the first visit is not dark")
    kept = lambda: p.js("localStorage.getItem('yk-theme')")
    label = await p.pg.get_attribute(".theme", "aria-label")
    bg = await p.js("getComputedStyle(document.body).backgroundColor")
    await p.press(".theme")
    await p.wait(f"{get} === 'light'", "the button does not change the theme")
    await p.wait("!document.documentElement.className.match(/theme-/)", "the change of theme does not end", 20000)      # the site itself ends it after 1.6 s at the latest; one that hangs hangs for ever
    p.ok(await p.pg.get_attribute(".theme", "aria-label") != label, "the label of the button does not change")
    p.ok(await p.js("getComputedStyle(document.body).backgroundColor") != bg, "the page keeps its night colour")
    p.ok(await p.js("(m => m.content === m.dataset.light)(document.querySelector('meta[name=theme-color]'))"), "theme-color does not follow")
    if p.theme == "dark":
        await p.press(".theme")
        await p.wait(f"{get} === 'dark'", "the button does not change the theme back")
    p.ok(await kept() == p.theme, "the choice is not stored")
    await p.shot("first-screen")
    await p.pg.reload(wait_until="load")
    p.ok(await p.js(get) == p.theme, "the theme is lost after a reload")
    if p.phone:
        await p.press(".burger")
        await p.press("#menu .lang a")
    else:
        await p.press(".header-actions > .lang a")
    other = "cs" if p.lang == "en" else "en"
    await p.wait(f"document.documentElement.lang === '{other}' && document.readyState === 'complete'", "the language link does not lead to the other language", 15000)
    p.ok(await p.js(get) == p.theme, "the language link loses the theme")
    await p.pg.goto(p.base + HOME[p.lang] + "work/nick/")
    p.ok(await p.js(get) == p.theme, "a project page has another theme")
    turned = "light" if p.theme == "dark" else "dark"
    await p.pg.goto(p.base + HOME[p.lang] + "?theme=" + turned)
    p.ok(await p.js(get) == turned and await kept() == p.theme, "?theme= does not win, or it is stored")


async def rows(p):
    seen = "[...document.querySelectorAll('.rows li')].filter(e => e.offsetHeight > 0)"
    await p.open()
    total, first = await p.js("document.querySelectorAll('.rows li').length"), await p.js(seen + ".length")
    p.ok(0 < first < total, f"{first} of {total} rows show at first")
    # version 13: the filters always stand under the heading, one of the groups opens the closed list, Show fewer closes it again
    p.ok(await p.pg.is_visible(".filters"), "the filters do not stand there before the list is open")
    g = await p.js("(n => [...document.querySelectorAll('.filters button')].map(b => b.dataset.filter).slice(1).sort((a, b) => n(b) - n(a))[0])(g => document.querySelectorAll(`.rows li[data-more][data-group='${g}']`).length)")      # the group with the most rows in the closed part
    want = await p.js("g => document.querySelectorAll(`.rows li[data-group='${g}']`).length", g)
    await p.press(f'.filters [data-filter="{g}"]')
    await p.wait(f"(s => s.length === {want} && s.every(e => e.dataset.group === '{g}'))({seen})", f"filter {g} does not open the closed list at its group")
    p.ok(await p.pg.get_attribute(".more", "aria-expanded") == "true", f"after the filter {g} the button still says See all")
    await p.press(".more")
    await p.wait(f"{seen}.length === {first}", "Show fewer does not close a list that a filter has opened")
    p.ok(await p.js("document.querySelector('.filters [aria-pressed=true]').dataset.filter") == "all", "Show fewer leaves another filter marked")
    await p.pg.locator(".more").scroll_into_view_if_needed()
    await p.press(".more")
    await p.wait(f"{seen}.length === {total}", "See all does not open every row")
    p.ok(await p.js("document.activeElement.closest('.rows li') !== null"), "focus is not on the first new row")
    await p.shot("all")
    groups = await p.js("[...document.querySelectorAll('.filters button')].map(b => b.dataset.filter)")
    p.ok(len(groups) > 2 and groups[0] == "all", f"filters are {groups}")
    for g in groups[1:] + ["all"]:
        await p.press(f'.filters [data-filter="{g}"]')
        want = total if g == "all" else await p.js("g => document.querySelectorAll(`.rows li[data-group='${g}']`).length", g)
        got = await p.js(f"({seen}).map(e => e.dataset.group)")
        p.ok(want > 0 and len(got) == want and (g == "all" or set(got) == {g}), f"filter {g} shows {len(got)} rows, {want} belong to it")
        p.ok(await p.js("g => [...document.querySelectorAll('.filters button')].every(b => (b.getAttribute('aria-pressed') === 'true') === (b.dataset.filter === g))", g), f"filter {g} is not marked")
        if g == groups[1]:
            await p.shot("filter")
    await p.press(".more")
    await p.wait(f"{seen}.length === {first}", "Show fewer does not close the list")
    p.ok(await p.js("(r => r.top > -40 && r.top < innerHeight * .6)(document.querySelector('.list h2').getBoundingClientRect())"), "Show fewer leaves the visitor somewhere else")
    slug = await p.js("[...document.querySelectorAll('.rows li[data-more]')].pop().dataset.slug")
    await p.open(HOME[p.lang] + "?list=" + slug)
    await p.pg.wait_for_timeout(400)
    await p.wait(f"(r => r.height > 0 && r.top > 60 && r.bottom < innerHeight)(document.querySelector(\".rows li[data-slug='{slug}']\").getBoundingClientRect())", f"?list={slug} does not show that row")


# where everything stands: names, his outline (data-rows of the photo, with the zoom of the open names), the button, the job line
AROUND = """() => {
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, words = e => { const g = document.createRange(); g.selectNodeContents(e); return box(g); };
  const shot = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), s = shot.getBoundingClientRect(), n = k => shot.dataset[k].split(' ').map(Number);
  const q = n(innerWidth <= 600 ? 'rowsS' : 'rows'), x = v => s.left + v * s.width, y = v => s.top + v * s.height, m = (q.length - 2) / 2, him = [];
  for (let i = 0; i < m; i++) him.push([x(q[2 + 2 * i]), y(q[0] + (q[1] - q[0]) * i / m), x(q[3 + 2 * i]), y(q[0] + (q[1] - q[0]) * (i + 1) / m)]);
  const li = [...document.querySelectorAll('#agents li')], hit = (a, b) => a[0] < b[2] - .5 && a[2] > b[0] + .5 && a[1] < b[3] - .5 && a[3] > b[1] + .5, t = li.map(e => box(e.querySelector('button'))), w = li.map(e => words(e.querySelector('b')));
  return { words: w, high: Math.min(...t.map(b => b[3] - b[1])), overlaps: t.filter((a, i) => t.some((b, j) => j > i && hit(a, b))).length, onHim: w.filter(a => him.some(b => hit(a, b))).length,
    axis: (Math.min(...him.map(b => b[0])) + Math.max(...him.map(b => b[2]))) / 2, head: document.querySelector('.site-header').getBoundingClientRect().bottom, button: box(document.querySelector('.meet-btn')), line: box(document.querySelector('.meet-cap')), W: innerWidth, H: innerHeight };
}"""


async def agents(p):
    btn, state = ".meet-btn", "document.querySelector('.meet-btn').getAttribute('aria-expanded')"
    lit, line = "[...document.querySelectorAll('#agents li.on')]", "document.querySelector('.meet-cap')"
    await p.open()
    if p.phone:                                                # an iPhone in Safari with its bars
        await p.pg.set_viewport_size({"width": 390, "height": 664})
    await p.wait("document.querySelector('.hero').classList.contains('him')", "he is not in the photo after the grains", 12000)
    # really readable: size, opacity of the whole chain, inside the window's width. The names that wait step back to 70 %
    shown = """[...document.querySelectorAll('#agents li b')].filter(e => { const r = e.getBoundingClientRect(); let o = 1; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); o *= s.opacity; if (s.visibility === 'hidden') o = 0; if (n.id === 'agents' && n.getBoundingClientRect().height < 20) o = 0; } return r.width > 0 && o > .65 && r.left >= 0 && r.right <= innerWidth + 1; }).length"""
    p.ok(await p.js(shown) == 0, "names show before the button is pressed")
    async def opened():
        await p.press(btn)
        await p.wait(f"{state} === 'true' && {shown} === 10", "the button does not show ten names")
    async def shut(how):
        await p.wait(f"{state} === 'false' && {shown} === 0", f"{how} does not close the names")
    await opened()
    await p.wait(f"{lit}.length === 1 && {line}.textContent === {lit}[0].querySelector('span').textContent && (window.first = {lit}[0]) && 1", "no name speaks by itself")
    await p.pg.wait_for_timeout(700)                           # the photo has moved and the page has scrolled
    await p.wait("(() => { const y = document.querySelector('.meet, #agents').getBoundingClientRect().top + scrollY * 1e4, t = performance.now(); if (window.stillY !== y) { window.stillY = y; window.stillT = t; } return t - window.stillT > 400; })()", "the page does not come to rest")
    a = await p.js(AROUND)
    p.ok(a["onHim"] == 0, f"{a['onHim']} names lie on him")
    p.ok(a["overlaps"] == 0, f"{a['overlaps']} names overlap")
    p.ok(a["high"] >= 43.5, f"a name is only {a['high']:.0f} px high to press")
    if p.phone:
        sides = [[w for w in a["words"] if (w[0] + w[2]) / 2 < a["axis"]], [w for w in a["words"] if (w[0] + w[2]) / 2 >= a["axis"]]]
        p.ok([len(x) for x in sides] == [5, 5], "the names do not stand around him, five on each side")
        gaps = [b[1] - c[1] for x in sides for c, b in zip(x, x[1:])]
        p.ok(max(gaps) - min(gaps) < 2, "the steps between the names are not even")
        p.ok(min(w[0] for w in a["words"]) >= 8 and max(w[2] for w in a["words"]) <= a["W"] - 8, "a name stands at the very edge")
        p.ok(min(w[1] for w in a["words"]) >= a["head"] and max(w[3] for w in a["words"]) <= a["line"][1] and a["button"][3] <= a["H"], "names, job line and button are not on one screen")
    await p.wait(f"{lit}.length === 1 && {lit}[0] !== window.first", "the light does not go on to the next name")
    p.ok(await p.js(f"{line}.getAttribute('aria-live')") == "off", "the tour talks to screen readers")
    await p.shot("open")
    p.ok(abs((await p.js(AROUND))["button"][1] - a["button"][1]) < 1, "the button jumps when the job line changes")
    await p.press("#agents li:nth-child(4) button")
    right = f"{lit}.length === 1 && document.querySelector('#agents li:nth-child(4)').classList.contains('on') && {line}.textContent === document.querySelector('#agents li:nth-child(4) span').textContent && {line}.getAttribute('aria-live') === 'polite'"
    await p.wait(right, "a touch does not show the job of that agent")
    await p.pg.wait_for_timeout(2700)
    p.ok(await p.js(right), "the tour goes on after a touch")
    await p.press(btn)
    await shut("the button")
    await opened()
    await p.pg.keyboard.press("Escape")
    await shut("Esc")
    await opened()
    if p.phone:
        await p.pg.wait_for_timeout(700)
        await p.pg.touchscreen.tap(a["axis"], a["words"][2][1])
    else:
        await p.pg.mouse.click(420, 860)
    await shut("a press outside")
    if p.phone:
        await opened()
        await p.pg.wait_for_timeout(700)
        await p.js("scrollBy({top: 420, behavior: 'instant'})")
        await shut("scrolling the photo away")
        # pressed when the photo is nearly gone: the page brings it back, and the names stay
        await p.js("scrollTo({ top: scrollY + document.querySelector('.meet-btn').getBoundingClientRect().top - 110, behavior: 'instant' })")
        await p.pg.wait_for_timeout(200)
        await opened()
        await p.wait("document.querySelector('.hero-photo').getBoundingClientRect().top > 0", "pressed when the photo is nearly gone: the photo does not come back")
        await p.pg.wait_for_timeout(1500)
        p.ok(await p.js(f"{state} === 'true' && {shown} === 10 && document.querySelector('.hero-photo').getBoundingClientRect().top > 0"), "pressed when the photo is nearly gone: the names do not stay, or the photo does not come back")


async def form(p):
    answer, posts, let_go = {"how": 200}, [], asyncio.Event()
    async def fake(route):
        if route.request.method != "POST":
            return await route.continue_()
        posts.append(route.request.post_data or "")
        await let_go.wait()                                    # the answer comes when the test has looked at the waiting form
        await (route.abort() if answer["how"] == 0 else route.fulfill(status=answer["how"], body="ok"))
    await p.ctx.route("**/*", fake)
    await p.open()
    send, text = '.ct-form [type="submit"]', "s => document.querySelector(s).textContent.trim()"
    wrong = "[...document.querySelectorAll('.ct-form [aria-invalid]')].map(e => e.name).join()"
    await p.pg.locator(send).scroll_into_view_if_needed()
    await p.press(send)
    await p.wait(f"{wrong} === 'name,email,message'", "an empty form does not mark its three fields")
    p.ok(await p.js("document.activeElement.name") == "name", "focus is not on the first wrong field")
    p.ok(all([await p.js(text, s) for s in ("#e-name", "#e-email", "#e-message")]), "an error has no text")
    p.ok(not posts, "an empty form was sent")
    await p.shot("empty")
    await p.pg.fill("#f-name", "Test $& Name")
    await p.pg.fill("#f-email", "someone@nowhere")
    await p.pg.fill("#f-message", "A line of text.\nAnd one more.")
    await p.press(send)
    await p.wait(f"{wrong} === 'email'", "a bad address is not the only error")
    p.ok(not posts, "a bad address was sent")
    await p.shot("bad-address")
    await p.pg.fill("#f-email", "someone@example.com")
    p.ok(await p.js(wrong) == "", "a corrected field stays marked")
    for how in (500, 0):
        answer["how"], n = how, len(posts)
        let_go.clear()
        label = await p.js(text, send)
        await p.press(send)
        await p.wait(f"document.querySelector('{send}').textContent.trim() !== '{label}'", "the button does not say that it is sending")
        await p.js("document.querySelector('.ct-form form').requestSubmit()")                       # a second press while it is sending
        let_go.set()
        await p.wait("document.querySelector('.ct-failed').textContent.includes('@')", f"answer {how or 'none'}: no message about the failure")
        p.ok(await p.pg.input_value("#f-message") == "A line of text.\nAnd one more." and await p.pg.input_value("#f-email") == "someone@example.com", f"answer {how or 'none'}: the text is lost")
        p.ok(len(posts) == n + 1, f"one press sent {len(posts) - n} times")
        p.ok(await p.js(text, send) == label, "the button does not come back")
    await p.shot("failure")
    answer["how"] = 200
    await p.press(send)
    await p.wait("document.querySelector('.ct-sent').offsetHeight > 0 && !document.querySelector('.ct-form form').offsetHeight", "no thanks after a good answer")
    p.ok("Test $& Name" in await p.js(text, ".ct-sent"), "the thanks do not use the name")
    p.ok(await p.js("document.activeElement === document.querySelector('.ct-sent')"), "focus is not on the thanks")
    sent = {k: v[0] for k, v in parse_qs(posts[-1], keep_blank_values=True).items()}
    p.ok({k: sent.get(k) for k in ("form-name", "subject", "lang", "website", "email")} == {"form-name": "portfolio", "subject": "Portfolio form", "lang": p.lang, "website": "", "email": "someone@example.com"}, f"the form sends {sent}")
    await p.pg.wait_for_timeout(300)
    await p.wait("(r => r.top >= 60 && r.bottom <= innerHeight)(document.querySelector('.ct-sent').getBoundingClientRect())", "the thanks are outside the window")
    await p.shot("success")


async def anchors(p):
    await p.open()
    ids = await p.js("[...document.querySelectorAll('.nav a')].map(a => a.hash.slice(1))") + ["work", "contact"]
    # the pictures above have their final height from the start, so a jump from the very top must land right
    for i in dict.fromkeys(ids):
        await p.js("scrollTo({ top: 0, behavior: 'instant' })")
        await p.js("i => { document.documentElement.style.scrollBehavior = 'auto'; location.hash = ''; location.hash = i; }", i)
        await p.pg.wait_for_timeout(350)
        r = await p.js("i => { const h = document.getElementById(i).querySelector('h1,h2'), b = h.getBoundingClientRect(), d = document.querySelector('.site-header').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, head: d.bottom, win: innerHeight }; }", i)
        p.ok(r["top"] >= r["head"] - 1, f"#{i}: the header covers the heading ({r['top']:.0f} < {r['head']:.0f})")
        p.ok(r["bottom"] <= r["win"], f"#{i}: the heading is below the window ({r['top']:.0f} of {r['win']})")
        await p.shot(i)


async def light(p):
    await p.open()
    to = "f => { const s = document.getElementById('rules'), t = s.querySelector('.stage'), y = parseFloat(getComputedStyle(t).top); scrollTo({ top: scrollY + s.getBoundingClientRect().top - y + (s.offsetHeight - t.offsetHeight) * f, behavior: 'instant' }); }"
    # at rest: no movement of the words, and the light has stood for 0.35 s (it runs after the scroll picture by picture, so there is no animation to ask)
    rule, still = "document.getElementById('rules').dataset.rule", """(() => { const v = getComputedStyle(document.querySelector('.sc > .lit')).opacity + ' ' + scrollY + ' ' + document.querySelector('.fl').style.transform, t = performance.now(), a = document.querySelector('.stage').getAnimations({ subtree: true });
        const w = window.restOf = window.restOf || { from: t, last: t, since: t, v: null, looks: 0, moved: 0, same: 0, gap: 0 }; w.looks++; w.gap = Math.max(w.gap, t - w.last); w.last = t; if (w.v !== v) { w.v = v; w.since = t; w.moved++; w.same = 0; } else w.same++;
        w.moves = a.slice(0, 3).map(x => (x.transitionProperty || x.animationName) + ' of ' + x.effect.target.tagName).join(', '); return t - w.since > 350 && w.same > 2 && !a.length; })()"""
    async def rests(what, ms=30000):                           # says why it does not rest: pictures that do not come (gap, ms), a light that goes on (moved), words that go on (moves)
        await p.js("() => { window.restOf = null; }")
        good = await p.wait(still, what, ms)
        r = await p.js("(w => w && { s: +((w.last - w.from) / 1000).toFixed(1), looks: w.looks, moved: w.moved, gap: Math.round(w.gap), moves: w.moves })(window.restOf)")
        if not good:
            p.bad[-1] += f" {r}"
        return r
    look = """() => { const q = s => document.querySelector('.stage ' + s), o = s => +getComputedStyle(q(s)).opacity, f = q('.sc').getBoundingClientRect(), at = q('.fl').getBoundingClientRect();
        return { him: o('.sc > .lit'), climb: 1 - Math.max(0, Math.min(1, (at.top - f.top) / f.height)), pool: o('.pool'), open: [...document.querySelectorAll('#rules li p')].map(e => getComputedStyle(e).visibility === 'visible'), high: q('ul').offsetHeight }; }"""
    # (light on him, how high the light has climbed: 0 ground, 1 above the towers, warm place at his feet): in the middle of the way of each rule, and where a press on its title goes. tools/check_l10.py measures the way between on the pixels
    way, press, high = {1: (.04, .13, 0), 2: (.06, 1, 0), 3: (.07, 1, 0)}, {1: (.04, .14, 0), 2: (.06, 1, 0), 3: (1, 1, 1)}, set()
    async def state(n, how, want=way):
        await p.wait(f"{rule} === '{n}'", f"rule {n} does not open by {how}", 12000)
        await rests(f"rule {n} by {how}: the light does not come to rest")
        v = await p.js(look)
        high.add(v["high"])
        p.ok(all(abs(a - b) < .03 for a, b in zip((v["him"], v["climb"], v["pool"]), want[n])), f"rule {n} by {how}: wrong light {v}")
        p.ok(v["open"] == [i == n for i in (1, 2, 3)], f"rule {n} by {how}: open texts {v['open']}")
    for n in (1, 2, 3):
        await p.js(to, (n - .5) / 3)
        await state(n, "scrolling")
        await p.shot(f"rule-{n}")
    for n in (2, 1, 3):
        await p.press(f"#rules li:nth-child({n}) button")
        await state(n, "a press on its title", press)
    p.ok(len(high) == 1, f"the list changes its height {sorted(high)}")
    for f in (0, .2, .5, .9, .4, .1, .5, 1):                   # there and back in less time than one change takes
        await p.js(to, f)
        await p.pg.wait_for_timeout(60)
    await p.wait(f"{rule} === '3'", "a fast scroll: rule 3 does not open", 12000)
    r = await rests("a fast scroll: the light does not come to rest")
    p.ok(r["s"] < 5 or r["looks"] < 24, f"a fast scroll leaves a queue of light changes {r}")      # eight changes one after the other would need nine seconds, one that turned round needs one; on a slow machine the pictures count: one change is 13 of them and the looks at rest
    await state(3, "a fast scroll", press)
    if p.phone:
        for w, h in ((360, 640), (390, 664), (430, 780)):
            await p.pg.set_viewport_size({"width": w, "height": h})
            await p.pg.wait_for_timeout(250)
            for n in (1, 2, 3):
                await p.js(to, (n - .5) / 3)
                await p.wait(f"{rule} === '{n}'", f"{w} px: rule {n} does not open")
                await p.pg.wait_for_timeout(120)
                await rests(f"{w} px, rule {n}: the light does not come to rest")
                hit = await p.js("""() => { const b = document.querySelector('.stage .dim').getBoundingClientRect(), face = { l: b.left + b.width * .25, r: b.left + b.width * .75, t: b.top, b: b.top + b.height * .16 };
                    return [...document.querySelectorAll('#rules h2, #rules h3 button, #rules li p')].filter(e => getComputedStyle(e).visibility === 'visible').filter(e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].some(r => r.left < face.r && r.right > face.l && r.top < face.b && r.bottom > face.t); }).map(e => e.textContent); }""")
                p.ok(not hit, f"{w} px, rule {n}: text on his face {hit}")
                p.ok(await p.js("[...document.querySelectorAll('#rules h3 button, #rules li p')].every(e => e.getBoundingClientRect().bottom <= innerHeight || getComputedStyle(e).visibility !== 'visible')"), f"{w} px, rule {n}: text under the window")
        await p.pg.set_viewport_size(SIZES["phone"]["viewport"])
    else:
        await p.js(to, .1)
        r = await p.js("(r => [r.left + r.width * .7, r.top + 260])(document.querySelector('.sc').getBoundingClientRect())")
        await p.pg.mouse.move(r[0] - 40, r[1])
        await p.pg.mouse.move(*r, steps=4)
        await p.wait("+getComputedStyle(document.querySelector('.lamp')).opacity > .95", "the mouse carries no lamp")
        await p.wait("(a => Math.abs(a.left + a.width / 2 - %f) < 3)(document.querySelector('.lamp').getBoundingClientRect())" % r[0], "the lamp does not reach the mouse")
        await p.pg.mouse.move(60, r[1])
        await p.wait("+getComputedStyle(document.querySelector('.lamp')).opacity < .05", "the lamp does not go out")

    answer = {"how": 500}
    await p.ctx.route("**/*", lambda route: route.fulfill(status=answer["how"], body="ok") if route.request.method == "POST" else route.continue_())
    await p.js("document.getElementById('contact').scrollIntoView({ behavior: 'instant' })")
    await p.wait("!!document.querySelector('.street.on')", "the evening does not come to the street")
    calm = "!document.querySelector('.ct-pic').getAnimations({ subtree: true }).length"
    async def lamps(n, when):
        await p.wait(calm, f"{when}: the lamps do not come to rest")
        v = await p.js("() => [document.querySelector('.street').dataset.lit].concat([1, 2, 3].map(g => [...document.querySelectorAll('.lp-' + g)].every(e => getComputedStyle(e).opacity === '1') ? 1 : 0))")
        p.ok(v == [str(n)] + [int(n >= g) for g in (1, 2, 3)], f"{when}: lamps {v}")
    await lamps(0, "empty form")
    for n, (k, v) in enumerate((("name", "Test"), ("company", "Firm"), ("email", "someone@example.com"), ("message", "Text")), 1):
        await p.pg.fill(f"#f-{k}", v)
        await lamps(n, f"{n} fields")
    await p.pg.fill("#f-company", "")
    await lamps(3, "a field emptied again")
    await p.press('.ct-form [type="submit"]')
    await p.wait("document.querySelector('.ct-failed').textContent.includes('@')", "no message about the failure")
    await lamps(3, "a failure")
    answer["how"] = 200
    await p.record(".street", "run")
    await p.press('.ct-form [type="submit"]')
    await p.wait("saw['.street run'].length === 1", "the light does not run along the street after sending")
    await p.wait("!document.querySelector('.street.run')", "the run does not end")
    await lamps(4, "sent")
    await p.shot("sent")


# the chat day by day: parts that show / parts, and how far the lower edge of the last one is from the lower edge of the chat
DAYS = """() => { const log = document.querySelector('.tg-log'), d = []; [...log.querySelectorAll('.tg-day, [data-p]')].forEach(e => { if (e.matches('.tg-day')) d.push([]); d[d.length - 1].push(e); });
  const on = e => +getComputedStyle(e).opacity > .9 && !e.closest('.soon'), last = d.flat().filter(on).pop(), r = last.getBoundingClientRect(), b = log.getBoundingClientRect();
  return { days: d.map(x => x.every(on) ? 'all' : x.some(on) ? 'part' : 'none'), low: Math.round(b.bottom - r.bottom), moves: log.getAnimations({ subtree: true }).length }; }"""


async def live(p):
    see = "s => { const b = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: scrollY + b.top - Math.max(70, (innerHeight - b.height) / 2), behavior: 'instant' }); }"
    whole = lambda n: ["all" if k < n else "none" for k in range(3)]
    async def ends(n, how, ms):
        await p.wait(f"(({DAYS})().days.join() === '{','.join(whole(n))}')", f"{how}: the chat does not end with day {n}", ms)
        await p.pg.wait_for_timeout(500)
        v = await p.js(DAYS)
        p.ok(v["days"] == whole(n) and 0 <= v["low"] < 30 and not v["moves"], f"{how}: at the end the chat shows {v}")
        cut = await p.js("() => { const log = document.querySelector('.tg-log'), top = log.getBoundingClientRect().top, r = document.createRange(); let c = 0; log.querySelectorAll('li').forEach(li => { r.selectNodeContents(li); [...r.getClientRects()].forEach(l => { if (l.height < 30 && l.top < top - 1 && l.bottom > top + 1) c = Math.max(c, Math.round(l.bottom - top)); }); }); return c; }")
        p.ok(cut < 2, f"{how}: the header of the chat cuts a line, {cut} px of it show")
    await p.open()
    # written down in the page while it plays: on a busy machine the seven seconds can be over before the first look from outside
    await p.js("""() => { const tg = document.querySelector('.tg'), dots = tg.querySelector('.tg-dots'), parts = [...tg.querySelectorAll('.tg-log [data-p]')], t0 = performance.now(), say = window.playLog = [];
      const n = () => parts.filter(e => !e.closest('.soon')).length, put = s => say.length < 24 && say.push(Math.round(performance.now() - t0) + ' ' + s);
      new IntersectionObserver(es => es.forEach(e => put('in sight ' + e.intersectionRatio.toFixed(2))), { threshold: [0, .4, .8] }).observe(tg);
      const m = new MutationObserver(() => { put((tg.classList.contains('talks') ? 'talks ' : '') + (dots.hidden ? '' : 'dots ') + n()); if (!dots.hidden) { window.played = n(); m.disconnect(); } }); m.observe(tg, { attributes: true, subtree: true, attributeFilter: ['class', 'hidden'] }); }""")
    await p.js(see, ".tg")
    try: await p.pg.wait_for_function("window.played !== undefined", timeout=20000)
    except PWError: pass
    log = await p.js("({ at: window.played, log: window.playLog })")
    p.ok((log.get("at") or 0) > 1, f"day 2 does not play by itself: {log}")
    await ends(2, "by itself", 20000)
    for n in (1, 3, 2):
        await p.press(f".asks [data-day='{n - 1}']")
        v, t = await p.js(DAYS), time.time()
        p.ok(v["days"] == ["all"] * (n - 1) + ["part" if v["days"][n - 1] == "part" else "none"] + ["none"] * (3 - n), f"button {n}: at its start the chat shows {v}")
        p.ok(await p.js("n => [...document.querySelectorAll('.asks button')].every(b => (b.getAttribute('aria-pressed') === 'true') === (+b.dataset.day === n - 1))", n), f"button {n} is not marked")
        await p.js(see, ".tg")
        await ends(n, f"button {n}", 20000); took = [time.time() - t]
        while n > 1 and min(took) >= 6 and len(took) < 3:      # 2.9 s by its plan; a busy server only adds time: the quickest of up to three plays counts
            await p.press(f".asks [data-day='{n - 1}']"); t = time.time(); await p.pg.wait_for_timeout(200); await ends(n, f"button {n} again", 20000); took.append(time.time() - t)
        p.ok(n == 1 or min(took) < 6, f"button {n}: a short day takes {', '.join(f'{v:.1f}' for v in took)} s")
        await p.shot(f"chat-{n}")
    await p.press(".asks [data-day='2']")
    await p.press(".asks [data-day='1']")
    await p.pg.wait_for_timeout(3600)
    await ends(2, "a second press", 20000)

    for s, end in ((".deal", "[...document.querySelectorAll('.dl-r b, .dl-end')].every(b => getComputedStyle(b).opacity === '1')"), (".exam", "document.querySelector('.xm-n b').textContent === '18'"), (".movie", "[...document.querySelectorAll('.mo-film, .mo-pics span')].every(b => getComputedStyle(b).opacity === '1')")):
        await p.js(see, s)
        await p.pg.wait_for_timeout(900)
        await p.wait(f"!document.querySelector('{s}.plays:not(.movie)') && {end}", f"{s} does not end complete", 16000)      # version 12: the strip of the video follows the scroll, it has no end of its own

    await p.js(see, ".film")
    await p.wait("document.querySelector('.film video').classList.contains('on') && document.querySelector('.tip').classList.contains('on')", "the film does not play or shows no word by itself", 15000)
    word, tip = ".sw:nth-child(8)", "(t => t.classList.contains('on') && t.querySelector('b').textContent === document.querySelector('.sw:nth-child(8)').dataset.t)(document.querySelector('.tip'))"
    await p.press(word)
    await p.wait(tip, "a word does not show its translation")
    if p.phone:
        p.ok(not await p.js("document.querySelector('.sw:nth-child(8)').matches('.saved')"), "the first tap already saves the word")
        await p.press(word)
    await p.wait("((w, t) => w.matches('.saved[aria-pressed=\"true\"]') && !t.matches('.none') && t.querySelector('b').textContent === w.textContent)(document.querySelector('.sw:nth-child(8)'), document.querySelector('.shelf'))", "a word is not saved")      # version 12: it flies to the saved words in the film
    r = await p.js("[document.querySelector('.tip'), document.querySelector('.film')].map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })")
    p.ok(r[0][0] >= r[1][0] and r[0][2] <= r[1][2] and r[0][1] >= r[1][1], f"the box leaves the film {r}")
    await p.shot("word")
    await p.press(".film-btn")
    await p.wait("document.querySelector('.film video').paused && !document.querySelector('.cur.on')", "Pause does not stop the film")

    await p.js(see, ".rows")
    if p.phone:
        p.ok(not await p.pg.is_visible(".look"), "the picture beside the list shows on a phone")
    else:
        same = "n => { const li = document.querySelectorAll('.rows li')[n], s = document.querySelectorAll('.lk > div'), i = s.length === 1 && s[0].querySelector('img'); return i && i.complete && i.naturalWidth > 600 && i.currentSrc.includes('/' + li.dataset.slug + '-'); }"
        async def at(n, how):
            try:
                await p.pg.wait_for_function(f"({same})({n})", timeout=8000)
                p.ok(True, "")
            except PWError:
                p.ok(False, f"{how}: the picture beside the list is not the one of row {n + 1}")
        # nobody points at a row: the picture is the one of the row nearest the middle of the window and follows the scrolling (since 29.12.2026). Until 31.12 this asked for row 1, and found it only because the block before the list had brought that picture a moment earlier
        await p.pg.mouse.move(2, 450)
        near = "() => { const d = [...document.querySelectorAll('.rows li')].map(l => { const r = l.getBoundingClientRect(); return l.offsetParent ? Math.abs(r.top + r.height / 2 - innerHeight / 2) : Infinity; }); return d.indexOf(Math.min(...d)); }"
        seen = []
        for by in (0, 300):
            await p.js("y => scrollBy({ top: y, behavior: 'instant' })", by); n = await p.js(near); seen.append(n)
            await at(n, f"nobody points, {by} px on"); await p.pg.wait_for_timeout(800)
            p.ok(await p.js(same, n), f"nobody points, {by} px on, a moment later: the picture beside the list is not the one of row {n + 1}")
        p.ok(seen[0] != seen[1], f"300 px on the same row {n + 1} is the nearest: nothing was tested")
        await p.js(see, ".rows")
        for n in (3, 1, 4):
            await p.pg.hover(f".rows li:nth-child({n + 1}) a")
            await at(n, "mouse")
            await p.shot(f"look-{n + 1}")
        await p.js("document.querySelectorAll('.rows a')[1].focus({ preventScroll: true })")
        await p.pg.keyboard.press("Tab")
        await at(2, "Tab key")

    for what, opt in (("reduced motion", {"reduced_motion": "reduce"}), ("no JavaScript", {"java_script_enabled": False})):
        ctx = await p.ctx.browser.new_context(**SIZES[p.size], **opt)
        q = await ctx.new_page()
        await q.goto(p.base + HOME[p.lang], wait_until="load")
        for s in (".film", ".tg", ".deal"):
            await q.locator(s).scroll_into_view_if_needed()
            await q.wait_for_timeout(250)
        v = await q.evaluate(DAYS)
        p.ok(v["days"] == (whole(2) if "motion" in what else ["all"] * 3) and not v["moves"], f"{what}: the chat shows {v}")
        p.ok(await q.evaluate("!document.querySelector('.deal.plays') && [...document.querySelectorAll('.dl-r b, .dl-end')].every(b => getComputedStyle(b).opacity === '1') && !document.querySelector('.deal').getAnimations({ subtree: true }).length"), f"{what}: the agreement is not complete")
        p.ok(await q.evaluate("+getComputedStyle(document.querySelector('.tip')).opacity === 1 && document.querySelector('.film video').paused && +getComputedStyle(document.querySelector('.cur')).opacity === 0"), f"{what}: the subtitle scene is not still and explained")
        if "motion" in what:
            await q.locator(".asks [data-day='0']").click()
            v = await q.evaluate(DAYS)
            p.ok(v["days"] == whole(1) and not v["moves"], f"{what}: button 1 shows {v}")
        else:
            p.ok(await q.evaluate("document.querySelector('.tg-log').scrollTop === 0") and not await q.is_visible(".asks"), f"{what}: day 1 is not in view, or buttons that do nothing show")
        await ctx.close()


PARTS = {"light": light, "live": live, "menu": menu, "theme": theme, "list": rows, "agents": agents, "form": form, "anchors": anchors}
# --selftest: what is broken before the scripts of the page run, and the words the failure has to contain ("agents again" breaks the same part in another way)
STOP = "const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (n, f, o) { if (%s) return; return add.call(this, n, f, o); };"
MUTE = "const put = DOMTokenList.prototype.add; DOMTokenList.prototype.add = function (...a) { if (%s) return; return put.apply(this, a); };"      # a class that never comes
# six scrolls within three seconds, that is the fast one: from then on something in the stage goes on moving, for ten seconds and for 60 pictures at least, as if every change waited for the one before it. Single scrolls stay as they are
QUEUE = """const go = window.scrollTo; let n = 0, from = -9999; window.scrollTo = function (...a) { const t = performance.now(); if (t - from > 3000) { from = t; n = 0; }
    if (++n === 6) { const on = document.querySelector('#rules .stage .lit').animate([{ outlineOffset: '0px' }, { outlineOffset: '1px' }], { duration: 900, iterations: Infinity }); let pictures = 0; (function look() { if (++pictures > 60 && performance.now() - t > 10000) on.cancel(); else requestAnimationFrame(look); })(); }
    return go.apply(this, a); };"""
BREAK = {"light": (STOP % "this === window && n === 'scroll'", "rule 2 does not open by scrolling"), "light run": (MUTE % "a.includes('run') && this.value.includes('street')", "does not run along the street"), "live word": ("const put = DOMTokenList.prototype.toggle; DOMTokenList.prototype.toggle = function (...a) { return a[0] === 'saved' ? false : put.apply(this, a); };", "a word is not saved"),
         "light slow": ("addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#rules .stage * { transition-duration: 99s !important }'; document.head.append(s); });", "does not come to rest"),
         "light queue": (QUEUE, "leaves a queue"),
         "menu": (STOP % "this === window && n === 'scroll'", "scrolling"), "theme": ("Storage.prototype.setItem = function () {};", "stored"),
         "live list": (STOP % "n === 'scroll' && String(f).includes('follow')", "300 px on: the picture beside the list"),
         "live": (STOP % "this.closest && this.closest('.asks')", "button 1: the chat does not end with day 1"), "live again": ("const wait = window.setTimeout; window.setTimeout = (f, ms, ...a) => wait(f, ms > 800 ? ms * 2.6 : ms, ...a);", "a short day takes"), "list": (STOP % "this.dataset && this.dataset.filter", "filter"), "list again": ("addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.list:not(.open) .filters { display: none !important }'; document.head.append(s); });", "the filters do not stand there"), "agents": (STOP % "n === 'keydown'", "Esc"),
         "agents again": ("addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.js .agents, .js .agents li { position: static !important; transform: none !important }'; document.head.append(s); });", "around him"),
         "form": ("Object.defineProperty(Response.prototype, 'ok', { get: () => true });", "failure"),
         "form again": ("addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.ct-form { position: relative } .ct-form::after { content: \"\"; position: absolute; inset: 0; z-index: 9 }'; document.head.append(s); });", "lies over"),
         "anchors": ("addEventListener('DOMContentLoaded', () => { document.documentElement.style.scrollPaddingTop = '0'; document.querySelectorAll('main section').forEach(s => s.style.cssText += ';padding-top:0;scroll-margin:0'); document.querySelectorAll('main .shell').forEach(s => s.style.paddingTop = 0); document.querySelectorAll('picture').forEach(s => s.remove()); });", "covers")}


async def run(base, names, shots=None, broken=False):
    jobs, found, done = asyncio.Queue(), [], 0
    for n in ([k for k in BREAK if k.split()[0] in names or k in names] if broken else names):
        for size in (("computer" if n == "live list" else "phone",) if broken else [k for k in SIZES if ONLY_SIZE in ("", k)]):
            for theme_, lang in ((("dark", "en"),) if broken else (("dark", "en"), ("light", "cs")) if n in ("menu", "list", "agents", "anchors", "live") else (("dark", "en"), ("light", "en"), ("dark", "cs"), ("light", "cs"))):
                jobs.put_nowait((n, size, theme_, lang))

    async def worker(b):
        nonlocal done
        while not jobs.empty():
            n, size, theme_, lang = jobs.get_nowait()
            ctx = await b.new_context(**SIZES[size])
            if theme_ == "dark":      # this server has no graphics card: the dark runs draw the grains all the same, the light ones stand on the plain photo
                await ctx.add_init_script(DRAW)
            if broken:
                await ctx.add_init_script(BREAK[n][0])
            p, t = Part(base, ctx, n, size, theme_, lang, shots), time.time()
            p.want = BREAK[n][1] if broken else None
            try:
                await asyncio.wait_for(PARTS[n.split()[0]](p), 150)
            except Found:
                pass
            except (PWError, asyncio.TimeoutError) as e:
                p.bad.append(f"stopped: {(str(e) or 'took over 150 s').splitlines()[0]}")
            await ctx.close()
            done += p.done
            found.extend((n, size, theme_, lang, x) for x in p.bad)
            if not broken:
                print(f"{n:<8} {size:<9} {theme_:<6} {lang}  {p.done:>2} checks {time.time() - t:4.0f} s  {'ok' if not p.bad else '<- ' + '; '.join(p.bad)}", flush=True)

    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        await asyncio.gather(*(worker(b) for _ in range(WORKERS)))
        await b.close()
    return found, done


def main():
    a = sys.argv[1:]
    value = lambda k: a[a.index(k) + 1] if k in a else None
    if not a or not a[0].startswith("http"):
        sys.exit(__doc__)
    base, t = a[0].rstrip("/"), time.time()
    names = (value("--only") or ",".join(PARTS)).split(",")
    if [n for n in names if n not in PARTS and n not in BREAK]:      # «0 of 0» must not look like a good result (25.12.2026)
        sys.exit(f"UI PROBLEMS: there is no part called {', '.join(n for n in names if n not in PARTS and n not in BREAK)}")
    shots = pathlib.Path(value("--shots")) if value("--shots") else None
    if shots:
        os.makedirs(shots, exist_ok=True)
    if "--selftest" in a:
        found, _ = asyncio.run(run(base, names, None, True))
        names = [k for k in BREAK if k.split()[0] in names or k in names]      # --only "light run": this one alone
        missed = [n for n in names if not any(f[0] == n and BREAK[n][1] in f[4] for f in found)]
        for n in names:
            print(f"  {'MISSED' if n in missed else 'found '}  {n:<13} {next((f[4] for f in found if f[0] == n and BREAK[n][1] in f[4]), [f[4] for f in found if f[0] == n])}")
        print(f"SELFTEST {'FAILED' if missed else 'OK'} {len(names) - len(missed)}/{len(names)}, {time.time() - t:.0f} s")
        sys.exit(1 if missed else 0)
    found, done = asyncio.run(run(base, names, shots))
    print(f"{time.time() - t:.0f} s")
    print(f"UI OK {done} checks" if not found else f"UI PROBLEMS {len(found)}")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
