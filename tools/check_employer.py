"""check_employer.py <folder with a build> [--shots DIR]: what an employer looks for on the home page, in both languages.

  reach     from the first screen the CV is one press away, the way to write one press, a project at most two (1440 and 390)
  file      the link leads to the PDF of the language of the page and the file is there
  place     360 to 1920 px, both themes: the CV stands on the first screen, at least 44 px high, inside the window, on no other word or button and clear of the photo's man;
            the two buttons keep one row (the long Czech ones from 390 px, as before); the CV stands beside them, on a phone beside the line about the work, from 360 px in both languages
  extra     it is an extra and not a third button: a sheet of paper, a third as wide as the narrower of the two buttons at most, and no higher than they are
  frame     a line of at least 1 px runs round the sheet, in a colour that is seen on the ground, and the letters keep 4 px from it on every side
  head      beside the heading Experience stands the same CV as a button, on no other word
One browser, six pages at once, about 25 s. A build without the CV on its home page has to come out red (the page before 31.12.2026 does), one with the bare word of 31.12.2026, 16:09 as well (frame), one with the CV as a third button too (extra).
Last line: EMPLOYER OK n checks or EMPLOYER PROBLEMS n. Exit 1 on problems."""
import asyncio, functools, http.server, os, re, sys, threading
from playwright.async_api import async_playwright

SIZES = [(360, 740), (390, 844), (430, 932), (600, 900), (768, 1024), (901, 700), (1024, 768), (1280, 600), (1366, 650), (1440, 900), (1920, 1080)]
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else ""
bad, done, away, lines = [], 0, {}, {}


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what); print("  BAD", what, flush=True)


READ = """() => {
  const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.right, r.bottom + scrollY]; };
  const words = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 1).map(r => [r.left, r.top + scrollY, r.right, r.bottom + scrollY]); };
  const cv = [...document.querySelectorAll('.hero a[href*=".pdf"]')].filter(seen), head = document.querySelector('#experience a[href*=".pdf"]');
  const shot = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), z = shot.getBoundingClientRect(), him = (innerWidth <= 600 ? shot.dataset.himS : shot.dataset.him).split(' ').map(Number);
  const near = [...document.querySelectorAll('.hero h1, .hero-lead, .hero-live, .hero-status > span, .hero-actions .btn:not(.hero-cv), .meet-btn, .hero-bottom > *, .site-header a, .site-header button')].filter(seen);
  const line = e => { const p = e.querySelector('.cv-page'), t = e.querySelector('span'); if (!p || !t) return { px: 0, ink: '', free: 0 }; const c = getComputedStyle(p), r = p.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(t); const w = g.getBoundingClientRect();
    return { px: c.stroke === 'none' ? 0 : parseFloat(c.strokeWidth) * p.getScreenCTM().a, ink: c.stroke, free: Math.min(w.left - r.left, r.right - w.right, w.top - r.top, r.bottom - w.bottom) }; };
  return { cv: cv.map(e => ({ box: box(e), href: e.getAttribute('href'), name: e.getAttribute('aria-label') || e.textContent.trim(), save: e.hasAttribute('download'), size: parseFloat(getComputedStyle(e).fontSize), line: line(e) })), ground: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), wide: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight,
    near: near.map(e => ({ what: e.className || e.tagName, box: box(e) })), btn: [...document.querySelectorAll('.hero-actions .btn:not(.hero-cv)')].map(box), status: [...document.querySelectorAll('.hero-status > span')].filter(seen).map(box)[0] || null,
    him: him.slice(0, 4).map((v, i) => (i % 2 ? z.top + scrollY + v * z.height : z.left + v * z.width)), rows: (innerWidth <= 600 ? shot.dataset.rowsS : shot.dataset.rows).split(' ').map((v, i) => (i < 2 ? z.top + scrollY + v * z.height : z.left + v * z.width)),
    head: head && seen(head) ? { box: box(head), href: head.getAttribute('href'), title: words(document.querySelector('#experience h2')), rows: [...document.querySelectorAll('#experience .xp h3, #experience .xp .when')].map(box) } : null,
    ways: { contact: [...document.querySelectorAll('.hero a[href="#contact"], .site-header a[href$="#contact"]')].filter(seen).length, work: [...document.querySelectorAll('.hero a[href="#work"]')].filter(seen).length, open: document.querySelectorAll('#work .p-open').length } }; }"""
lies = lambda a, b: a[0] < b[2] - .5 and a[2] > b[0] + .5 and a[1] < b[3] - .5 and a[3] > b[1] + .5


def light(c):                                                                 # how light a colour is, #rrggbb or rgb(...)
    q = [int(c[i:i + 2], 16) for i in (1, 3, 5)] if c.startswith("#") else [float(x) for x in re.findall(r"[\d.]+", c)[:3]]
    q = [x / 255 for x in q]; q = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in q]; return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]


def apart(a, b): x, y = sorted((light(a), light(b))); return (y + .05) / (x + .05)


def judge(folder, lang, theme, w, h, v):
    at = f"{lang} {theme} {w}x{h}"; one = len(v["cv"]) == 1
    ok(one, f"reach: {at}: {len(v['cv'])} links to the CV on the first screen, one is wanted")
    ok(v["ways"]["contact"] >= 1 and v["ways"]["work"] == 1 and v["ways"]["open"] == 5, f"reach: {at}: ways {v['ways']}")
    ok(v["wide"] <= v["w"], f"place: {at}: the page is {v['wide'] - v['w']} px wider than the window")
    if one:
        c = v["cv"][0]; b = c["box"]; f = folder + c["href"].split("?")[0]
        ok(c["href"].split("?")[0].endswith(f"_CV_{lang.upper()}.pdf") and c["save"] and "CV" in c["name"] and os.path.exists(f) and open(f, "rb").read(5) == b"%PDF-", f"file: {at}: {c['href']} «{c['name']}»")
        ok(b[3] - b[1] >= 44 and c["size"] >= 15 and b[0] >= 0 and b[2] <= w and b[3] <= h, f"place: {at}: the CV at {[round(q) for q in b]}, {c['size']} px letters")
        hit = [n["what"] for n in v["near"] if lies([b[0] - 7.5, b[1] - 7.5, b[2] + 7.5, b[3] + 7.5], n["box"])]; ok(not hit, f"place: {at}: less than 8 px from the CV to {hit}")
        l = c["line"]; far = apart(l["ink"], v["ground"]) if l["px"] else 0; ok(l["px"] >= .99 and l["free"] >= 4 and far >= 3, f"frame: {at}: a line of {l['px']} px, {l['free']:.1f} px from the letters, {l['ink'] or 'none'} on {v['ground']} = {far:.1f}, at least 3 is wanted")
        two = v["btn"]; ok(len(two) == 2 and b[2] - b[0] <= min(q[2] - q[0] for q in two) / 3 and b[3] - b[1] <= two[0][3] - two[0][1] + 1, f"extra: {at}: the CV is {b[2] - b[0]:.0f} x {b[3] - b[1]:.0f}, the two buttons are {[f'{q[2] - q[0]:.0f} x {q[3] - q[1]:.0f}' for q in two]}"); lines[theme] = (l["ink"], round(far, 1))
        y0, y1, *x = v["rows"]; n = len(x) // 2; left = [x[2 * i] for i in range(n) if y0 + (y1 - y0) * i / n < b[3] and y0 + (y1 - y0) * (i + 1) / n > b[1]]      # his outline beside the link, row by row
        ok(w <= 900 or not left or min(left) - b[2] >= 16, f"place: {at}: the CV ends at {b[2]:.0f}, he begins beside it at {min(left or [0]):.0f}"); away[at] = round(min(left) - b[2]) if left and w > 900 else None
        mid = lambda q: (q[1] + q[3]) / 2
        ok(len(v["btn"]) == 2 and (abs(mid(v["btn"][0]) - mid(v["btn"][1])) < 1 or (lang, w) == ("cs", 360)), f"place: {at}: the two buttons stand in two rows")
        if w <= 600: ok(v["status"] and abs(mid(v["status"]) - mid(b)) < 3, f"place: {at}: the CV stands not in the row of the line about the work: {v['status']} {b}")
        if w > 600: ok(abs(mid(v["btn"][1]) - mid(b)) < 1 and 10 <= b[0] - v["btn"][1][2] <= 20, f"place: {at}: the CV stands not beside the second button: {[round(q) for q in b]} {[round(q) for q in v['btn'][1]]}")
    e = v["head"]; ok(bool(e), f"head: {at}: no CV beside the heading Experience")
    if e: ok(e["href"].split("?")[0].endswith(f"_CV_{lang.upper()}.pdf") and e["box"][2] <= w and not [1 for q in e["title"] + e["rows"] if lies(e["box"], q)] and e["box"][3] - e["box"][1] >= 44, f"head: {at}: the button at {[round(q) for q in e['box']]}")


async def main():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    folder = sys.argv[1].rstrip("/"); s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=folder)); threading.Thread(target=s.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{s.server_port}"
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); gate = asyncio.Semaphore(6)
        async def one(lang, theme, w, h):
            async with gate:
                c = await b.new_context(viewport={"width": w, "height": h}, is_mobile=w <= 900, has_touch=w <= 900, reduced_motion="reduce", color_scheme=theme, locale="en-US"); p = await c.new_page()
                await p.goto(f"{url}/{'cs/' if lang == 'cs' else ''}?theme={theme}"); await p.wait_for_timeout(300); judge(folder, lang, theme, w, h, await p.evaluate(READ))
                if SHOTS and (w, lang) in ((1440, "en"), (1024, "cs"), (390, "en"), (390, "cs"), (360, "cs")):
                    await p.screenshot(path=f"{SHOTS}/{lang}-{theme}-{w}.png")
                    if w in (1440, 390) and theme == "dark": await p.evaluate("document.querySelector('#experience').scrollIntoView()"); await p.wait_for_timeout(500); await p.screenshot(path=f"{SHOTS}/{lang}-exp-{w}.png")
                await c.close()
        await asyncio.gather(*(one(l, t, w, h) for l in ("en", "cs") for t in ("dark", "light") for w, h in SIZES)); await b.close()
    print("  the line round the CV:", ", ".join(f"{k} {a} = {q} to 1" for k, (a, q) in sorted(lines.items())))
    print("  room between the CV and him:", ", ".join(f"{k} {v}" for k, v in sorted(away.items()) if v is not None))
    print(f"EMPLOYER PROBLEMS {len(bad)} of {done}" if bad else f"EMPLOYER OK {done} checks"); return 1 if bad else 0


sys.exit(asyncio.run(main()))
