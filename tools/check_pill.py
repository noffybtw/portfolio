#!/usr/bin/env python3
"""check_pill.py <base-url> [--at 360,390] [--selftest]: the offer of the language comes once on every page. On a phone it is the pill (.read): it may not lie on a word, a link or a button, not on the button of the assistant and not outside
the window (26.12.2026: on a phone it covered «All projects» on every page of a project). Wider than 600 px it is the switch of the header itself (.lang.offered, 29.12.2026): its word and its ring keep 12 px from every word of the header, the likely language is filled,
and no second switch lies over the page.
One browser, six pages at a time; two or three widths a call (--at) are half a minute. --selftest: the same with the pill at its old place and with the word of the header pushed into the links; exit 0 only when both are noticed."""
import asyncio, sys
from playwright.async_api import async_playwright
U = sys.argv[1].rstrip("/"); SELF = "--selftest" in sys.argv; bad, done = [], 0
AT = [int(x) for x in sys.argv[sys.argv.index("--at") + 1].split(",")] if "--at" in sys.argv else []
SIZES = ((360, 640), (390, 664), (390, 844), (430, 780), (600, 900), (768, 1024), (1024, 768), (1081, 800), (1240, 800), (1440, 900), (1920, 907))
PAGES = ("/", "/cs/", "/projects/", "/cs/projects/", "/how-i-work/", "/cs/how-i-work/", "/experience/", "/cs/experience/", "/work/nick/", "/cs/work/subtitle-translator/", "/cs/privacy/", "/cs/terms/", "/accessibility/")
OLD = "@media (max-width: 600px) { .read { top: 60px !important; left: 0 !important; right: auto !important; bottom: auto !important; } } .lang > em { display: grid !important; right: calc(100% + 90px) !important; }"
HEAD = """() => { const l = document.querySelector('.header-actions .lang'), m = l.querySelector('em'), a = l.getBoundingClientRect(), e = getComputedStyle(m).display === 'none' ? null : m.getBoundingClientRect(), hit = [], r = document.createRange(), f = l.querySelector('.likely');
  const c = { left: Math.min(e ? e.left : 1e9, a.left - 4), right: a.right + 4, top: a.top + 4, bottom: a.bottom - 4 }, on = q => q.width > 3 && q.height > 3 && q.left < c.right + 12 && q.right > c.left - 12 && q.top < c.bottom && q.bottom > c.top, w = document.createTreeWalker(document.querySelector('.site-header'), NodeFilter.SHOW_TEXT); let n;
  while (n = w.nextNode()) { const p = n.parentElement; if (!n.data.trim() || p.closest('.lang, .menu, [hidden]') || !p.getClientRects().length) continue; r.selectNodeContents(n); if ([...r.getClientRects()].some(on)) hit.push(n.data.trim().slice(0, 24)); }
  for (const g of document.querySelectorAll('.site-header :is(.theme svg, .header-cta svg, .brand img, .burger i)')) { const q = g.getBoundingClientRect(); if (q.width && q.left < c.right + 4 && q.right > c.left - 4) hit.push('icon ' + (g.className.baseVal || g.tagName)); }
  const d = document.querySelector('.read'); return { box: [c.left, c.top, c.right, c.bottom].map(Math.round), hit, likely: f ? f.textContent.trim() : '', filled: f ? +getComputedStyle(f, '::before').opacity : 0, second: !!d && !d.hidden && getComputedStyle(d).visibility === 'visible' } }"""
JS = """() => { const c = document.querySelector('.read').getBoundingClientRect(), hit = [], r = document.createRange(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  const on = q => q.width > 3 && q.height > 3 && q.left < c.right - 1 && q.right > c.left + 1 && q.top < c.bottom - 1 && q.bottom > c.top + 1;
  /* a heading: its letters count, not the empty top of their line box, and they keep 8 px away beside it and 20 px under it (28.12.2026: on /projects/ the switch stood right at the end of the first line, one pixel beside it; later 9 to 14 px above it, and a reviewer read that as almost touching) */
  const g = document.createElement('canvas').getContext('2d'), touches = (e, s, q) => { g.font = getComputedStyle(e).font; const m = g.measureText(s), k = m.fontBoundingBoxAscent - m.actualBoundingBoxAscent, u = m.fontBoundingBoxDescent - m.actualBoundingBoxDescent; return q.width > 3 && q.left < c.right + 8 && q.right > c.left - 8 && q.top + k < c.bottom + 20 && q.bottom - u > c.top - 8; };
  const seen = e => { for (; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05) return false; } return true };
  while (n = w.nextNode()) { const e = n.parentElement; if (!n.data.trim() || e.closest('.read, script, style, noscript, .vh, [hidden]')) continue; r.selectNodeContents(n); const big = e.closest('h1, h2'); if ([...r.getClientRects()].some(q => big ? touches(e, n.data.trim(), q) : on(q)) && seen(e)) hit.push(n.data.trim().slice(0, 28)); }
  for (const e of document.querySelectorAll('main :is(a, button), .ask-btn, header :is(a, button)')) if (!e.closest('.read') && on(e.getBoundingClientRect()) && seen(e)) hit.push(e.tagName.toLowerCase() + '.' + e.className);
  return { box: [c.left, c.top, c.right, c.bottom].map(Math.round), hit: hit.slice(0, 4) } }"""


async def one(b, gate, w, h, q):
    global done
    async with gate:
        phone = w <= 600; c = await b.new_context(viewport={"width": w, "height": h}, has_touch=phone, is_mobile=phone, locale="en-US"); p = await c.new_page()
        await p.add_init_script("{ const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, ms === 8000 && /:hover/.test(f) ? 1e8 : ms, ...a); }")      # it goes again after 8 s; on a busy server that was over before anybody looked (28.12.2026), so here it stays until it is measured
        try:
            await p.goto(f"{U}{q}?theme={'dark' if (w + len(q)) % 2 else 'light'}", wait_until="domcontentloaded")
            if SELF: await p.add_style_tag(content=OLD)
            await p.wait_for_function("document.querySelector('.read.on')" if phone else "document.querySelector('.header-actions .lang.offered')", timeout=40000); await p.wait_for_timeout(700)
            if not phone: await p.wait_for_function("(e => !e || +getComputedStyle(e, '::before').opacity > .99)(document.querySelector('.header-actions .lang .likely'))", timeout=6000)      # on a busy server the filling of .3 s took longer than the pause (29.12.2026)
            r = await p.evaluate(JS if phone else HEAD)
        except Exception as e: bad.append(f"{w}x{h} {q}: the pill does not come ({str(e).splitlines()[0][:80]})"); return
        finally: await c.close()
        x0, y0, x1, y1 = r["box"]; done += 1
        if r["hit"]: bad.append(f"{w}x{h} {q}: the pill at {r['box']} lies on {r['hit']}")
        elif not phone and (r["likely"] != "EN" or r["filled"] < .99 or r["second"]): bad.append(f"{w}x{h} {q}: the header offers {r['likely'] or 'nothing'} (filled {r['filled']}), a second switch: {r['second']}")
        elif x0 < 8 or x1 > w - 8 or y0 < 0 or y1 > h: bad.append(f"{w}x{h} {q}: the pill at {r['box']} stands on the edge of the window")


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"]); gate = asyncio.Semaphore(6)
        await asyncio.gather(*(one(b, gate, w, h, q) for w, h in SIZES if not AT or w in AT for q in PAGES)); await b.close()

asyncio.run(main())
for x in bad[:60]: print("  FAIL", x)
if SELF:
    n = [sum("lies on" in x and (int(x.split("x")[0]) <= 600) == small for x in bad) for small in (True, False)]; want = [any(w <= 600 for w in AT or [360]), any(w > 600 for w in AT or [1440])]
    ok = all(a or not b for a, b in zip(n, want)); print(f"PILL SELFTEST {'OK' if ok else 'PROBLEM'}: at its old place the pill lies on something {n[0]} times, the pushed word of the header {n[1]} times"); sys.exit(not ok)
print(f"PILL PROBLEMS {len(bad)}" if bad else f"PILL OK {done} checks"); sys.exit(bool(bad))
