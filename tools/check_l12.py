#!/usr/bin/env python3
"""check_l12.py URL [--only arrow,pages,links] [--width 1440] [--break]: the way up and the three pages of rules (privacy, terms, accessibility).

arrow  the way up works by mouse, by keyboard (Tab goes on from the top) and with reduced motion (at once), on the home page and on a page of rules; the switch of the motion and its twin on the first screen say the same
pages  the six pages: title, description, canonical, hreflang, sitemap, one h1, lines of at most 75 characters, contrast, width; and what the privacy page says is true: no cookie, no request to another host, exactly the listed keys in the storage
links  no foot of any kind of page leads to the extension or its store (it looked like advertising); every link of the foot and of the six pages answers, and the place on the page it names is there
(foot is gone since version 13: its four lists and the last line with his name have become one low bar, he had asked for it; check_l13 foot measures that one.)
--break takes the page apart on purpose: every part has to fail then. --width takes only the cases of that width."""
import argparse, asyncio, json, pathlib, re, sys, urllib.error, urllib.parse, urllib.request
from playwright.async_api import async_playwright
from check_l10 import BAD, PART, ROOT, ok

DOCS = json.loads((ROOT / "content/legal.json").read_text(encoding="utf-8"))["pages"]
PATHS = [f"{l}/{d['slug']}/" for l in ("", "/cs") for d in DOCS]
BROKEN = """.lg { width: 130vw; max-width: none; } .lg section > * { max-width: none !important; } .lg p { color: #5a5f66 !important; }"""
AD = "[...document.querySelectorAll('.foot a')].map(a => a.href).filter(h => /subtitle-translator|chromewebstore|chrome\\.google/.test(h))"
END = "document.scrollingElement.scrollTo({ top: 1e6, behavior: 'instant' })"
# the contrast of every text in a part of the page against the first solid ground behind it
LOW = """q => { const n = c => c.match(/[\\d.]+/g).map(Number), L = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }; let low = [99, ''];
  for (const e of document.querySelectorAll(q)) { if (e.closest('.vh, [aria-hidden]') || !e.getClientRects().length || ![...e.childNodes].some(t => t.nodeType === 3 && t.data.trim())) continue; let b = e, g; while (b && !g) { const c = n(getComputedStyle(b).backgroundColor); if (c[3] !== 0) g = c; b = b.parentElement; }
    const x = L(n(getComputedStyle(e).color)), y = L(g || [255, 255, 255]), k = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (k < low[0]) low = [+k.toFixed(2), e.textContent.trim().slice(0, 24)]; } return low; }"""


async def page(b, url, w, h, broken, lang="en", **kw):
    if w < 900:
        kw = dict(kw, is_mobile=True, has_touch=True)
    c = await b.new_context(viewport={"width": w, "height": h}, locale="cs-CZ" if lang == "cs" else "en-GB", **kw); p = await c.new_page()
    await p.add_init_script(f"try {{ localStorage.setItem('yk-lang', '{lang}') }} catch (e) {{}}")
    await p.goto(url, wait_until="load", timeout=60000)
    if broken:
        await p.add_style_tag(content=BROKEN); await p.evaluate("document.querySelector('.ft-top').removeAttribute('href')")
    return p


async def down(p):
    """the end of the page, the bar has arrived and the button of the assistant stands still"""
    await p.evaluate(END); await p.wait_for_timeout(500); await p.evaluate(END)
    await p.wait_for_function("[...document.querySelectorAll('.ft-bar')].every(e => getComputedStyle(e).opacity === '1' && !e.getAnimations().length)", timeout=40000); await p.wait_for_timeout(700)


async def settled(p):
    """the colours have changed: on a busy machine that takes longer than its .2 s"""
    await p.wait_for_timeout(700); await p.wait_for_function("!document.getAnimations().some(a => a.transitionProperty && /color/.test(a.transitionProperty))", timeout=40000)


async def arrow(b, url, broken, w, h, path):
    n = f"{w} {path}"
    for how in ("mouse", "keyboard", "reduced motion"):
        p = await page(b, url + path, w, h, broken, **({"reduced_motion": "reduce"} if how == "reduced motion" else {})); await down(p); y0 = await p.evaluate("scrollY"); a = p.locator(".ft-top")
        if how == "mouse" and not broken:
            await (a.tap() if w < 900 else a.click())
        elif not broken:
            await a.focus(); await p.keyboard.press("Enter")
        await p.wait_for_timeout(120); y1 = await p.evaluate("scrollY")
        try:
            await p.wait_for_function("scrollY < 2", timeout=5000 if broken else 30000)
        except Exception:
            pass
        y2 = await p.evaluate("scrollY"); await p.keyboard.press("Tab"); at = await p.evaluate("(e => [e.getBoundingClientRect().top, (e.className + ' ' + e.textContent.trim()).slice(0, 40), !!e.closest('.foot')])(document.activeElement)")
        ok(y0 > 300 and y2 < 2 and (how != "reduced motion" or y1 < 2) and not at[2], f"{n}, {how}: from {y0:.0f} to {y2:.0f} px ({y1:.0f} after 0.12 s), the next Tab goes to {at[1]!r}"); await p.context.close()
    if path == "/":
        p = await page(b, url + path, w, h, broken); await down(p); q = "[...document.querySelectorAll('.pause')].map(e => e.getAttribute('aria-pressed') + ' ' + e.textContent.trim())"; a = await p.evaluate(q); await p.locator(".ft-set .pause").click(); await p.wait_for_timeout(300); z = await p.evaluate(q); off = await p.evaluate("document.documentElement.classList.contains('motion-off')")
        ok(len(a) == 2 and len(set(a)) == len(set(z)) == 1 and a != z and off and not broken, f"{n}: both switches of the motion say {set(a)}, then {set(z)}"); await p.context.close()


async def pages(b, url, broken, w, h):
    root = "https://yaroslavkostyk.space"; site = urllib.request.urlopen(url + "/sitemap.xml").read().decode()
    for path in PATHS:
        lang = "cs" if path.startswith("/cs/") else "en"; d = next(d for d in DOCS if d["slug"] in path); p = await page(b, f"{url}{path}?theme=dark", w, h, broken, lang)
        if broken:
            await p.evaluate("document.querySelector('link[rel=canonical]').href = '/x'")
        v = await p.evaluate("""() => { const h = q => (document.querySelector(q) || {}).href, c = document.createElement('canvas').getContext('2d'); let long = 0;
          for (const e of document.querySelectorAll('.lg p, .lg li, .lg dd')) { const s = getComputedStyle(e); c.font = s.font; long = Math.max(long, e.clientWidth / (c.measureText(e.textContent).width / e.textContent.length)); }
          return { title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content || '', canon: h('link[rel=canonical]'), en: h('link[hreflang=en]'), cs: h('link[hreflang=cs]'), h1: [...document.querySelectorAll('h1')].map(e => e.textContent.trim()), lang: document.documentElement.lang, over: document.documentElement.scrollWidth - innerWidth, long, foot: document.querySelectorAll('.ft-bar').length, parts: document.querySelectorAll('.lg h2').length }; }""")
        tail = path.replace("/cs", ""); good = v["canon"] == root + path and v["en"] == root + tail and v["cs"] == root + "/cs" + tail and f"<loc>{root}{path}</loc>" in site
        ok(good and v["lang"] == lang and v["h1"] == [d["title"][lang]] and v["title"].startswith(d["title"][lang]) and 50 <= len(v["desc"]) <= 165, f"{w} {path}: canonical, hreflang, sitemap, language; title {v['title']!r}, description of {len(v['desc'])} characters")
        dark = await p.evaluate(LOW, "main *"); await p.locator(".ft-set .theme").click(); await settled(p); light = await p.evaluate(LOW, "main *")
        ok(v["over"] <= 0 and v["long"] <= 75 and v["foot"] == 1 and v["parts"] == len(d["parts"]) and min(dark[0], light[0]) >= 4.5, f"{w} {path}: {v['parts']} parts, lines of about {v['long']:.0f} characters, wider than the window {v['over']}, lowest contrast {dark} dark, {light} light"); await p.context.close()
    if w == 1440:
        await truth(b, url, broken)


async def truth(b, url, broken):
    """what the privacy page promises: a visit with everything a visitor can press, then a look at what the browser has kept and whom it has asked"""
    c = await b.new_context(viewport={"width": 1440, "height": 900}, locale="cs-CZ"); p = await c.new_page(); hosts = set(); p.on("request", lambda r: hosts.add(urllib.parse.urlsplit(r.url).netloc) if r.url.startswith("http") else None)
    listed = {k["k"] for d in DOCS for s in d["parts"] for k in s.get("names", [])}; code = {k for f in [*(ROOT / "src").rglob("*.js"), *(ROOT / "tools/templates").glob("*.html")] for k in re.findall(r"[\"'](yk-[a-z-]+)[\"']", f.read_text(encoding="utf-8")) if re.search(r"(?:get|set)Item|localStorage|sessionStorage|store", f.read_text(encoding="utf-8"))}
    await p.goto(url + "/", wait_until="load"); await p.wait_for_timeout(2500)
    if broken:
        await p.evaluate("document.cookie = 'n=1'; localStorage.setItem('yk-visits', '1'); fetch('http://localhost:9/').catch(() => 0)")
    high = await p.evaluate("document.documentElement.scrollHeight")
    for y in range(0, high, 700):
        await p.evaluate("y => scrollTo({ top: y, behavior: 'instant' })", y); await p.wait_for_timeout(120)
    await down(p); await p.locator(".ft-set .theme").click(); await p.locator(".ft-set .pause").click(); await p.locator(".ask-at .ask-btn").click(); await p.wait_for_timeout(1200); await p.keyboard.press("Escape")
    kept = set(await p.evaluate("[...Object.keys(localStorage), ...Object.keys(sessionStorage)]"))
    async with p.expect_navigation(wait_until="load"):
        await p.evaluate("document.querySelector('.ft-set a[hreflang]').click()")
    kept |= set(await p.evaluate("[...Object.keys(localStorage), ...Object.keys(sessionStorage)]")); cookies = await c.cookies()
    ok(not cookies and hosts == {urllib.parse.urlsplit(url).netloc}, f"a whole visit: {len(cookies)} cookies, asked only {sorted(hosts)}")
    ok(kept <= listed and {"yk-theme", "yk-motion", "yk-lang"} <= kept, f"kept in the browser: {sorted(kept)}, listed: {sorted(listed)}"); print("       names yk-... in the code that are no listed key:", sorted(code - listed)); await c.close()


async def answers(found, url):
    """asks every address once: which do not answer or miss the place they name, which are closed to programs, the mail links"""
    def ask(h):
        try:
            with urllib.request.urlopen(urllib.request.Request(h, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36", "Accept": "text/html"}), timeout=25) as r:
                return r.status, r.read(3_000_000).decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, ""
        except Exception as e:
            return 0, str(e)
    mails = {h for h in found if h.startswith("mailto:")}; plain = sorted({h.split("#")[0] for h in found if h not in mails}); got = dict(zip(plain, await asyncio.gather(*(asyncio.to_thread(ask, h) for h in plain)))); wrong, shut = [], []
    for h, path in found.items():
        if h in mails:
            continue
        a, _, i = h.partition("#"); code, text = got[a]
        if code in (403, 429, 999) and not h.startswith(url):
            shut.append(f"{code} {h}")          # LinkedIn answers a program with 999: the host is there, a person has to look at the page
        elif code != 200 or (i and i != "top" and f'id="{i}"' not in text):
            wrong.append(f"{code} {h} on {path}")
    return wrong, sorted(set(shut)), mails


async def links(b, url, broken):
    p = await page(b, url + "/", 1440, 900, False); found, ads = {}, []
    for path in ["/", "/cs/", "/work/nick/", "/cs/work/nick/", "/404.html", *PATHS]:
        await p.goto(url + path, wait_until="domcontentloaded")
        if broken:
            await p.evaluate("document.querySelector('.ft-more li:last-child a').href = '/nowhere/'; document.querySelector('.ft-main li:last-child a').hash = 'nothing'")
        ads += [path for _ in await p.evaluate(AD)]
        for h in await p.evaluate("[...document.querySelectorAll('.foot a, .lg a')].map(a => a.href)"):
            found.setdefault(h, path)
    await p.context.close(); ok(not ads, f"pages with a link to the extension in the foot: {sorted(set(ads))}")

    wrong, shut, mails = await answers(found, url)
    ok(not wrong and mails == {"mailto:yarick2021k@gmail.com"}, f"{len(found)} links, wrong: {wrong}, closed to programs: {shut}")


SIZES = [(360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)]
PARTS = dict(arrow=(arrow, [(w, h, q) for w, h in ((390, 844), (1440, 900)) for q in ("/", "/privacy/")]), pages=(pages, SIZES), links=(links, [()]))


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("url"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--width", type=int); ap.add_argument("--break", dest="broken", action="store_true")
    a = ap.parse_args(); names = a.only.split(","); gate = asyncio.Semaphore(3)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"])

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
    print(f"check_l12: a broken page is not noticed by {', '.join(blind)}" if blind else f"check_l12: {len(BAD)} failed" if BAD else "check_l12: all good")
    return 3 if blind else 1 if BAD else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
