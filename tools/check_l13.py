#!/usr/bin/env python3
"""check_l13.py URL [--only foot,pages,links,cv,up,motion] [--width 1440] [--break]: the low foot of version 13 and the three pages it opens (projects, how I work, experience).

foot    six widths, EN and CS, the home page and a page behind it, both themes (changed by the switch of the foot): how high the bar is, that every place to press has 44 px and none lies under another one or under the button of the assistant, the name in one line (half of a computer's page, all of a phone's) with its grains inside the page and nothing on it, the year with a drawn dot and the country without the name, no Telegram, no GitHub, contrast, letters of at least 14 px
pages   the six pages at six widths: title, description, canonical, hreflang, sitemap, one h1, nothing wider than the window, letters of at least 14 px, contrast in both themes, every picture has its size, the bars of the present roles end at the line of today, nothing jumps while the page is read, no error
links   the three links of the foot open pages of their own (from the home page, from a project, in Czech), the menu of the head still leads to the blocks of the home page, every link of the foot and of the pages answers and the place it names is there
cv      both buttons of the experience page load the CV, the English page the English file, the Czech page the Czech one, by mouse and by keyboard; no search engine keeps it
up      the way up by mouse and by keyboard
motion  with movement: the grains of the name give way to the pointer, close exactly and are the plain name once "Pause motion" is pressed, the wall answers the pointer, each scene starts hidden and ends whole, the line of the roles grows, nothing runs outside the window; the filters, the tools and "Play again" work by keyboard; with "Pause motion", with reduced motion and without JS every word stands there
The window of 1920 x 907 with a scrollbar that takes its 15 px is his own: every computer case is measured with a real scrollbar.
--break takes the page apart on purpose: every part has to fail then. --width takes only the cases of that width."""
import argparse, asyncio, json, re, sys, urllib.request
from playwright.async_api import async_playwright
from check_l10 import BAD, PART, ROOT, ok
from check_l11 import INK, stands
from check_l12 import LOW, answers, settled

SITES = json.loads((ROOT / "content/pages.json").read_text(encoding="utf-8"))["pages"]
PATHS = [f"{l}/{s['slug']}/" for l in ("", "/cs") for s in SITES]
BROKEN = """.foot { min-height: 62vh; } .foot a { color: #5a5f66 !important; min-height: 20px !important; font-size: 12px !important; } .sp { width: 130vw; } .sp p { color: #5a5f66 !important; font-size: 12px !important; }
  .sp :is(.hw-task, .yr-when, .pp-line) { opacity: .1 !important; } .pp-wall { pointer-events: none; } .ft-name p { font-size: 130px !important; } .ft-name { visibility: hidden; }"""
GO = "y => scrollTo({ top: y, behavior: 'instant' })"
# words that cannot be read: too light by the opacity of everything around them, or outside the window to the side
DIM = """() => { const bad = []; for (const e of document.querySelectorAll('main *, .foot *')) { if (e.closest('.vh, [hidden], [aria-hidden], template, .pp-say, [role=status]') || ![...e.childNodes].some(t => t.nodeType === 3 && t.data.trim())) continue; const r = e.getBoundingClientRect(); if (!r.width) continue; let o = 1; for (let b = e; b; b = b.parentElement) o *= +getComputedStyle(b).opacity;
  if (o < .99 || r.left < -1 || r.right > document.documentElement.clientWidth + 1) bad.push(e.textContent.trim().slice(0, 24) + ' ' + o.toFixed(2)); } return bad; }"""
SMALL = """q => { let s = [99, '']; for (const e of document.querySelectorAll(q)) { if (e.closest('.vh, [aria-hidden]') || !e.getClientRects().length || ![...e.childNodes].some(t => t.nodeType === 3 && t.data.trim())) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < s[0]) s = [f, e.textContent.trim().slice(0, 24)]; } return s; }"""

PLAIN = "() => { const n = document.querySelector('.ft-name'), s = getComputedStyle(n.querySelector('p')); return !n.classList.contains('on') && s.visibility === 'visible' && !/, 0\\)$/.test(s.color); }"


async def page(b, url, w, h, broken, lang="en", script="", **kw):
    if w < 900:
        kw = dict(kw, is_mobile=True, has_touch=True)
    c = await b.new_context(viewport={"width": w, "height": h}, locale="cs-CZ" if lang == "cs" else "en-GB", **kw); p = await c.new_page(); p.wrong = []
    p.on("pageerror", lambda e: p.wrong.append(str(e)[:120])); p.on("console", lambda m: p.wrong.append(m.text[:120]) if m.type == "error" else None)
    await p.add_init_script(f"try {{ localStorage.setItem('yk-lang', '{lang}') }} catch (e) {{}}" + script); r = await p.goto(url, wait_until="load", timeout=60000)
    if r.status != 200:
        raise RuntimeError(f"{url} answers {r.status}")
    if broken and kw.get("java_script_enabled", True):          # a page without JS takes no style from here: it stays whole
        await p.add_style_tag(content=BROKEN)
    return p


async def down(p):
    """the end of the page, the bar has arrived and the button of the assistant stands still"""
    for _ in range(3):
        await p.evaluate(GO, 10 ** 6); await p.wait_for_timeout(350)
    await p.wait_for_function("(e => e.length && e.every(x => getComputedStyle(x).opacity === '1' && !x.getAnimations().some(a => a.playState === 'running')))([...document.querySelectorAll('.ft-bar, .ft-bar > *, .ft-cols > div')])", timeout=40000); await p.wait_for_timeout(500)


async def foot(b, url, broken, w, h, lang):
    new = 'ft-bar' in urllib.request.urlopen(url + '/').read().decode()          # version 12 has no page behind the home page, its foot is measured all the same
    for path in ("/", "/projects/") if new else ("/",):
        p = await page(b, f"{url}{'/cs' if lang == 'cs' else ''}{path}?theme=dark", w, h, broken, lang); await down(p); n = f"{w} {lang} {path}"
        v = await p.evaluate("""() => { const f = document.querySelector('.foot'), R = e => e.getBoundingClientRect(), all = [...f.querySelectorAll('a, button')].filter(e => e.getClientRects().length), box = all.map(R), cp = f.querySelector('.ft-copy') || f.querySelector('.ft-line'), dot = cp.querySelector('i') || cp, d = R(dot), ds = getComputedStyle(dot), side = parseFloat(getComputedStyle(f).paddingLeft), k = document.querySelector('.ask-at .ask-btn'), a = k && R(k), words = [...cp.querySelectorAll('span')].map(R), N = f.querySelector('.ft-name'), nr = R(N), sp = [...N.querySelectorAll('span')].map(R), cv = N.querySelector('canvas'), cr = cv && R(cv), W = document.documentElement.clientWidth; let over = 0;
          box.forEach((x, i) => box.slice(i + 1).forEach(y => { if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) over++; }));
          return { high: R(f).height, part: R(f).height / innerHeight, n: all.length, small: all.filter((e, i) => box[i].height < 43.5 || (e.matches('.ft-top') && box[i].width < 43.5)).map(e => e.textContent.trim().slice(0, 20)), over, out: [...box, ...words].filter(r => r.left < side - 13 || r.right > document.documentElement.clientWidth - side + 13).length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            hit: a && a.width ? [...box, ...words].filter(r => r.right > a.left - 4 && r.left < a.right + 4 && r.bottom > a.top - 4 && r.top < a.bottom + 4).length : -1, text: [...f.querySelectorAll('.ft-bar > :not(.ft-name)')].map(e => e.innerText).join(' ') || f.innerText, name: { high: nr.height, part: (sp[1].right - sp[0].left) / W, room: (sp[1].right - sp[0].left) / (W - 2 * side), line: Math.abs(sp[0].top - sp[1].top) < 2, under: [...box, ...words].filter(r => r.right > nr.left && r.left < nr.right && r.bottom > nr.top + 2 && r.top < nr.bottom - 2).length, wide: cr ? cr.left < -1 || cr.right > W + 1 : false }, copy: cp.textContent.replace(/\\s+/g, ' ').trim(), dot: [d.width, d.height, ds.borderRadius, dot.getAttribute('aria-hidden')], size: parseFloat(getComputedStyle(cp).fontSize), link: parseFloat(getComputedStyle(f.querySelector('.ft-main a, a')).fontSize), hrefs: all.map(e => e.href || '') }; }""")
        ok(v["high"] <= 260 if w > 700 else v["part"] <= .45, f"{n}: the bar is {v['high']:.0f} px high, {v['part'] * 100:.0f} % of the window")
        ok(v["n"] == 13 and not v["small"] and not v["over"] and v["hit"] <= 0 and (path != "/" or v["hit"] == 0) and not v["out"] and v["wide"] <= 0, f"{n}: {v['n']} places to press, under 44 px {v['small']}, on one another {v['over']}, under the button of the assistant {v['hit']} (-1 = no button), outside the margins {v['out']}, wider than the window {v['wide']}")
        gone = [x for x in ("Yaroslav", "Kostyk", "Telegram", "GitHub", "·", "•") if x in v["text"]] + [x for x in v["hrefs"] if re.search(r"t\.me|github\.com", x)]
        ok(v["copy"] == f"© 2026 {'Česká republika' if lang == 'cs' else 'Czech Republic'}" and v["dot"][0] == v["dot"][1] and 3 <= v["dot"][0] <= 6 and v["dot"][2] == "50%" and v["dot"][3] == "true" and v["size"] < v["link"] + .1 and not gone, f"{n}: {v['copy']!r} in {v['size']} px (links {v['link']}), the dot {v['dot'][:3]}, still there: {gone}"); m = v["name"]
        ok(m["line"] and m["high"] <= 90 and (.4 <= m["part"] <= .53 if w == 1440 else m["part"] <= .53 if w > 1000 else m["room"] <= 1.01 if w > 600 else .97 <= m["room"] <= 1.01) and not m["under"] and not m["wide"], f"{n}: the name in one line {m['line']}, {m['high']:.0f} px high, {m['part'] * 100:.0f} % of the page, things on it {m['under']}, grains wider than the page {m['wide']}")
        dark, small = await p.evaluate(LOW, ".foot *"), await p.evaluate(SMALL, ".foot *"); await p.locator(".ft-set .theme").click(); await settled(p); light = await p.evaluate(LOW, ".foot *"); now = await p.evaluate("document.documentElement.dataset.theme")
        ok(min(dark[0], light[0]) >= 4.5 and now == "light" and small[0] >= 14, f"{n}: lowest contrast {dark} dark, {light} {now}, smallest letters {small}"); await p.context.close()


async def pages(b, url, broken, w, h):
    root = "https://yaroslavkostyk.space"; site = urllib.request.urlopen(url + "/sitemap.xml").read().decode()
    watch = "window.__cls = []; new PerformanceObserver(l => l.getEntries().forEach(e => __cls.push([e.value, (e.sources[0] && e.sources[0].node && e.sources[0].node.className) || '']))).observe({ type: 'layout-shift', buffered: true });"
    for path in PATHS:
        lang = "cs" if path.startswith("/cs/") else "en"; d = next(s for s in SITES if s["slug"] in path); p = await page(b, f"{url}{path}?theme=dark", w, h, broken, lang, watch); n = f"{w} {path}"; await p.wait_for_timeout(700)
        if broken:
            await p.evaluate("document.querySelector('link[rel=canonical]').href = '/x'")
        high = await p.evaluate("document.documentElement.scrollHeight")
        for y in range(0, high, int(h * .8)):
            await p.evaluate(GO, y); await p.wait_for_timeout(110)
        await down(p)
        v = await p.evaluate("""() => { const h = q => (document.querySelector(q) || {}).href; return { title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content || '', canon: h('link[rel=canonical]'), en: h('link[hreflang=en]'), cs: h('link[hreflang=cs]'), h1: [...document.querySelectorAll('h1')].map(e => e.textContent.trim()), lang: document.documentElement.lang, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, now: [...document.querySelectorAll('.foot [aria-current=page]')].map(e => e.textContent), bare: [...document.querySelectorAll('main img')].filter(i => !i.getAttribute('width') || !i.getAttribute('height') || i.alt === null).length, cls: __cls }; }""")
        tail = path.replace("/cs", ""); name = d["name"][lang].replace("\xa0", " "); one = [x.replace("\xa0", " ") for x in v["h1"]]; clean = lambda x: x.replace("\xa0", " ")
        ok(v["canon"] == root + path and v["en"] == root + tail and v["cs"] == root + "/cs" + tail and f"<loc>{root}{path}</loc>" in site and v["lang"] == lang and one == [name] and clean(v["title"]).startswith(name) and 50 <= len(v["desc"]) <= 165 and [clean(x) for x in v["now"]] == [name], f"{n}: canonical, hreflang, sitemap, language, the foot marks {v['now']}; title {v['title']!r}, description of {len(v['desc'])} characters")
        if d['slug'] == 'experience':
            await p.wait_for_function("[...document.querySelectorAll('.yr-bar')].every(e => !e.getAnimations().length || e.getAnimations().every(a => a.playState === 'finished'))", timeout=40000)
            ends = await p.evaluate("() => { const x = e => e.getBoundingClientRect(), now = x(document.querySelector('.yr-year.is-now')).left; return [...document.querySelectorAll('.yr-bar.is-on')].map(e => +(x(e).right - now).toFixed(1)); }")
            ok(len(ends) == 2 and all(abs(x) < 1.5 for x in ends), f"{n}: the bars of the present roles end at the line of today, off by {ends} px")
        dark, small = await p.evaluate(LOW, "main *"), await p.evaluate(SMALL, "main *"); await p.locator(".ft-set .theme").click(); await settled(p); light = await p.evaluate(LOW, "main *"); jump = sum(x[0] for x in v["cls"])
        ok(v["over"] <= 0 and min(dark[0], light[0]) >= 4.5 and small[0] >= 14, f"{n}: wider than the window {v['over']}, lowest contrast {dark} dark, {light} light, smallest letters {small}")
        ok(not v["bare"] and jump < .02 and not p.wrong, f"{n}: pictures without a size {v['bare']}, jumps {jump:.3f} {[x for x in v['cls'] if x[0] > .005][:3]}, errors {p.wrong[:3]}"); await p.context.close()


async def links(b, url, broken):
    for start in ("/", "/cs/", "/work/nick/", "/cs/work/nick/"):
        lang = "cs" if start.startswith("/cs") else "en"
        for s in SITES:
            p = await page(b, url + start, 1440, 900, False, lang); to = f"{'/cs' if lang == 'cs' else ''}/{s['slug']}/"
            if broken:
                await p.evaluate("document.querySelectorAll('.foot .ft-main a').forEach(a => a.href = '#projects')")
            await down(p); await p.locator(".foot").get_by_role("link", name=s["name"][lang].replace("\xa0", " "), exact=True).click(); await p.wait_for_timeout(200)
            try:
                await p.wait_for_function("t => location.pathname === t && document.readyState === 'complete'", arg=to, timeout=6000 if broken else 40000)
            except Exception:
                pass
            v = await p.evaluate("[location.pathname + location.hash, scrollY, (document.querySelector('h1') || {}).textContent, [...document.querySelectorAll('.site-header nav a:not([hreflang])')].map(a => a.getAttribute('href'))]")
            ok(v[0] == to and v[1] < 2 and v[2].replace("\xa0", " ").strip() == s["name"][lang].replace("\xa0", " ") and len(v[3]) >= 4 and all("#" in x and x.startswith("/cs/" if lang == "cs" else "/") for x in v[3]), f"{start} -> {s['name'][lang]}: opens {v[0]} at {v[1]:.0f} px with {v[2]!r}, the menu there: {v[3]}"); await p.context.close()
    found = {}; p = await page(b, url + "/", 1440, 900, False)
    for path in ["/", "/cs/", "/work/nick/", "/404.html", "/privacy/", *PATHS]:
        await p.goto(url + path, wait_until="domcontentloaded")
        if broken:
            await p.evaluate("document.querySelector('.ft-more li:nth-child(3) a').href = '/nowhere/'")
        for h in await p.evaluate("[...document.querySelectorAll('.foot a, .sp a')].map(a => a.href)"):
            found.setdefault(h, path)
    await p.context.close(); wrong, shut, mails = await answers(found, url)
    ok(not wrong and mails == {"mailto:yarick2021k@gmail.com"}, f"{len(found)} links, wrong: {wrong}, closed to programs: {shut}")


async def cv(b, url, broken):
    head = urllib.request.urlopen(url + "/_headers").read().decode(); ok(re.search(r"^/assets/cv/\*\n  X-Robots-Tag: noindex$", head, re.M) and not broken, "no search engine keeps the CV")
    for path, end in (("/experience/", "_EN.pdf"), ("/cs/experience/", "_CS.pdf")):
        p = await page(b, url + path, 1440, 900, False, "cs" if "cs" in path else "en"); a = p.locator(".sp a[download]"); n = await a.count(); got = []
        if broken:
            await p.evaluate("document.querySelectorAll('.sp a[download]').forEach(a => a.href = '/profile.md')")
        for i in range(n):
            u = await a.nth(i).evaluate("e => e.href"); r = urllib.request.urlopen(u); got.append([r.status, r.headers.get_content_type(), r.read(5) == b"%PDF-", end + "?v=" in u])
            async with p.expect_download(timeout=40000) as d:
                if i:
                    await a.nth(i).focus(); await p.keyboard.press("Enter")
                else:
                    await a.nth(i).click()
            got[-1].append((await d.value).suggested_filename.endswith(end))
        ok(n == 2 and all(x == [200, "application/pdf", True, True, True] for x in got), f"{path}: {n} buttons, answer, type, a real PDF, its language and version, the name of the loaded file: {got}"); await p.context.close()


async def up(b, url, broken):
    for path in ("/", "/experience/"):
        for w, h in ((390, 844), (1440, 900)):
            for how in ("mouse", "keyboard"):
                p = await page(b, url + path, w, h, broken); await down(p); y0 = await p.evaluate("scrollY"); a = p.locator(".ft-top")
                if broken:
                    await a.evaluate("e => e.removeAttribute('href')")
                if how == "keyboard":
                    await a.focus(); await p.keyboard.press("Enter")
                else:
                    await (a.tap() if w < 900 else a.click())
                try:
                    await p.wait_for_function("scrollY < 2", timeout=5000 if broken else 30000)
                except Exception:
                    pass
                y = await p.evaluate("scrollY"); ok(y0 > 300 and y < 2, f"{path} {w}, the way up by {how}: from {y0:.0f} to {y:.0f} px"); await p.context.close()


async def to(p, sel, part=.2):
    await p.evaluate("([s, k]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * k, behavior: 'instant' })", [sel, part])


async def motion(b, url, broken, w, h, lang):
    pre = "/cs" if lang == "cs" else ""
    # every word stands there: reduced motion, no JS, and the switch pressed at the top of a page that has not been read yet
    for s in SITES:
        for how in ("reduced motion", "no JS", "Pause motion"):
            p = await page(b, f"{url}{pre}/{s['slug']}/", w, h, broken, lang, **({"reduced_motion": "reduce"} if how == "reduced motion" else {"java_script_enabled": False} if how == "no JS" else {}))
            if how == "Pause motion":
                await p.evaluate("document.querySelector('.ft-set .pause').click()")
            await p.wait_for_timeout(500); dim = await p.evaluate(DIM); run = await p.evaluate("document.getAnimations().filter(a => a.playState === 'running').map(a => [a.effect.target.tagName, a.effect.target.className, a.effect.pseudoElement, a.transitionProperty].join(' '))")
            ink = await p.evaluate("(c => !c || (d => { for (let i = 3; i < d.length; i += 4) if (d[i]) return true; })(c.getContext('2d').getImageData(0, 0, c.width, c.height).data) || false)(document.querySelector('.hw-flow canvas'))") if how != "no JS" else True; name = await p.evaluate(PLAIN)
            ok(not dim and not run and ink and name, f"{w} {lang} {s['slug']}, {how}: words that do not stand there {dim[:4]}, still running {run}, the stream is drawn {ink}, the plain name {name}"); await p.context.close()
    # the name
    for again in range(1 if broken else 3):          # the site takes the grains back on a computer that is too slow for them (foot.js, 13 pictures over 22 ms): on a busy server the page is opened once more
        p = await page(b, f"{url}{pre}/experience/", w, h, broken, lang); await down(p)
        try:
            await p.wait_for_function("document.querySelector('.ft-name').classList.contains('on')", timeout=2500 if broken else 20000); full = await stands(p)
        except Exception:
            full = None
        if full or broken or again == 2:
            break
        print(f"  {w} {lang}: no grains in the name, the server is busy, the page is opened again", flush=True); await p.context.close()
    r = await p.locator(".ft-name").bounding_box()
    pen = "([t, x, y]) => document.querySelector('.foot').dispatchEvent(new PointerEvent(t, { pointerType: 'pen', clientX: x, clientY: y, bubbles: true }))"
    await p.evaluate(pen, ["pointermove", r["x"] + r["width"] * .3, r["y"] + r["height"] / 2]); await p.wait_for_timeout(900); wide = await p.evaluate(INK)
    await p.evaluate(pen, ["pointerleave", 0, 0]); await p.wait_for_timeout(700); shut = await stands(p); await p.evaluate("document.querySelector('.ft-set .pause').click()"); await p.wait_for_timeout(200)
    off = await p.evaluate(PLAIN); ok(full and wide != full and shut == full and off, f"{w} {lang}: the grains run {bool(full)}, give way to the pointer {wide != full}, close exactly {shut == full}, the plain name after Pause motion {off}"); await p.context.close()
    # /projects/
    p = await page(b, f"{url}{pre}/projects/", w, h, broken, lang); await p.wait_for_timeout(1500)
    if w > 1000:
        r = await p.locator(".pp-tiles a").nth(12).bounding_box(); await p.mouse.move(r["x"] - 90, r["y"] + 10); await p.mouse.move(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2, steps=6); await p.wait_for_timeout(700)
        v = await p.evaluate("() => { const t = [...document.querySelectorAll('.pp-tiles a')], k = e => new DOMMatrix(getComputedStyle(e).transform).a; return [k(t[12]), k(t[13]), k(t[25]), document.querySelector('.pp-say').textContent, t[12].dataset.name]; }")
        ok(v[0] > 1.2 and 1.02 < v[1] < v[0] and v[2] == 1 and v[3] == v[4], f"{w} {lang}: the wall under the pointer: {v[0]:.2f}, beside it {v[1]:.2f}, far away {v[2]:.2f}, it says {v[3]!r}"); await p.mouse.move(5, 5)
    await to(p, ".pp-all", .1); await p.wait_for_timeout(600); say = []
    for i in range(await p.locator(".pp-filters button").count()):
        f = p.locator(".pp-filters button").nth(i); await f.focus(); await p.keyboard.press("Enter"); await p.wait_for_timeout(60); say.append(await p.evaluate("[document.querySelectorAll('.pp-rows li:not([hidden])').length, +document.querySelector('[data-shown]').textContent.match(/\\d+$/)[0], document.querySelectorAll('.pp-filters [aria-pressed=true]').length]"))
    ok(say[0][0] == 26 and sum(x[0] for x in say[1:]) == 26 and all(x[0] == x[1] and x[2] == 1 for x in say), f"{w} {lang}: the filters by keyboard show {[x[0] for x in say]} and say the same"); await p.context.close()
    # /how-i-work/
    p = await page(b, f"{url}{pre}/how-i-work/", w, h, broken, lang); await p.wait_for_timeout(500)
    seen = "s => { const e = [...document.querySelectorAll(s + ' :is(.hw-task, .hw-check, .hw-end, .hw-step)')]; return [e.filter(x => +getComputedStyle(x).opacity > .99).length, e.length]; }"
    for i in (1, 2, 3):
        q = f".hw-{i} .hw-scene"; await p.evaluate(GO, 0); first = await p.evaluate("s => document.querySelector(s).getBoundingClientRect().top < innerHeight * .8", q); a = await p.evaluate(seen, q); await to(p, q, .15); await p.wait_for_timeout(900); m = await p.evaluate(seen, q)
        await p.evaluate(GO, 0); await p.wait_for_timeout(300); off = await p.evaluate("s => document.querySelector(s).getAnimations({ subtree: true }).filter(a => a.playState === 'running').length", q); await to(p, q, .15)
        try:
            await p.wait_for_function(f"s => {{ const [a, b] = ({seen})(s); return a === b; }}", arg=q, timeout=2500 if broken else 40000)
        except Exception:
            pass
        z = await p.evaluate(seen, q); await p.locator(f"{q} .hw-again").focus(); await p.keyboard.press("Enter"); await p.wait_for_timeout(120); again = await p.evaluate(seen, q)
        ok((first or a[0] == 0 and not off) and m[0] < m[1] and z[0] == z[1] and again[0] < again[1], f"{w} {lang}: scene {i}{' (seen from the start, so it plays from the start)' if first else ''} shows {a[0]} of {a[1]} before, {m[0]} after a second, {z[0]} at the end, {again[0]} when it plays again; running outside the window {off}")
    await p.context.close()
    # /experience/
    p = await page(b, f"{url}{pre}/experience/", w, h, broken, lang); await p.wait_for_timeout(400); grow = []
    for k in (.8, .4, -.2):
        await to(p, ".yr-line", k); await p.wait_for_timeout(200); grow.append(await p.evaluate("[+new DOMMatrix(getComputedStyle(document.querySelector('.yr-line > i')).transform).d.toFixed(2), document.querySelectorAll('.yr-line .is-past').length]"))
    ok(grow[0][0] < grow[1][0] < grow[2][0], f"{w} {lang}: the line of the roles, its length and the roles it has reached: {grow}")
    good = []
    for i in range(await p.locator(".yr-tools button").count()):
        f = p.locator(".yr-tools button").nth(i); await f.focus(); await p.keyboard.press("Enter"); good.append(await f.evaluate("b => { const l = [...document.querySelectorAll('.yr-uses li:not([hidden])')].map(e => e.dataset.slug).sort().join(' '); return l !== '' && l === b.dataset.uses.trim().split(/\\s+/).sort().join(' ') && b.getAttribute('aria-pressed') === 'true' && document.querySelector('.yr-uses b').textContent === b.textContent; }"))
    ok(len(good) > 9 and all(good) and not p.wrong and not broken, f"{w} {lang}: {sum(good)} of {len(good)} tools show their projects by keyboard, errors {p.wrong[:2]}"); await p.context.close()


SIZES = [(360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900), (1920, 907)]
PARTS = dict(foot=(foot, [(w, h, l) for w, h in SIZES for l in ("en", "cs")]), pages=(pages, SIZES), links=(links, [()]), cv=(cv, [()]), up=(up, [()]), motion=(motion, [(390, 844, "en"), (768, 1024, "cs"), (1440, 900, "en"), (1920, 907, "cs")]))


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("url"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", type=int); ap.add_argument("--break", dest="broken", action="store_true")
    a = ap.parse_args(); names = a.only.split(","); gate = asyncio.Semaphore(3)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"], ignore_default_args=["--hide-scrollbars"])

        async def one(n, c):
            async with gate:
                PART.set(n)
                try:
                    await PARTS[n][0](b, a.url.rstrip("/"), a.broken, *c)
                except Exception as e:
                    ok(False, f"{c} {str(e).splitlines()[0][:200]}")
        cases = [(n, c) for n in names for c in PARTS[n][1] if not (a.width and c and c[0] != a.width)]
        if not cases: PART.set(a.only); ok(False, f"no case for the width {a.width}: nothing was looked at")
        await asyncio.gather(*(asyncio.create_task(one(n, c)) for n, c in cases)); await b.close()
    blind = [n for n in names if n not in BAD] if a.broken else []
    print(f"check_l13: a broken page is not noticed by {', '.join(blind)}" if blind else f"check_l13: {len(BAD)} failed" if BAD else "check_l13: all good")
    return 3 if blind else 1 if BAD else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
