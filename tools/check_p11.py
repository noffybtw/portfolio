"""check_p11.py <base-url> [--only size,mark,panels,panels-cs,deal,band] [--selftest]: the projects of version 11, light and calm.
  size    every project has one name, one sentence, one number, one scene and one button, 200 words of text beside the scenes at most (version 12: five compositions instead of five equal rows, their places and heights are in check_p12.py layout)
  mark    the closed row of Subtitle Translator shows «Chrome Web Store» and beside it the mark of Polyglot Scout, the right one of the two for each theme, new tab
  panels  all projects of the page: the large picture on top in 16:10, then text, numbers, route, links; no plate round a plate or a picture: 0 filled boxes that hold another box, a picture or a table
          (the figure of the project's page lies in a shadow root, it is counted too); panels-cs: in Czech, on a phone, by day
  deal    the contract is filled value by value, a person presses OK, the end is complete, every value of the message stands in the contract, the paper ends under its last line
  band    by day both sides of the photo run into the night colour, the words on it have a contrast of 4.5; by night the sentence stands alone
--selftest breaks one thing per part in the browser: every part has to fail. Last line: P11 OK n checks or P11 PROBLEMS n."""
import argparse, asyncio, io, json, pathlib, re
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK = json.loads((ROOT / "content/site.json").read_text(encoding="utf8"))["work"]["items"]
BREAK = {"size": ".p-open { display: none }", "mark": ".mark img { display: none !important }", "panels": ".pj-pic { background: #123; padding: 20px; aspect-ratio: auto !important }", "panels-cs": ".pj-flow { background: #123; padding: 20px }",
         "deal": ".dl-doc { padding-bottom: 200px !important } .dl-r b { opacity: 0 !important }", "band": ".band .fade { display: none }"}
SEEN = "try { localStorage.setItem('yk-lang-seen', '1') } catch (e) {}"
OPENED = "document.querySelector('.pj').open && !document.querySelector('.pj-in[aria-busy]') && !document.querySelector('.pj-fly') && (!document.querySelector('.pj-fig') || document.querySelector('.pj-fig section')?.shadowRoot.querySelector('.ex, .ex-pics'))"
BOXES = """() => { const out = [], box = document.querySelector('.pj-box');
  const clear = c => /^rgba\\(.*, 0\\)$|^transparent$/.test(c);
  const filled = (e, s) => { const r = e.getBoundingClientRect(); if (r.width < 120 || r.height < 40 || e.matches('img, video, svg, a, button, .pj-bar, .ck i, .bar')) return false;
    const frame = ['Top', 'Right', 'Bottom', 'Left'].every(k => parseFloat(s['border' + k + 'Width']) > 0 && !clear(s['border' + k + 'Color'])); return !clear(s.backgroundColor) || s.backgroundImage !== 'none' || frame; };
  (function walk(e, inside) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || e.matches('.pic-sc, .sc')) return; const f = e !== box && filled(e, s);
    if (f && (inside || e.querySelector('img, video, table, pre, .term'))) out.push(e.tagName + '.' + e.className); for (const c of (e.shadowRoot || e).children) walk(c, inside || f); })(box, false); return out; }"""


class Page:
    def __init__(self, base, browser, part, broken):
        self.base, self.browser, self.part, self.broken, self.n, self.bad = base, browser, part, broken, 0, []

    async def new(self, path="/", w=1440, h=900, **more):
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, **more); await ctx.add_init_script(SEEN)
        pg = await ctx.new_page(); pg.set_default_timeout(30000); pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}"))
        await pg.goto(self.base + path)
        if self.broken: await pg.add_style_tag(content=BREAK[self.part])
        return pg

    def ok(self, good, what):
        self.n += 1
        if not good: self.bad.append(f"{self.part}: {what}"); print("  FAIL", self.bad[-1], flush=True)

    async def until(self, pg, js, what, ms=12000):
        try: await pg.wait_for_function(js, timeout=ms); self.ok(True, what)
        except Exception: self.ok(False, what)


async def middle(pg, sel):
    await pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: r.top + scrollY - (innerHeight - r.height) / 2, behavior: 'instant' }) }", sel)


async def size(t):
    for w, lang in ((1920, "/"), (1440, "/cs/"), (1280, "/")):
        pg = await t.new(lang, w=w, h=1000, reduced_motion="reduce")
        r = await pg.evaluate("""() => ({ words: [...document.querySelectorAll('.p-copy')].map(e => e.innerText).join(' ').trim().split(/\\s+/).length,
          rows: [...document.querySelectorAll('.route .p')].map(p => { const n = s => [...p.querySelectorAll(s)].filter(e => e.offsetWidth).length;
            return { id: p.id, n: [n('h3'), n('.one'), n('.proof b'), n('.sce'), n('.btn')] }; }) })""")
        t.ok(r["words"] <= 200, f"{w}{lang}: {r['words']} words beside the scenes")
        for p in r["rows"]:
            t.ok(p["n"] == [1, 1, 1, 1, 1], f"{w}{lang}{p['id']}: not one of each: {p['n']}")


async def mark(t):
    for theme, cls in (("dark", "is-night"), ("light", "is-day")):
        for w in (1440, 390):
            pg = await t.new(f"/?theme={theme}", w=w); await middle(pg, ".mark"); await pg.wait_for_timeout(500)
            r = await pg.evaluate("""() => { const a = document.querySelector('.p-store .mark'), l = document.querySelector('.p-store .link'), i = [...a.querySelectorAll('img')].filter(i => i.offsetWidth), b = a.getBoundingClientRect(), c = l.getBoundingClientRect();
              return { shown: i.map(x => x.className), loaded: i.every(x => x.naturalWidth), alt: i.map(x => x.alt).join(), href: a.href, target: a.target, gap: b.left - c.right, level: Math.abs(b.top + b.height / 2 - c.top - c.height / 2), high: b.height } }""")
            t.ok(r["shown"] == [cls] and r["loaded"] and r["alt"], f"{theme} {w}: the mark is not the one of this theme: {r}")
            t.ok(r["href"].startswith("https://polyglotscout.com/") and r["target"] == "_blank" and 0 < r["gap"] < 40 and r["level"] < 2 and r["high"] >= 44, f"{theme} {w}: it does not stand beside «Chrome Web Store»: {r}")


async def panels(t):
    cs = t.part == "panels-cs"
    pg = await t.new("/cs/?theme=light" if cs else "/", w=390 if cs else 1440, h=844 if cs else 900, reduced_motion="reduce")
    slugs = await pg.evaluate("[...new Set([...document.querySelectorAll('a[data-open]')].map(a => a.dataset.open))]")
    t.ok(len(slugs) >= 26, f"only {len(slugs)} projects")
    for s in slugs:
        await pg.evaluate("s => document.querySelector(`a[data-open='${s}']`).click()", s); await t.until(pg, OPENED, f"{s} does not open")
        await t.until(pg, "(i => !!i && i.naturalWidth >= Math.min(600, i.offsetWidth * devicePixelRatio))(document.querySelector('.pj-pic img'))", f"{s}: no large picture on top")
        boxes = await pg.evaluate(BOXES); t.ok(not boxes, f"{s}: {len(boxes)} boxes in a box: {boxes[:4]}")
        r = await pg.evaluate("""() => { const b = document.querySelector('.pj-box'), y = s => { const e = b.querySelector(s); return e ? e.getBoundingClientRect().top : null }, i = b.querySelector('.pj-pic').getBoundingClientRect(), p = getComputedStyle(b), f = b.querySelector('.pj-fig section');
          return { order: ['h2', '.pj-one', '.pj-pic', '.pj-two', '.pj-flow', '.pj-fig', '.pj-foot'].map(y).filter(v => v !== null), ratio: i.width / i.height, edge: i.width - (b.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight)), wide: b.scrollWidth - b.clientWidth, fig: f ? f.shadowRoot.lastElementChild.scrollWidth - f.clientWidth - (innerWidth <= 600 && f.shadowRoot.querySelector('.ex-pics > :nth-child(2)') ? parseFloat(p.paddingRight) : 0) : 0 } }""")
        t.ok(r["order"] == sorted(r["order"]) and len(r["order"]) >= 6, f"{s}: not in order: {r['order']}")
        t.ok(abs(r["ratio"] - 1.6) < .02 and abs(r["edge"]) < 2 and r["wide"] <= 0 and r["fig"] <= 1, f"{s}: the picture is not on the text column or something is wider than the panel: {r}")
        await pg.evaluate("document.querySelector('.pj-x').click()"); await t.until(pg, "!document.querySelector('.pj').open", f"{s} does not close")


async def deal(t):
    for lang in ("/", "/cs/"):
        pg = await t.new(lang); await middle(pg, ".deal")
        await t.until(pg, "document.querySelector('.deal.plays') && getComputedStyle([...document.querySelectorAll('.dl-r b')].pop()).opacity === '0'", f"{lang}: it does not play, or the last value stands there before it has come")
        await t.until(pg, "!document.querySelector('.deal.plays')", f"{lang}: it does not end", 16000); await pg.wait_for_timeout(500)
        r = await pg.evaluate("""() => { const q = s => [...document.querySelectorAll(s)], d = q('.dl-doc')[0].getBoundingClientRect(), k = q('.dl-ok i')[0].getBoundingClientRect(), f = q('.deal')[0].getBoundingClientRect();
          return { says: q('.dl-msg b').map(b => b.innerText), rows: q('.dl-r b').map(b => b.innerText), seen: q('.dl-r b, .dl-end').every(b => getComputedStyle(b).opacity === '1'), foot: d.bottom - k.bottom, inside: d.bottom < f.bottom && d.top > f.top - 60, small: Math.min(...q('.deal :is(p, b, span, i):not(.note)').map(e => parseFloat(getComputedStyle(e).fontSize))) } }""")
        t.ok(r["says"] == r["rows"] and len(r["rows"]) == 5 and r["seen"], f"{lang}: the contract is not complete: {r}")
        t.ok(0 < r["foot"] <= 40 and r["inside"] and r["small"] >= 14, f"{lang}: the paper has an empty foot, leaves the scene or is too small: {r}")


async def band(t):
    lum = lambda p: (lambda c: .2126 * c[0] + .7152 * c[1] + .0722 * c[2])([(v / 255 / 12.92 if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4) for v in p[:3]])
    for w in (768, 1280, 1920, 2560):
        pg = await t.new("/?theme=light", w=w, h=1000, reduced_motion="reduce"); await middle(pg, ".band"); await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelectorAll('.ask, .band .shell').forEach(e => e.style.visibility = 'hidden')")
        r = await pg.evaluate("(() => { const b = document.querySelector('.band').getBoundingClientRect(), g = s => { const r = document.createRange(); r.selectNodeContents(document.querySelector(s)); const q = r.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom] }; return { b: [b.left, b.top, b.right, b.bottom], h: g('.band h2'), p: g('.band .shell p'), src: document.querySelector('.band img').currentSrc } })()")
        im = Image.open(io.BytesIO(await pg.screenshot())).convert("RGB"); top, low = max(0, r["b"][1]) + 70, min(1000, r["b"][3]) - 2
        worst = lambda x0, y0, x1, y1: max(lum(im.getpixel((x, y))) for x in range(int(x0), int(x1), 4) for y in range(int(max(0, y0)), int(min(999, y1)), 4))
        t.ok(worst(0, top, 6, low) < .012, f"{w}: the left side of the photo does not end in the dark")
        await pg.add_style_tag(content=".band .fade { visibility: hidden; }"); plain = Image.open(io.BytesIO(await pg.screenshot())).convert("RGB")      # version 12: the edge keeps a breath of the photo (.19 of it), the same step as on every photo
        light = lambda i: sum(sum(i.getpixel((x, y))) for x in range(w - 6, w) for y in range(int(top), int(low), 4)); page = sum(im.getpixel((2, int((top + low) / 2)))) * 6 * len(range(int(top), int(low), 4)); left = (light(im) - page) / (light(plain) - page)
        t.ok(left <= .25, f"{w}: the right side of the photo does not sink into the dark, {left:.2f} of its light is left")
        for k in ("h", "p"): t.ok((lum((236, 239, 242)) + .05) / (worst(*r[k]) + .05) >= 4.5, f"{w}: the words lie on a bright part of the photo ({k})")
        t.ok("band-paris" in r["src"], f"{w}: not the wide photo: {r['src']}")
    pg = await t.new("/"); t.ok(await pg.evaluate("!document.querySelector('.band img').offsetWidth && !document.querySelector('.band .fade').offsetWidth"), "by night the photo of the day page is shown")


PARTS = {"size": size, "mark": mark, "panels": panels, "panels-cs": panels, "deal": deal, "band": band}


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--selftest", action="store_true"); o = ap.parse_args()
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--disable-3d-apis"]); runs = [Page(o.base.rstrip("/"), br, k, o.selftest) for k in o.only.split(",")]
        for t in runs:
            try: await PARTS[t.part](t)
            except Exception as e: t.ok(False, f"stopped: {str(e).splitlines()[0]}")
            for c in br.contexts: await c.close()
        await br.close()
    if o.selftest:
        deaf = [t.part for t in runs if not [b for b in t.bad if "stopped" not in b]]
        print("SELFTEST OK, every broken part fails" if not deaf else f"SELFTEST PROBLEM, nothing noticed in: {', '.join(deaf)}"); raise SystemExit(bool(deaf))
    bad = sum((t.bad for t in runs), [])
    print(f"P11 OK {sum(t.n for t in runs)} checks" if not bad else f"P11 PROBLEMS {len(bad)}"); raise SystemExit(bool(bad))

asyncio.run(main())
